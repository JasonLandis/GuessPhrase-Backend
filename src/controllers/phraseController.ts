import { Request, Response, NextFunction } from 'express';
import { GuessPhraseError } from '../models/coreModels.js';
import { TGlobalPhrase } from '../models/phraseModels.js';
import * as phraseService from '../services/phraseService.js';

export const getTodaysPhrase = async (req: Request<unknown, unknown, string>, res: Response<TGlobalPhrase>, next: NextFunction) => {
	try {
		if (typeof req.body !== 'string') {
			throw new GuessPhraseError('Date missing or invalid', 400);
		}

		const phrase: TGlobalPhrase = await phraseService.getTodaysPhrase(req.body);

		res.status(200).json(phrase);
	} catch (error) {
		next(error);
	}
};
