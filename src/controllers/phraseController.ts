import { Request, Response, NextFunction } from 'express';
import {
	TDateSchema,
	TPhraseSchema,
	dateSchema,
	TDateUserSchema,
	dateUserSchema,
	TSubmitPhraseAttemptSchema,
	submitPhraseAttemptSchema,
	TPhraseIdSchema,
	phraseIdSchema,
	TCreatePhraseSchema,
	createPhraseSchema,
	TUpdatePhraseSchema,
	updatePhraseSchema,
	TUsernameSchema,
	usernameSchema,
	TWordsSchema,
	wordsSchema
} from '@jlandis1/guessphrase-shared';
import * as phraseService from '../services/phraseService.js';
import { GuessPhraseError } from '../models/coreModels.js';

export const getGlobalPhrase = async (req: Request<TDateSchema>, res: Response<TPhraseSchema>, next: NextFunction) => {
	try {
		const validatedParams: TDateSchema = dateSchema.parse(req.params);

		const today = new Date();
		today.setDate(today.getDate() + 1);

		const tomorrow = today.toLocaleDateString('en-CA', { timeZone: 'America/New_York' }).substring(0, 10);

		if (validatedParams.date > tomorrow) {
			throw new GuessPhraseError('You cannot view global phrases for dates in the future', 400);
		}

		const phrase: TPhraseSchema = await phraseService.getGlobalPhrase(validatedParams.date);

		res.status(200).json(phrase);
	} catch (error) {
		next(error);
	}
};

export const getUserPhrase = async (req: Request<TDateUserSchema>, res: Response<TPhraseSchema>, next: NextFunction) => {
	try {
		const validatedParams: TDateUserSchema = dateUserSchema.parse(req.params);

		const today = new Date();
		today.setDate(today.getDate() + 1);

		const tomorrow = today.toLocaleDateString('en-CA', { timeZone: 'America/New_York' }).substring(0, 10);

		if (validatedParams.date > tomorrow) {
			throw new GuessPhraseError('You cannot view user phrases for dates in the future', 400);
		}

		const phrase: TPhraseSchema = await phraseService.getUserPhrase(req.username, validatedParams.date, validatedParams.username);

		res.status(200).json(phrase);
	} catch (error) {
		next(error);
	}
};

export const submitAttempt = async (req: Request<unknown, unknown, TSubmitPhraseAttemptSchema>, res: Response, next: NextFunction) => {
	try {
		const validatedBody: TSubmitPhraseAttemptSchema = submitPhraseAttemptSchema.parse(req.body);

		await phraseService.submitAttempt(req.username, validatedBody);

		res.status(200).end();
	} catch (error) {
		next(error);
	}
};

export const submitUnauthenticatedAttempt = async (req: Request<unknown, unknown, TSubmitPhraseAttemptSchema>, res: Response, next: NextFunction) => {
	try {
		const validatedBody: TSubmitPhraseAttemptSchema = submitPhraseAttemptSchema.parse(req.body);

		await phraseService.submitUnauthenticatedAttempt(validatedBody);

		res.status(200).end();
	} catch (error) {
		next(error);
	}
};

export const getPhraseAttempts = async (req: Request<{ phrase_id: string }>, res: Response<string[]>, next: NextFunction) => {
	try {
		const validatedParams: TPhraseIdSchema = phraseIdSchema.parse(req.params);

		const attemptPhrases: string[] = await phraseService.getPhraseAttempts(req.username, validatedParams.phrase_id);

		res.status(200).json(attemptPhrases);
	} catch (error) {
		next(error);
	}
};

export const createUserPhrase = async (req: Request<unknown, unknown, TCreatePhraseSchema>, res: Response<number>, next: NextFunction) => {
	try {
		const validatedBody: TCreatePhraseSchema = createPhraseSchema.parse(req.body);

		const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' }).substring(0, 10);

		if (validatedBody.date <= today) {
			throw new GuessPhraseError('You can only create phrases for future dates', 400);
		}

		const phraseId = await phraseService.createUserPhrase(req.username, validatedBody);

		res.status(200).json(phraseId);
	} catch (error) {
		next(error);
	}
};

export const updateUserPhrase = async (req: Request<unknown, unknown, TUpdatePhraseSchema>, res: Response, next: NextFunction) => {
	try {
		const validatedBody: TUpdatePhraseSchema = updatePhraseSchema.parse(req.body);

		await phraseService.updateUserPhrase(req.username, validatedBody);

		res.status(200).end();
	} catch (error) {
		next(error);
	}
};

export const deleteUserPhrase = async (req: Request<{ phrase_id: string }>, res: Response, next: NextFunction) => {
	try {
		const validatedParams: TPhraseIdSchema = phraseIdSchema.parse(req.params);

		await phraseService.deleteUserPhrase(req.username, validatedParams.phrase_id);

		res.status(200).end();
	} catch (error) {
		next(error);
	}
};

export const getGlobalDateData = async (req: Request, res: Response<Record<string, boolean>>, next: NextFunction) => {
	try {
		const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' }).substring(0, 10);

		const dateData: Record<string, boolean> = await phraseService.getGlobalDateData(req.username, today);

		res.status(200).json(dateData);
	} catch (error) {
		next(error);
	}
};

export const getUserDateData = async (req: Request<TUsernameSchema>, res: Response<Record<string, boolean>>, next: NextFunction) => {
	try {
		const validatedParams: TUsernameSchema = usernameSchema.parse(req.params);

		const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' }).substring(0, 10);

		const dateData: Record<string, boolean> = await phraseService.getUserDateData(req.username, validatedParams.username, today);

		res.status(200).json(dateData);
	} catch (error) {
		next(error);
	}
};

export const validateWords = async (req: Request<unknown, unknown, TWordsSchema>, res: Response<string[]>, next: NextFunction) => {
	try {
		const validatedBody: TWordsSchema = wordsSchema.parse(req.body);

		const results: string[] = await phraseService.validateWords(validatedBody.words);

		res.status(200).json(results);
	} catch (error) {
		next(error);
	}
};
