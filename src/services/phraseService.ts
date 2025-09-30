import 'dotenv/config';
import { db } from '../db.js';
import { TGlobalPhrase } from '../models/phraseModels.js';
import { GuessPhraseError } from '../models/coreModels.js';

export const getTodaysPhrase = async (date: string) => {
	const phrase = await db.oneOrNone<TGlobalPhrase | null>(
		`
        SELECT gp.date, p.phrase, p.hint 
        FROM phrases p
		JOIN global_phrases ON p.phrase_id = gp.phrase_id
        WHERE gp.date = $1;
    `,
		[date]
	);

	if (phrase == null) {
		throw new GuessPhraseError('No phrase found for today :(', 404);
	}

	return phrase;
};
