import 'dotenv/config';
import { db } from '../db.js';
import { TPhraseSchema, TSubmitPhraseAttemptSchema, TCreatePhraseSchema, TUpdatePhraseSchema } from '@jlandis1/guessphrase-shared';
import { GuessPhraseError } from '../models/coreModels.js';

export const getGlobalPhrase = async (date: string) => {
	const phrase = await db.oneOrNone<TPhraseSchema | null>(
		`
        SELECT phrase_id, phrase, hint, date
        FROM phrases
        WHERE date = $1 AND from_user IS NULL;
    `,
		[date]
	);

	if (phrase === null) {
		throw new GuessPhraseError(`No global phrase found for ${date} :(`, 404);
	}

	return phrase;
};

export const getUserPhrase = async (username: string, date: string, friend: string) => {
	const result = await db.result<{ requestor: string }>(
		`
		SELECT requestor
		FROM friends
		WHERE ((requestor = $1 AND recipient = $2) OR (requestor = $2 AND recipient = $1)) AND status = TRUE;
	`,
		[username, friend]
	);

	if (result.rowCount === 0) {
		throw new GuessPhraseError("You are not authorized to view this user's phrase", 403);
	}

	const phrase = await db.oneOrNone<TPhraseSchema | null>(
		`
        SELECT phrase_id, phrase, hint, date
        FROM phrases
        WHERE date = $1 AND from_user = $2 and to_user = $3;
    `,
		[date, friend, username]
	);

	if (phrase == null) {
		throw new GuessPhraseError(`No phrase found for ${date} from user ${friend} :(`, 404);
	}

	return phrase;
};

export const submitAttempt = async (username: string, attempt: TSubmitPhraseAttemptSchema) => {
	const record = await db.oneOrNone<{ phrase_id: number; phrase: string; date: string }>(
		`
		SELECT phrase_id, phrase, date
		FROM phrases
		WHERE phrase_id = $1 AND (from_user IS NULL OR to_user = $2);
	`,
		[attempt.phrase_id, username]
	);

	const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' }).substring(0, 10);

	if (record === null || record.date > today) {
		throw new GuessPhraseError('You cannot submit an attempt for this phrase', 403);
	}

	const latestAttempt = await db.oneOrNone<{ phrase: string }>(
		`
		SELECT phrase
		FROM phrase_attempts
		WHERE username = $1 AND phrase_id = $2
		ORDER BY attempt_date DESC
		LIMIT 1;
	`,
		[username, attempt.phrase_id]
	);

	if (latestAttempt?.phrase === attempt.phrase && attempt.phrase === record.phrase) {
		throw new GuessPhraseError('You have already solved this phrase!', 400);
	}

	const normalize = (s: string) =>
		s
			.trim()
			.toLowerCase()
			.replace(/[^a-z\s]/g, '')
			.split(/\s+/);

	const phraseWords = normalize(record.phrase);
	const attemptWords = normalize(attempt.phrase);

	if (phraseWords.length !== attemptWords.length || !phraseWords.every((word, index) => word.length === attemptWords[index]!.length)) {
		throw new GuessPhraseError('Invalid attempt phrase', 400);
	}

	const result = await db.result(
		`
        INSERT INTO phrase_attempts (phrase_id, username, phrase)
		VALUES ($1, $2, $3);
    `,
		[attempt.phrase_id, username, attempt.phrase]
	);

	if (result.rowCount === 0) {
		throw new GuessPhraseError('An error occured while saving the previous attempt', 500);
	}

	return;
};

export const submitUnauthenticatedAttempt = async (attempt: TSubmitPhraseAttemptSchema) => {
	const record = await db.oneOrNone<{ phrase_id: number; phrase: string; date: string }>(
		`
		SELECT phrase_id, phrase, date
		FROM phrases
		WHERE phrase_id = $1 AND from_user IS NULL;
	`,
		[attempt.phrase_id]
	);

	const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' }).substring(0, 10);

	if (record === null || record.date > today) {
		throw new GuessPhraseError('An unauthenticated attempt cannot be made for this phrase', 403);
	}

	const normalize = (s: string) =>
		s
			.trim()
			.toLowerCase()
			.replace(/[^a-z\s]/g, '')
			.split(/\s+/);

	const phraseWords = normalize(record.phrase);
	const attemptWords = normalize(attempt.phrase);

	if (phraseWords.length !== attemptWords.length || !phraseWords.every((word, index) => word.length === attemptWords[index]!.length)) {
		throw new GuessPhraseError('Invalid unauthenticated attempt phrase', 400);
	}

	const result = await db.result(
		`
        INSERT INTO unauthenticated_phrase_attempts (phrase_id, phrase)
		VALUES ($1, $2);
    `,
		[attempt.phrase_id, attempt.phrase]
	);

	if (result.rowCount === 0) {
		throw new GuessPhraseError('An error occured while saving an unauthenticated attempt', 500);
	}

	return;
};

export const getPhraseAttempts = async (username: string, phrase_id: number) => {
	const phrases = await db.any<{ phrase: string }>(
		`
        SELECT phrase
        FROM phrase_attempts
        WHERE username = $1 AND phrase_id = $2;
    `,
		[username, phrase_id]
	);

	return phrases.map((p) => p.phrase);
};

export const createUserPhrase = async (username: string, phrase: TCreatePhraseSchema) => {
	const friendResult = await db.result<{ requestor: string }>(
		`
		SELECT requestor
		FROM friends
		WHERE ((requestor = $1 AND recipient = $2) OR (requestor = $2 AND recipient = $1)) AND status = TRUE;
	`,
		[username, phrase.to_user]
	);

	if (friendResult.rowCount === 0) {
		throw new GuessPhraseError(`You are not friends with ${phrase.to_user}`, 403);
	}

	const existingPhrase = await db.oneOrNone<{ phrase_id: number }>(
		`
		SELECT phrase_id
		FROM phrases
		WHERE date = $1 AND from_user = $2 AND to_user = $3;
	`,
		[phrase.date, username, phrase.to_user]
	);

	if (existingPhrase !== null) {
		throw new GuessPhraseError(`You have already sent a phrase to ${phrase.to_user} for ${phrase.date}`, 400);
	}

	const createdPhrase = await db.one<{ phrase_id: number }>(
		`
		INSERT INTO phrases (phrase, hint, date, from_user, to_user)
		VALUES ($1, $2, $3, $4, $5)
		RETURNING phrase_id;
	`,
		[phrase.phrase, phrase.hint, phrase.date, username, phrase.to_user]
	);

	return createdPhrase.phrase_id;
};

export const updateUserPhrase = async (username: string, phrase: TUpdatePhraseSchema) => {
	const phraseToUpdate = await db.oneOrNone<{ from_user: string; to_user: string; date: string }>(
		`
		SELECT from_user, to_user, date
		FROM phrases
		WHERE phrase_id = $1;
	`,
		[phrase.phrase_id]
	);

	if (phraseToUpdate == null) {
		throw new GuessPhraseError('No phrase found', 404);
	}

	if (phraseToUpdate.from_user !== username) {
		throw new GuessPhraseError('You are not authorized to update this phrase', 403);
	}

	const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' }).substring(0, 10);

	if (phraseToUpdate.date <= today) {
		throw new GuessPhraseError('You can only update phrases for future dates', 400);
	}

	const friendResult = await db.result<{ requestor: string }>(
		`
		SELECT requestor
		FROM friends
		WHERE ((requestor = $1 AND recipient = $2) OR (requestor = $2 AND recipient = $1)) AND status = TRUE;
	`,
		[username, phraseToUpdate.to_user]
	);

	if (friendResult.rowCount === 0) {
		throw new GuessPhraseError(`You are not friends with ${phraseToUpdate.to_user}`, 403);
	}

	const result = await db.result(
		`
		UPDATE phrases
		SET phrase = $1, hint = $2
		WHERE phrase_id = $3;
	`,
		[phrase.phrase, phrase.hint, phrase.phrase_id]
	);

	if (result.rowCount === 0) {
		throw new GuessPhraseError('There was an error updating your phrase', 500);
	}

	return;
};

export const deleteUserPhrase = async (username: string, phrase_id: number) => {
	const phraseToDelete = await db.oneOrNone<{ date: string }>(
		`
		SELECT date
		FROM phrases
		WHERE phrase_id = $1 AND from_user = $2;
	`,
		[phrase_id, username]
	);

	if (phraseToDelete == null) {
		throw new GuessPhraseError('No phrase found', 404);
	}

	const result = await db.result(
		`
		DELETE FROM phrases
		WHERE phrase_id = $1;
	`,
		[phrase_id]
	);

	if (result.rowCount === 0) {
		throw new GuessPhraseError('There was an error deleting your phrase', 500);
	}

	return;
};

export const getGlobalDateData = async (username: string, today: string) => {
	const dateData = await db.any<{ date: string; solved: boolean }>(
		`
		WITH latest_attempts AS (
			SELECT DISTINCT ON (pa.phrase_id) pa.phrase_id, pa.phrase, pa.attempt_date
			FROM phrase_attempts pa
			JOIN phrases p ON pa.phrase_id = p.phrase_id
			WHERE pa.username = $1 AND p.from_user IS NULL AND p.date <= $2
			ORDER BY pa.phrase_id, pa.attempt_date DESC
		)
		SELECT p.date, CASE 
			WHEN la.phrase IS NULL THEN FALSE 
			WHEN p.phrase = la.phrase THEN TRUE 
			ELSE FALSE 
		END AS solved
		FROM phrases p
		LEFT JOIN latest_attempts la ON p.phrase_id = la.phrase_id
		WHERE from_user IS NULL AND p.date <= $2;
    `,
		[username, today]
	);

	const formattedDateData: Record<string, boolean> = {};

	dateData.forEach((record) => {
		formattedDateData[record.date] = record.solved;
	});

	return formattedDateData;
};

export const getUserDateData = async (username: string, friend: string, today: string) => {
	const result = await db.result<{ requestor: string }>(
		`
		SELECT requestor
		FROM friends
		WHERE ((requestor = $1 AND recipient = $2) OR (requestor = $2 AND recipient = $1)) AND status = TRUE;
	`,
		[username, friend]
	);

	if (result.rowCount === 0) {
		throw new GuessPhraseError(`You are not friends with ${friend}`, 403);
	}

	const dateData = await db.any<{ date: string; solved: boolean }>(
		`
		WITH latest_attempts AS (
			SELECT DISTINCT ON (pa.phrase_id) pa.phrase_id, pa.phrase, pa.attempt_date
			FROM phrase_attempts pa
			JOIN phrases p ON pa.phrase_id = p.phrase_id
			WHERE pa.username = $1 AND p.from_user = $2 AND p.date <= $3
			ORDER BY pa.phrase_id, pa.attempt_date DESC
		)
		SELECT p.date, CASE 
			WHEN la.phrase IS NULL THEN FALSE 
			WHEN p.phrase = la.phrase THEN TRUE 
			ELSE FALSE 
		END AS solved
		FROM phrases p
		LEFT JOIN latest_attempts la ON p.phrase_id = la.phrase_id
		WHERE to_user = $1 AND from_user = $2 AND p.date <= $3;

    `,
		[username, friend, today]
	);

	const formattedDateData: Record<string, boolean> = {};

	dateData.forEach((record) => {
		formattedDateData[record.date] = record.solved;
	});

	return formattedDateData;
};

export const validateWords = async (words: string[]) => {
	const validWords = await db.any<{ word: string }>(
		`
		SELECT word
		FROM words
		WHERE word = ANY($1);
	`,
		[words]
	);

	return validWords.map((w) => w.word);
};
