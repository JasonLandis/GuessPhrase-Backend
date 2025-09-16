import 'dotenv/config';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { TLoginSchema, TRegisterSchema } from '@jlandis1/guessphrase-shared';
import { db } from '../db.js';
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
		const userInsert = await t.result(`INSERT INTO users (username, email, password_hash) VALUES ($1, $2, $3);`, [
			body.username,
			body.email,
			hashedPassword
		]);

		if (userInsert.rowCount === 0) {
			throw new GuessPhraseError('The user could not be added', 500);
		}

		const tokens: TTokens = {
			access: jwt.sign({ username: body.username }, process.env['JWT_ACCESS_SECRET']!, { expiresIn: '15m' }),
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
		access: jwt.sign({ username: result.username }, process.env['JWT_ACCESS_SECRET']!, { expiresIn: '15m' }),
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
	const result = await db.oneOrNone<{ token: string; username: string } | null>(
		`
        SELECT token, username FROM refresh_tokens
		WHERE token = $1;
    `,
		[token]
	);

	if (!result) {
		throw new GuessPhraseError('Token is invalid', 401);
	}

	const tokens: TTokens = {
		access: jwt.sign({ username: result.username }, process.env['JWT_ACCESS_SECRET']!, { expiresIn: '15m' }),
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
