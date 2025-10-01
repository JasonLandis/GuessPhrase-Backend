import 'dotenv/config';
import { db } from '../db.js';
import { TPhraseSchema } from '@jlandis1/guessphrase-shared';
import { GuessPhraseError } from '../models/coreModels.js';

export const getGlobalPhrase = async (date: string) => {
	const phrase = await db.oneOrNone<TPhraseSchema | null>(
		`
        SELECT phrase, hint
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
