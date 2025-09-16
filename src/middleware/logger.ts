import { Request, Response, NextFunction } from 'express';

export const logger = (req: Request, res: Response, next: NextFunction) => {
	console.log(req.method, req.url);

	res.on('finish', () => {
		console.log(`Status Code: ${res.statusCode}\n`);
	});

	next();
};
