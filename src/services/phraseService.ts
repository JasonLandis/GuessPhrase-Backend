import 'dotenv/config';
import { db } from '../db.js';
import {
	TGlobalPhraseSchema,
	TUserPhraseSchema,
	TSubmitPhraseAttemptSchema,
	TCreatePhraseSchema,
	TUpdatePhraseSchema
} from '@jlandis1/guessphrase-shared';
import { GuessPhraseError } from '../models/coreModels.js';

export const getGlobalPhrase = async (date: string) => {
	const phrase = await db.oneOrNone<TGlobalPhraseSchema | null>(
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

	const phrase = await db.oneOrNone<TUserPhraseSchema | null>(
		`
        SELECT phrase_id, phrase, hint, date, from_user, to_user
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

	if (latestAttempt?.phrase === attempt.phrase) {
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
		throw new GuessPhraseError('There was an error submitting the attempt', 500);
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

	const result = await db.result(
		`
		INSERT INTO phrases (phrase, hint, date, from_user, to_user)
		VALUES ($1, $2, $3, $4, $5);
	`,
		[phrase.phrase, phrase.hint, phrase.date, username, phrase.to_user]
	);

	if (result.rowCount === 0) {
		throw new GuessPhraseError('There was an error sending your phrase', 500);
	}

	return;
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

	const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' }).substring(0, 10);

	if (phraseToDelete.date <= today) {
		throw new GuessPhraseError('You can only delete phrases for future dates', 400);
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

export const getGlobalDateData = async (username: string) => {
	const dateData = await db.any<{ date: string; status: string }>(
		`
		WITH latest_attempts AS (
			SELECT DISTINCT ON (pa.phrase_id) pa.phrase_id, pa.phrase, pa.attempt_date
			FROM phrase_attempts pa
			JOIN phrases p ON pa.phrase_id = p.phrase_id
			WHERE pa.username = $1 AND p.from_user IS NULL
			ORDER BY pa.phrase_id, pa.attempt_date DESC
		)
		SELECT p.date, CASE 
			WHEN p.phrase = la.phrase THEN 'solved' 
			ELSE 'attempted' 
		END AS status
		FROM phrases p
		JOIN latest_attempts la ON p.phrase_id = la.phrase_id;
    `,
		[username]
	);

	if (dateData == null) {
		throw new GuessPhraseError('There was an error retrieving your global date data', 404);
	}

	const formattedDateData: Record<string, 'solved' | 'attempted'> = {};

	dateData.forEach((record) => {
		formattedDateData[record.date] = record.status as 'solved' | 'attempted';
	});

	return formattedDateData;
};

export const getUserDateData = async (username: string, friend: string) => {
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

	const dateData = await db.any<{ date: string; status: string }>(
		`
		WITH latest_attempts AS (
			SELECT DISTINCT ON (pa.phrase_id) pa.phrase_id, pa.phrase, pa.attempt_date
			FROM phrase_attempts pa
			JOIN phrases p ON pa.phrase_id = p.phrase_id
			WHERE pa.username = $1 AND p.from_user = $2
			ORDER BY pa.phrase_id, pa.attempt_date DESC
		)
		SELECT p.date, CASE 
			WHEN p.phrase = la.phrase THEN 'solved' 
			ELSE 'attempted' 
		END AS status
		FROM phrases p
		JOIN latest_attempts la ON p.phrase_id = la.phrase_id;
    `,
		[username, friend]
	);

	if (dateData == null) {
		throw new GuessPhraseError(`There was an error retrieving your date data with user ${friend}`, 404);
	}

	const formattedDateData: Record<string, 'solved' | 'attempted'> = {};

	dateData.forEach((record) => {
		formattedDateData[record.date] = record.status as 'solved' | 'attempted';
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
