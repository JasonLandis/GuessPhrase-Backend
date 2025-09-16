import { Request, Response, NextFunction } from 'express';
import { GuessPhraseError } from '../models/coreModels.js';
import jwt from 'jsonwebtoken';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const errorHandler = (err: unknown, req: Request, res: Response<string>, next: NextFunction) => {
	console.log(err);
	if (err instanceof GuessPhraseError) {
		res.status(err.status).json(err.message);
		return;
	}

	if (err instanceof jwt.JsonWebTokenError) {
		res.status(401).json('Token is invalid');
		return;
	}

	if (typeof err === 'object' && err !== null && 'name' in err && err.name === 'ZodError') {
		res.status(400).json('Invalid request data');
		return;
	}

	res.status(500).json('Internal server error');
};
