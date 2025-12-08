import { Request, Response, NextFunction } from 'express';
import { GuessPhraseError } from '../models/coreModels.js';

export const notFoundHandler = (req: Request, res: Response, next: NextFunction) => {
	next(new GuessPhraseError('The requested route was not found', 404));
};
