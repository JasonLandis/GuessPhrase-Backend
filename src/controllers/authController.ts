import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import {
	loginSchema,
	registerSchema,
	TLoginSchema,
	TRegisterSchema,
	emailSchema,
	TEmailSchema,
	tokenSchema,
	TTokenSchema,
	resetPasswordSchema,
	TResetPasswordSchema
} from '@jlandis1/guessphrase-shared';
import { TTokens } from '../models/authModels.js';
import { GuessPhraseError } from '../models/coreModels.js';
import * as authService from '../services/authService.js';

export const register = async (req: Request<unknown, unknown, TRegisterSchema>, res: Response<string>, next: NextFunction) => {
	try {
		const validatedBody: TRegisterSchema = registerSchema.parse(req.body);

		const tokens: TTokens = await authService.register(validatedBody);

		res.cookie('refreshToken', tokens.refresh, {
			httpOnly: true,
			secure: true,
			sameSite: 'strict',
			maxAge: 30 * 24 * 60 * 60 * 1000
		});

		res.status(201).json(tokens.access);
	} catch (error) {
		next(error);
	}
};

export const login = async (req: Request<unknown, unknown, TLoginSchema>, res: Response<string>, next: NextFunction) => {
	try {
		const validatedBody: TLoginSchema = loginSchema.parse(req.body);

		const tokens: TTokens = await authService.login(validatedBody);

		res.cookie('refreshToken', tokens.refresh, {
			httpOnly: true,
			secure: true,
			sameSite: 'strict',
			maxAge: 30 * 24 * 60 * 60 * 1000
		});

		res.status(200).json(tokens.access);
	} catch (error) {
		next(error);
	}
};

export const logout = async (req: Request, res: Response, next: NextFunction) => {
	try {
		await authService.logout(req.username);

		res.status(200).end();
	} catch (error) {
		next(error);
	}
};

export const refresh = async (req: Request, res: Response<string>, next: NextFunction) => {
	try {
		const refreshToken: string = req.cookies['refreshToken'];

		if (!refreshToken) {
			throw new GuessPhraseError('Refresh token is missing', 401);
		}

		jwt.verify(refreshToken, process.env['JWT_REFRESH_SECRET']!);

		const tokens: TTokens = await authService.refresh(refreshToken);

		res.cookie('refreshToken', tokens.refresh, {
			httpOnly: true,
			secure: true,
			sameSite: 'strict',
			maxAge: 30 * 24 * 60 * 60 * 1000
		});

		res.status(200).json(tokens.access);
	} catch (error) {
		next(error);
	}
};

export const sendEmailVerification = async (req: Request, res: Response, next: NextFunction) => {
	try {
		await authService.sendEmailVerification(req.username);

		res.status(200).end();
	} catch (error) {
		next(error);
	}
};

export const verifyEmail = async (req: Request<unknown, unknown, TTokenSchema>, res: Response, next: NextFunction) => {
	try {
		const validatedBody: TTokenSchema = tokenSchema.parse(req.body);

		await authService.verifyEmail(validatedBody.token);

		res.status(200).end();
	} catch (error) {
		next(error);
	}
};

export const sendUsername = async (req: Request<unknown, unknown, TEmailSchema>, res: Response, next: NextFunction) => {
	try {
		const validatedBody: TEmailSchema = emailSchema.parse(req.body);

		await authService.sendUsername(validatedBody.email);

		res.status(200).end();
	} catch (error) {
		next(error);
	}
};

export const sendPasswordReset = async (req: Request<unknown, unknown, TEmailSchema>, res: Response, next: NextFunction) => {
	try {
		const validatedBody: TEmailSchema = emailSchema.parse(req.body);

		await authService.sendPasswordReset(validatedBody.email);

		res.status(200).end();
	} catch (error) {
		next(error);
	}
};

export const resetPassword = async (req: Request<unknown, unknown, TResetPasswordSchema>, res: Response, next: NextFunction) => {
	try {
		const validatedBody: TResetPasswordSchema = resetPasswordSchema.parse(req.body);

		await authService.resetPassword(validatedBody);

		res.status(200).end();
	} catch (error) {
		next(error);
	}
};

export const deleteAccount = async (req: Request, res: Response, next: NextFunction) => {
	try {
		await authService.deleteAccount(req.username);

		res.status(200).end();
	} catch (error) {
		next(error);
	}
};
