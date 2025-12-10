import { Request, Response } from 'express';

export const notFoundHandler = (req: Request, res: Response) => {
	res.status(404).json({
		type: 'GuessPhraseError',
		message: 'The requested route was not found'
	});
};
