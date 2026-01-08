import 'dotenv/config';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import nodemailer from 'nodemailer';
import { TLoginSchema, TRegisterSchema, TResetPasswordSchema } from '@jlandis1/guessphrase-shared';
import { db } from '../db.js';
import { clientHost } from '../config.js';
import { TTokens } from '../models/authModels.js';
import { GuessPhraseError } from '../models/coreModels.js';

export const register = async (body: TRegisterSchema) => {
	const existingUser = await db.oneOrNone<{ username: string; email: string } | null>(
		`
        SELECT username, email
        FROM users
        WHERE username = $1 OR email = $2
        LIMIT 1;
    `,
		[body.username, body.email]
	);

	if (existingUser) {
		if (existingUser.username === body.username) {
			throw new GuessPhraseError('Username already exists', 409);
		}
		if (existingUser.email === body.email) {
			throw new GuessPhraseError('Email already exists', 409);
		}
	}

	const saltRounds = 10;
	const hashedPassword = await bcrypt.hash(body.password, saltRounds);

	const tokens = await db.tx<TTokens>(async (t) => {
		const userInsert = await t.result(
			`
			INSERT INTO users (username, email, password_hash) 
			VALUES ($1, $2, $3);
		`,
			[body.username, body.email, hashedPassword]
		);

		if (userInsert.rowCount === 0) {
			throw new GuessPhraseError('An error occured while registering your account', 500);
		}

		const tokens: TTokens = {
			access: jwt.sign({ username: body.username, email_verified: false }, process.env['JWT_ACCESS_SECRET']!, { expiresIn: '30m' }),
			refresh: jwt.sign({ username: body.username, email_verified: false }, process.env['JWT_REFRESH_SECRET']!, { expiresIn: '30d' })
		};

		await t.none(
			`
			INSERT INTO refresh_tokens (token, username)
			VALUES ($1, $2);
		`,
			[tokens.refresh, body.username]
		);

		return tokens;
	});

	return tokens;
};

export const login = async (body: TLoginSchema) => {
	const result = await db.oneOrNone<{ username: string; password_hash: string; email_verified: boolean } | null>(
		`
        SELECT username, password_hash, email_verified
        FROM users 
        WHERE email = $1;
    `,
		[body.email]
	);

	if (!result) {
		throw new GuessPhraseError('Invalid email or password', 401); // Email does not match
	}

	const isMatch = await bcrypt.compare(body.password, result.password_hash);

	if (!isMatch) {
		throw new GuessPhraseError('Invalid email or password', 401); // Password does not match
	}

	const tokens: TTokens = {
		access: jwt.sign({ username: result.username, email_verified: result.email_verified }, process.env['JWT_ACCESS_SECRET']!, {
			expiresIn: '30m'
		}),
		refresh: jwt.sign({ username: result.username, email_verified: result.email_verified }, process.env['JWT_REFRESH_SECRET']!, {
			expiresIn: '30d'
		})
	};

	await db.none(
		`
		INSERT INTO refresh_tokens (token, username)
		VALUES ($1, $2);
	`,
		[tokens.refresh, result.username]
	);

	return tokens;
};

export const logout = async (username: string) => {
	await db.none(
		`
        DELETE FROM refresh_tokens
		WHERE username = $1;
    `,
		[username]
	);

	return;
};

export const refresh = async (token: string) => {
	const result = await db.oneOrNone<{ username: string; token: string; email_verified: boolean } | null>(
		`
        SELECT u.username, r.token, u.email_verified
		FROM refresh_tokens r
		JOIN users u ON r.username = u.username
		WHERE r.token = $1;
    `,
		[token]
	);

	if (!result) {
		throw new GuessPhraseError('An authentication error occured', 401);
	}

	const tokens: TTokens = {
		access: jwt.sign({ username: result.username, email_verified: result.email_verified }, process.env['JWT_ACCESS_SECRET']!, {
			expiresIn: '30m'
		}),
		refresh: jwt.sign({ username: result.username, email_verified: result.email_verified }, process.env['JWT_REFRESH_SECRET']!, {
			expiresIn: '30d'
		})
	};

	await db.none(
		`
		DELETE FROM refresh_tokens
		WHERE token = $1;

		INSERT INTO refresh_tokens (token, username)
		VALUES ($2, $3);
	`,
		[token, tokens.refresh, result.username]
	);

	return tokens;
};

export const sendEmailVerification = async (username: string) => {
	const user = await db.oneOrNone<{ username: string; email: string; email_verified: boolean } | null>(
		`
		SELECT username, email, email_verified 
		FROM users
		WHERE username = $1;
	`,
		[username]
	);

	if (!user) {
		return; // Silently return successful
	}

	if (user.email_verified) {
		throw new GuessPhraseError('Your Email is already verified', 400);
	}

	const token = jwt.sign({}, process.env['JWT_EMAIL_VERIFICATION_SECRET']!, { expiresIn: '1h' });

	const insertToken = await db.result(
		`
		DELETE FROM email_verification_tokens
		WHERE username = $1;

		INSERT INTO email_verification_tokens (username, token)
		VALUES ($1, $2);
	`,
		[username, token]
	);

	if (insertToken.rowCount === 0) {
		throw new GuessPhraseError('An error occured while sending the verification Email', 500);
	}

	const verificationLink = `${clientHost}/verify-email?token=${token}`;

	const transporter = nodemailer.createTransport({
		host: 'smtp.gmail.com',
		port: 465,
		secure: true,
		auth: {
			user: process.env['EMAIL_USER']!,
			pass: process.env['EMAIL_PASSWORD']!
		}
	});

	await transporter.sendMail({
		from: `GuessPhrase <noreply@guessphrase.com>`,
		to: user.email,
		subject: 'Verify your email address',
		text: `
			You can verify your email by clicking the following link: ${verificationLink}\n
			If you did not request this, please ignore.\n\n
			Thank you for playing GuessPhrase!\n
			Sincerely,\n
			The GuessPhrase developer
		`,
		html: `
			<p>You can verify your email by clicking the following link: <a href="${verificationLink}">Verify Email</a></p>
			<p>If you did not request this, please ignore.</p>
			<br>
			<p>Thank you for playing GuessPhrase!</p>
			<p>Sincerely,</p>
			<p>The GuessPhrase developer</p>
		`
	});

	return;
};

export const verifyEmail = async (token: string) => {
	const record = await db.oneOrNone<{ username: string; token: string } | null>(
		`
		SELECT username, token 
		FROM email_verification_tokens
		WHERE token = $1;
	`,
		[token]
	);

	if (!record) {
		throw new GuessPhraseError('An authentication error occured', 401);
	}

	jwt.verify(token, process.env['JWT_EMAIL_VERIFICATION_SECRET']!);

	await db.tx(async (t) => {
		const update = await t.result(
			`
			UPDATE users
			SET email_verified = TRUE
			WHERE username = $1;
		`,
			[record.username]
		);

		if (update.rowCount === 0) {
			throw new GuessPhraseError('An error occured while verifying your Email', 500);
		}

		await t.none(
			`
			DELETE FROM email_verification_tokens
			WHERE username = $1;
		`,
			[record.username]
		);
	});

	const tokens: TTokens = {
		access: jwt.sign({ username: record.username, email_verified: true }, process.env['JWT_ACCESS_SECRET']!, { expiresIn: '30m' }),
		refresh: jwt.sign({ username: record.username, email_verified: true }, process.env['JWT_REFRESH_SECRET']!, { expiresIn: '30d' })
	};

	await db.none(
		`
		DELETE FROM refresh_tokens
		WHERE username = $1;

		INSERT INTO refresh_tokens (username, token)
		VALUES ($1, $2);
	`,
		[record.username, tokens.refresh]
	);

	return tokens;
};

export const sendResetPassword = async (email: string) => {
	const user = await db.oneOrNone<{ username: string } | null>(
		`
		SELECT username
		FROM users
		WHERE email = $1;
	`,
		[email]
	);

	if (!user) {
		return;
	}

	const token = jwt.sign({}, process.env['JWT_PASSWORD_RESET_SECRET']!, { expiresIn: '1h' });

	const insertToken = await db.result(
		`
		DELETE FROM password_reset_tokens
		WHERE username = $1;

		INSERT INTO password_reset_tokens (username, token)
		VALUES ($1, $2);
	`,
		[user.username, token]
	);

	if (insertToken.rowCount === 0) {
		throw new GuessPhraseError('An error occured while sending the Email to reset your password', 500);
	}

	const resetLink = `${clientHost}/reset-password?token=${token}`;

	const transporter = nodemailer.createTransport({
		host: 'smtp.gmail.com',
		port: 465,
		secure: true,
		auth: {
			user: process.env['EMAIL_USER']!,
			pass: process.env['EMAIL_PASSWORD']!
		}
	});

	await transporter.sendMail({
		from: `GuessPhrase <noreply@guessphrase.com>`,
		to: email,
		subject: 'Password Reset Request',
		text: `
			You can reset your password by clicking the following link: ${resetLink}\n
			If you did not request this, please ignore.\n\n
			Thank you for playing GuessPhrase!\n
			Sincerely,\n
			The GuessPhrase developer
		`,
		html: `
			<p>You can reset your password by clicking the following link: <a href="${resetLink}">Reset Password</a></p>
			<p>If you did not request this, please ignore.</p>
			<br>
			<p>Thank you for playing GuessPhrase!</p>
			<p>Sincerely,</p>
			<p>The GuessPhrase developer</p>
		`
	});

	return;
};

export const resetPassword = async (body: TResetPasswordSchema) => {
	const user = await db.oneOrNone<{ username: string; token: string } | null>(
		`
		SELECT username, token 
		FROM password_reset_tokens
		WHERE token = $1;
	`,
		[body.token]
	);

	if (!user) {
		throw new GuessPhraseError('An authentication error occured', 401);
	}

	jwt.verify(body.token, process.env['JWT_PASSWORD_RESET_SECRET']!);

	const saltRounds = 10;
	const hashedPassword = await bcrypt.hash(body.password, saltRounds);

	await db.tx(async (t) => {
		await t.none(
			`
			UPDATE users
			SET password_hash = $1, updated_at = NOW()
			WHERE username = $2;
		`,
			[hashedPassword, user.username]
		);

		await t.none(
			`
			DELETE FROM password_reset_tokens
			WHERE username = $1;

			DELETE FROM refresh_tokens
			WHERE username = $1;
		`,
			[user.username]
		);
	});

	return;
};

export const deleteAccount = async (username: string) => {
	await db.none(
		`
		DELETE FROM users
		WHERE username = $1;

		DELETE FROM refresh_tokens
		WHERE username = $1;

		DELETE FROM email_verification_tokens
		WHERE username = $1;

		DELETE FROM password_reset_tokens
		WHERE username = $1;

		DELETE FROM phrases
		WHERE from_user = $1 OR to_user = $1;

		DELETE FROM phrase_attempts
		WHERE username = $1;

		DELETE FROM friends
		WHERE requestor = $1 OR recipient = $1;

	`,
		[username]
	);

	return;
};
