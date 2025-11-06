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
			throw new GuessPhraseError('The user could not be added', 500);
		}

		const tokens: TTokens = {
			access: jwt.sign({ username: body.username }, process.env['JWT_ACCESS_SECRET']!, { expiresIn: '30d' }),
			refresh: jwt.sign({ username: body.username }, process.env['JWT_REFRESH_SECRET']!, { expiresIn: '30d' })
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
	const result = await db.oneOrNone<{ username: string; password_hash: string } | null>(
		`
        SELECT username, password_hash 
        FROM users 
        WHERE username = $1;
    `,
		[body.username]
	);

	if (!result) {
		throw new GuessPhraseError('Invalid username or password', 401); // Username does not match
	}

	const isMatch = await bcrypt.compare(body.password, result.password_hash);

	if (!isMatch) {
		throw new GuessPhraseError('Invalid username or password', 401); // Password does not match
	}

	const tokens: TTokens = {
		access: jwt.sign({ username: result.username }, process.env['JWT_ACCESS_SECRET']!, { expiresIn: '30d' }),
		refresh: jwt.sign({ username: result.username }, process.env['JWT_REFRESH_SECRET']!, { expiresIn: '30d' })
	};

	await db.none(
		`
		DELETE FROM refresh_tokens
		WHERE username = $2;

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
	const result = await db.oneOrNone<{ username: string; token: string } | null>(
		`
        SELECT username, token 
		FROM refresh_tokens
		WHERE token = $1;
    `,
		[token]
	);

	if (!result) {
		throw new GuessPhraseError('Token is invalid', 401);
	}

	const tokens: TTokens = {
		access: jwt.sign({ username: result.username }, process.env['JWT_ACCESS_SECRET']!, { expiresIn: '30d' }),
		refresh: jwt.sign({ username: result.username }, process.env['JWT_REFRESH_SECRET']!, { expiresIn: '30d' })
	};

	await db.none(
		`
		DELETE FROM refresh_tokens
		WHERE username = $2;

		INSERT INTO refresh_tokens (token, username)
		VALUES ($1, $2);
	`,
		[tokens.refresh, result.username]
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
		throw new GuessPhraseError('User not found', 404);
	}

	if (user.email_verified) {
		throw new GuessPhraseError('Email is already verified', 400);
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
		throw new GuessPhraseError('Could not create email verification token', 500);
	}

	const verificationLink = `${clientHost}/verify-email?token=${token}`;

	const testAccount = await nodemailer.createTestAccount();
	const transporter = nodemailer.createTransport({
		host: 'smtp.ethereal.email',
		port: 587,
		secure: false,
		auth: {
			user: testAccount.user,
			pass: testAccount.pass
		}
	});

	const mail = await transporter.sendMail({
		from: `"GuessPhrase" <${testAccount.user}>`,
		to: user.email,
		subject: 'Verify your email address',
		text: `
			You can verify your email by clicking the following link: ${verificationLink}\n
			This link will expire in 1 hour.\n
			I promise it isn't malware! :D\n
			If you did not request this, please ignore.\n\n
			Thank you!
		`,
		html: `
			<p>You can verify your email by clicking the following link: <a href="${verificationLink}">Verify Email</a></p>
			<p>This link will expire in 1 hour.</p>
			<p>I promise it isn't malware! :D</p>
			<p>If you did not request this, please ignore.</p>
			<br>
			<p>Thank you!</p>
		`
	});

	console.log(`Preview URL: ${nodemailer.getTestMessageUrl(mail)}`);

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
		throw new GuessPhraseError('Token is invalid', 401);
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
			throw new GuessPhraseError('Could not verify email', 500);
		}

		await t.none(
			`
			DELETE FROM email_verification_tokens
			WHERE username = $1;
		`,
			[record.username]
		);
	});

	return;
};

export const sendUsername = async (email: string) => {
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

	const testAccount = await nodemailer.createTestAccount();
	const transporter = nodemailer.createTransport({
		host: 'smtp.ethereal.email',
		port: 587,
		secure: false,
		auth: {
			user: testAccount.user,
			pass: testAccount.pass
		}
	});

	const mail = await transporter.sendMail({
		from: `"GuessPhrase" <${testAccount.user}>`,
		to: email,
		subject: 'Your Username Reminder',
		text: `Your username is: ${user.username}`,
		html: `<p>Your username is: <strong>${user.username}</strong></p>`
	});

	console.log(`Preview URL: ${nodemailer.getTestMessageUrl(mail)}`);

	return;
};

export const sendPasswordReset = async (email: string) => {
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
		throw new GuessPhraseError('Could not create password reset token', 500);
	}

	const resetLink = `${clientHost}/reset-password?token=${token}`;

	const testAccount = await nodemailer.createTestAccount();
	const transporter = nodemailer.createTransport({
		host: 'smtp.ethereal.email',
		port: 587,
		secure: false,
		auth: {
			user: testAccount.user,
			pass: testAccount.pass
		}
	});

	const mail = await transporter.sendMail({
		from: `"GuessPhrase" <${testAccount.user}>`,
		to: email,
		subject: 'Password Reset Request',
		text: `You can reset your password by clicking the following link: ${resetLink}`,
		html: `<p>You can reset your password by clicking the following link: <a href="${resetLink}">Reset Password</a></p>`
	});

	console.log(`Preview URL: ${nodemailer.getTestMessageUrl(mail)}`);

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
		throw new GuessPhraseError('Token is invalid', 401);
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
	`,
		[username]
	);

	return;
};
