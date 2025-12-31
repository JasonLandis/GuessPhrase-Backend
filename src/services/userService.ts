import 'dotenv/config';
import { db } from '../db.js';
import { GuessPhraseError } from '../models/coreModels.js';
import { TUserStatsCollectionSchema, TUserStatsDateDataSchema, TUserPhraseManagementCollectionSchema } from '@jlandis1/guessphrase-shared';

export const friendRequest = async (username: string, friend: string) => {
	const user = await db.oneOrNone<{ username: string }>(
		`
		SELECT username
		FROM users
		WHERE username = $1;
	`,
		[friend]
	);

	if (user === null) {
		throw new GuessPhraseError(`User ${friend} does not exist`, 404);
	}

	const relation = await db.oneOrNone<{ requestor: string; recipient: string; status: boolean }>(
		`
		SELECT requestor, recipient, status
		FROM friends
		WHERE ((requestor = $1 AND recipient = $2) OR (requestor = $2 AND recipient = $1));
	`,
		[username, friend]
	);

	if (relation !== null && relation.status === true) {
		throw new GuessPhraseError(`You are already friends with ${friend}`, 500);
	}

	if (relation !== null && relation.status === false && relation.requestor === username) {
		throw new GuessPhraseError(`A friend request is already pending with ${friend}`, 500);
	}

	if (relation !== null && relation.status === false && relation.recipient === username) {
		const update = await db.result(
			`
			UPDATE friends
			SET status = TRUE, friends_at = NOW()
			WHERE requestor = $1 AND recipient = $2;
		`,
			[friend, username]
		);

		if (update.rowCount === 0) {
			throw new GuessPhraseError(`There was an error accepting the friend request from ${friend}`, 500);
		}

		return;
	}

	const result = await db.result(
		`
		INSERT INTO friends (requestor, recipient, status)
		VALUES ($1, $2, FALSE);
	`,
		[username, friend]
	);

	if (result.rowCount === 0) {
		throw new GuessPhraseError(`There was an error sending the friend request to ${friend}`, 500);
	}

	return;
};

export const removeFriend = async (username: string, friend: string) => {
	const relation = await db.oneOrNone<{ requestor: string; recipient: string; status: boolean }>(
		`
		SELECT requestor, recipient, status
		FROM friends
		WHERE ((requestor = $1 AND recipient = $2) OR (requestor = $2 AND recipient = $1));
	`,
		[username, friend]
	);

	if (relation === null || relation.status === false) {
		throw new GuessPhraseError(`You are not friends with ${friend}`, 500);
	}

	await db.none(
		`
		DELETE FROM friends
		WHERE (requestor = $1 AND recipient = $2) OR (requestor = $2 AND recipient = $1);

		DELETE FROM phrase_attempts
		WHERE username = $1 AND phrase_id IN (
			SELECT phrase_id
			FROM phrases
			WHERE to_user = $2
		);

		DELETE FROM phrase_attempts
		WHERE username = $2 AND phrase_id IN (
			SELECT phrase_id
			FROM phrases
			WHERE to_user = $1
		);

		DELETE FROM phrases
		WHERE from_user = $1 AND to_user = $2;

		DELETE FROM phrases
		WHERE from_user = $2 AND to_user = $1;
	`,
		[username, friend]
	);

	return;
};

export const getFriends = async (username: string) => {
	const friends = await db.manyOrNone<{ friend: string }>(
		`
		SELECT
			CASE
				WHEN requestor = $1 THEN recipient
				ELSE requestor
			END AS friend
		FROM friends
		WHERE (requestor = $1 OR recipient = $1) AND status = TRUE;
	`,
		[username]
	);

	return friends.map((f) => f.friend);
};

export const getIncomingFriendRequests = async (username: string) => {
	const requestors = await db.manyOrNone<{ requestor: string }>(
		`
		SELECT requestor
		FROM friends
		WHERE recipient = $1 AND status = FALSE
		ORDER BY created_at ASC;
	`,
		[username]
	);

	return requestors.map((v) => v.requestor);
};

export const declineFriendRequest = async (username: string, friend: string) => {
	const relation = await db.oneOrNone<{ requestor: string; recipient: string; status: boolean }>(
		`
		SELECT requestor, recipient, status
		FROM friends
		WHERE ((requestor = $1 AND recipient = $2) OR (requestor = $2 AND recipient = $1));
	`,
		[username, friend]
	);

	if (relation === null) return;

	if (relation !== null && relation.status === true) {
		throw new GuessPhraseError(`You are already friends with ${friend}`, 500);
	}

	const remove = await db.result(
		`
		DELETE FROM friends
		WHERE requestor = $1 AND recipient = $2;
	`,
		[friend, username]
	);

	if (remove.rowCount === 0) {
		throw new GuessPhraseError(`There was an error declining the friend request from ${friend}`, 500);
	}

	return;
};

export const getStats = async (username: string, today: string) => {
	const data = await db.many<TUserStatsDateDataSchema>(
		`
		WITH 
		attempts AS (
			SELECT phrase_id, COUNT(1)::int AS attempts
			FROM phrase_attempts
			WHERE username = $1
			GROUP BY phrase_id
		),
		latest_attempts AS (
			SELECT DISTINCT ON (phrase_id) phrase_id, phrase
			FROM phrase_attempts
			WHERE username = $1
			ORDER BY phrase_id, attempt_date DESC
		)
		SELECT p.date, p.phrase, p.from_user AS creator, 
			CASE WHEN a.attempts IS NULL THEN 0 ELSE a.attempts END, 
			CASE WHEN la.phrase = p.phrase THEN TRUE ELSE FALSE END AS solved
		FROM phrases p
		LEFT JOIN attempts a ON p.phrase_id = a.phrase_id
		LEFT JOIN latest_attempts la ON p.phrase_id = la.phrase_id
		WHERE date <= $2
		AND (to_user IS NULL OR to_user = $1)
		ORDER BY date ASC, creator DESC;
	`,
		[username, today]
	);

	const stats: TUserStatsCollectionSchema = {
		phrases: {},
		attempts: {},
		solved_phrases: {},
		percentage_phrases_solved: {},
		average_attempts_for_solve: {},
		date_data: {}
	};

	// TOTAL CALCULATIONS - KEY IN DICTIONARY IS REPRESENTED AS "TOTAL"
	stats.phrases['TOTAL'] = data.length;
	stats.attempts['TOTAL'] = data.reduce((sum, x) => sum + x.attempts, 0);
	stats.solved_phrases['TOTAL'] = data.filter((x) => x.solved).length;
	stats.percentage_phrases_solved['TOTAL'] =
		stats.phrases['TOTAL'] === 0 ? 0 : Math.round((stats.solved_phrases['TOTAL'] / stats.phrases['TOTAL']) * 100 * 100) / 100;
	stats.average_attempts_for_solve['TOTAL'] =
		stats.solved_phrases['TOTAL'] === 0
			? 0
			: Math.round((data.filter((x) => x.solved).reduce((sum, x) => sum + x.attempts, 0) / stats.solved_phrases['TOTAL']) * 100) / 100;
	stats.date_data['TOTAL'] = {};
	data.forEach((x) => {
		if (x.date in stats.date_data['TOTAL']!) {
			if (stats.date_data['TOTAL']![x.date]!.complete && !x.solved) {
				stats.date_data['TOTAL']![x.date]!.complete = false;
			}
			stats.date_data['TOTAL']![x.date]!.data.push({
				date: x.date,
				phrase: x.phrase,
				creator: x.creator,
				attempts: x.attempts,
				solved: x.solved
			});
		} else {
			stats.date_data['TOTAL']![x.date] = {
				complete: x.solved,
				data: [
					{
						date: x.date,
						phrase: x.phrase,
						creator: x.creator,
						attempts: x.attempts,
						solved: x.solved
					}
				]
			};
		}
	});

	// GLOBAL CALCULATIONS - KEY IN DICTIONARY IS REPRESENTED AS "GLOBAL"
	const globalData = data.filter((x) => x.creator === null);
	stats.phrases['GLOBAL'] = globalData.length;
	stats.attempts['GLOBAL'] = globalData.reduce((sum, x) => sum + x.attempts, 0);
	stats.solved_phrases['GLOBAL'] = globalData.filter((x) => x.solved).length;
	stats.percentage_phrases_solved['GLOBAL'] =
		stats.phrases['GLOBAL'] === 0 ? 0 : Math.round((stats.solved_phrases['GLOBAL'] / stats.phrases['GLOBAL']) * 100 * 100) / 100;
	stats.average_attempts_for_solve['GLOBAL'] =
		stats.solved_phrases['GLOBAL'] === 0
			? 0
			: Math.round((globalData.filter((x) => x.solved).reduce((sum, x) => sum + x.attempts, 0) / stats.solved_phrases['GLOBAL']) * 100) /
				100;
	stats.date_data['GLOBAL'] = {};
	globalData.forEach((x) => {
		stats.date_data['GLOBAL']![x.date] = {
			complete: x.solved,
			data: [
				{
					date: x.date,
					phrase: x.phrase,
					creator: x.creator,
					attempts: x.attempts,
					solved: x.solved
				}
			]
		};
	});

	// USER CALCULATIONS - KEY IN DICTIONARY IS REPRESENTED AS "U-" PLUS THE USER'S USERNAME
	const distinctUsers = [...new Set(data.filter((x) => x.creator !== null).map((x) => x.creator!))];
	distinctUsers.forEach((username) => {
		const userData = data.filter((x) => x.creator === username);
		const key = `U-${username}`;
		stats.phrases[key] = userData.length;
		stats.attempts[key] = userData.reduce((sum, x) => sum + x.attempts, 0);
		stats.solved_phrases[key] = userData.filter((x) => x.solved).length;
		stats.percentage_phrases_solved[key] =
			stats.phrases[key] === 0 ? 0 : Math.round((stats.solved_phrases[key] / stats.phrases[key]) * 100 * 100) / 100;
		stats.average_attempts_for_solve[key] =
			stats.solved_phrases[key] === 0
				? 0
				: Math.round((userData.filter((x) => x.solved).reduce((sum, x) => sum + x.attempts, 0) / stats.solved_phrases[key]) * 100) / 100;
		stats.date_data[key] = {};
		userData.forEach((x) => {
			stats.date_data[key]![x.date] = {
				complete: x.solved,
				data: [
					{
						date: x.date,
						phrase: x.phrase,
						creator: x.creator,
						attempts: x.attempts,
						solved: x.solved
					}
				]
			};
		});
	});

	return stats;
};

export const getPhraseManagementData = async (username: string) => {
	const data = await db.manyOrNone<{ phrase_id: number; phrase: string; hint?: string; date: string; to_user: string }>(
		`
		SELECT phrase_id, phrase, hint, date, to_user
		FROM phrases
		WHERE from_user = $1
	`,
		[username]
	);

	const managementData: TUserPhraseManagementCollectionSchema = {
		phrases: {},
		date_data: {}
	};

	// TOTAL CALCULATIONS - KEY IN DICTIONARY IS REPRESENTED AS "TOTAL"
	managementData.phrases['TOTAL'] = data.length;
	managementData.date_data['TOTAL'] = {};
	data.forEach((x) => {
		if (x.date in managementData.date_data['TOTAL']!) {
			managementData.date_data['TOTAL']![x.date]!.push({
				phrase_id: x.phrase_id,
				phrase: x.phrase,
				hint: x.hint,
				to_user: x.to_user
			});
		} else {
			managementData.date_data['TOTAL']![x.date] = [
				{
					phrase_id: x.phrase_id,
					phrase: x.phrase,
					hint: x.hint,
					to_user: x.to_user
				}
			];
		}
	});

	// USER CALCULATIONS - KEY IN DICTIONARY IS REPRESENTED AS "U-" PLUS THE USER'S USERNAME
	const distinctUsers = [...new Set(data.map((x) => x.to_user))];
	distinctUsers.forEach((username) => {
		const userData = data.filter((x) => x.to_user === username);
		const key = `U-${username}`;
		managementData.phrases[key] = userData.length;
		managementData.date_data[key] = {};
		userData.forEach((x) => {
			managementData.date_data[key]![x.date] = [
				{
					phrase_id: x.phrase_id,
					phrase: x.phrase,
					hint: x.hint,
					to_user: x.to_user
				}
			];
		});
	});

	return managementData;
};
