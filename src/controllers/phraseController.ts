import { Request, Response, NextFunction } from 'express';
import { TPhraseSchema, phraseSchema } from '@jlandis1/guessphrase-shared';
import * as phraseService from '../services/phraseService.js';

export const getGlobalPhrase = async (req: Request<{ date: string }>, res: Response<TPhraseSchema>, next: NextFunction) => {
	try {
		const phrase: TPhraseSchema = await phraseService.getGlobalPhrase(req.params.date);

		res.status(200).json(phrase);
	} catch (error) {
		next(error);
	}
};

export const submitAttempt = async (req: Request<unknown, unknown, TPhraseSchema>, res: Response, next: NextFunction) => {
	try {
		const validatedBody: TPhraseSchema = phraseSchema.parse(req.body);

		await phraseService.submitAttempt(req.username, validatedBody);

		res.status(200).end();
	} catch (error) {
		next(error);
	}
};
