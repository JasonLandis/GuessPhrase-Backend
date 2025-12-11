import * as Sentry from '@sentry/node';
import { Request, Response, NextFunction } from 'express';
import { GuessPhraseError } from '../models/coreModels.js';
import { ZodError } from '@jlandis1/guessphrase-shared';
import { RateLimiterRes } from 'rate-limiter-flexible';
import jwt from 'jsonwebtoken';

export const errorHandler = (
	err: unknown,
	req: Request,
	res: Response<{ type: 'GuessPhraseError'; message: string }>,
	// eslint-disable-next-line @typescript-eslint/no-unused-vars
	next: NextFunction
) => {
	Sentry.captureException(err);

	const errorType = 'GuessPhraseError';

	if (err instanceof GuessPhraseError) {
		res.status(err.status).json({
			type: errorType,
			message: err.message
		});
		return;
	}

	if (err instanceof jwt.JsonWebTokenError) {
		res.status(401).json({
			type: errorType,
			message: 'An authentication error occured'
		});
		return;
	}

	if (err instanceof ZodError) {
		res.status(400).json({
			type: errorType,
			message: 'The request contained invalid data'
		});
		return;
	}

	if (err instanceof RateLimiterRes) {
		const secs = Math.max(1, Math.round(err.msBeforeNext / 1000));
		res.set('Retry-After', String(secs));
		res.status(429).json({
			type: errorType,
			message: 'Too Many Requests'
		});
		return;
	}

	res.status(500).json({
		type: errorType,
		message: 'An internal server error occured'
	});
};
