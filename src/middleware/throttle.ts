import { Request, Response, NextFunction } from 'express';
import { RateLimiterRedis } from 'rate-limiter-flexible';
import { redis } from '../redis.js';

export const makeThrottle = (opts: {
	points: number; // [points] requests
	duration: number; // per [duration] seconds
	blockDuration: number; // blocks requests for [blockDuration] seconds after the [points + 1] request attempt
	keyPrefix: string; // must be unique for each endpoint
}) => {
	const limiter = new RateLimiterRedis({
		storeClient: redis,
		...opts
	});

	return async (req: Request, res: Response, next: NextFunction) => {
		try {
			const key = req.ip ?? 'unknown';
			await limiter.consume(key);
			next();
		} catch (err) {
			next(err);
		}
	};
};
