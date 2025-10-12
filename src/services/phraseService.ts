import 'dotenv/config';
import { db } from '../db.js';
import { TPhraseSchema } from '@jlandis1/guessphrase-shared';
import { GuessPhraseError } from '../models/coreModels.js';

export const getGlobalPhrase = async (date: string) => {
	const phrase = await db.oneOrNone<TPhraseSchema | null>(
		`
        SELECT phrase_id, phrase, hint, date, from_user, to_user
        FROM phrases
        WHERE date = $1 AND from_user IS NULL;
    `,
		[date]
	);

	if (phrase == null) {
		throw new GuessPhraseError('No phrase found for today :(', 404);
	}

	return phrase;
};

export const getPhraseAttempts = async (username: string, phrase_id: number) => {
	const phrase = await db.any<TPhraseSchema>(
		`
        SELECT phrase
        FROM phrase_attempts
        WHERE username = $1 AND phrase_id = $2;
    `,
		[username, phrase_id]
	);

	if (phrase == null) {
		throw new GuessPhraseError('There was an error retrieving your previous phrase attempts', 404);
	}

	return phrase;
};


export const submitAttempt = async (username: string, attempt: TPhraseSchema) => {
	const result = await db.result(
		`
        INSERT INTO phrase_attempts (phrase_id, username, phrase)
		VALUES ($1, $2, $3);
    `,
		[attempt.phrase_id, username, attempt.phrase]
	);

	if (result.rowCount === 0) {
		throw new GuessPhraseError('There was an error submitting the attempt', 500);
	}

	return;
};
