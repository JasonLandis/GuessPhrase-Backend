import { Request, Response, NextFunction } from 'express';
import { TPhraseSchema } from '@jlandis1/guessphrase-shared';
import * as phraseService from '../services/phraseService.js';

export const getGlobalPhrase = async (req: Request<{ date: string }>, res: Response<TPhraseSchema>, next: NextFunction) => {
	try {
		const phrase: TPhraseSchema = await phraseService.getGlobalPhrase(req.params.date);

		res.status(200).json(phrase);
	} catch (error) {
		next(error);
	}
};
