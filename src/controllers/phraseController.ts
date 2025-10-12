import { Request, Response, NextFunction } from 'express';
import { TPhraseSchema, phraseSchema } from '@jlandis1/guessphrase-shared';
import * as phraseService from '../services/phraseService.js';
import { GuessPhraseError } from '../models/coreModels.js';

export const getGlobalPhrase = async (req: Request<{ date?: string }>, res: Response<TPhraseSchema>, next: NextFunction) => {
	try {
		if (!req.params.date) {
			throw new GuessPhraseError('Date parameter is required', 400);
		}

		const dateRegex = /^(0?[1-9]|1[0-2])-(0?[1-9]|[12][0-9]|3[01])-(\d{4})$/;
		if (!dateRegex.test(req.params.date)) {
			throw new GuessPhraseError('Date parameter must follow the format m-d-yyyy', 400);
		}

		const phrase: TPhraseSchema = await phraseService.getGlobalPhrase(req.params.date);

		res.status(200).json(phrase);
	} catch (error) {
		next(error);
	}
};

export const getPhraseAttempts = async (req: Request<{ phrase_id?: number }>, res: Response<TPhraseSchema[]>, next: NextFunction) => {
	try {
		if (!req.params.phrase_id) {
			throw new GuessPhraseError('Phrase ID parameter is required', 400);
		}

		if (isNaN(Number(req.params.phrase_id))) {
			throw new GuessPhraseError('Phrase ID parameter must be a number', 400);
		}

		const attempts: TPhraseSchema[] = await phraseService.getPhraseAttempts(req.username, req.params.phrase_id);

		res.status(200).json(attempts);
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
