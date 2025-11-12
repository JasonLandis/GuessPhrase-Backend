import 'dotenv/config';
import { db } from '../db.js';
import { GuessPhraseError } from '../models/coreModels.js';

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

	const result = await db.result(
		`
		DELETE FROM friends
		WHERE (requestor = $1 AND recipient = $2) OR (requestor = $2 AND recipient = $1);
	`,
		[username, friend]
	);

	if (result.rowCount === 0) {
		throw new GuessPhraseError(`There was an error removing ${friend} from your friends`, 500);
	}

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
