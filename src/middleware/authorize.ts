import { Request, Response, NextFunction } from 'express';
import 'dotenv/config';
import jwt from 'jsonwebtoken';
import { GuessPhraseError } from '../models/coreModels.js';

export const authorize = (req: Request, res: Response, next: NextFunction) => {
	try {
		const authHeader = req.headers.authorization;
		if (!authHeader) {
			throw new GuessPhraseError('An authentication error occured', 401);
		}

		const token = authHeader.split(' ')[1];
		if (!token) {
			throw new GuessPhraseError('An authentication error occured', 401);
		}

		const decoded = jwt.verify(token, process.env['JWT_ACCESS_SECRET']!);

		if (typeof decoded === 'object' && 'username' in decoded) {
			req.username = decoded['username'];
			return next();
		}

		throw new GuessPhraseError('An authentication error occured', 401);
	} catch (error) {
		next(error);
	}
};
