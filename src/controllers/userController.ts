import { Request, Response, NextFunction } from 'express';
import { usernameSchema, TUsernameSchema, TUserStatsCollectionSchema } from '@jlandis1/guessphrase-shared';
import { GuessPhraseError } from '../models/coreModels.js';
import * as userService from '../services/userService.js';

export const friendRequest = async (req: Request<TUsernameSchema>, res: Response, next: NextFunction) => {
	try {
		const validatedParams = usernameSchema.parse(req.params);

		if (validatedParams.username === req.username) {
			throw new GuessPhraseError('You cannot send a friend request to yourself', 400);
		}

		await userService.friendRequest(req.username, validatedParams.username);

		res.status(200).end();
	} catch (error) {
		next(error);
	}
};

export const removeFriend = async (req: Request<TUsernameSchema>, res: Response, next: NextFunction) => {
	try {
		const validatedParams = usernameSchema.parse(req.params);

		if (validatedParams.username === req.username) {
			throw new GuessPhraseError('You cannot remove yourself from your friends list', 400);
		}

		await userService.removeFriend(req.username, validatedParams.username);

		res.status(200).end();
	} catch (error) {
		next(error);
	}
};

export const getFriends = async (req: Request, res: Response<string[]>, next: NextFunction) => {
	try {
		const friends: string[] = await userService.getFriends(req.username);

		res.status(200).json(friends);
	} catch (error) {
		next(error);
	}
};

export const getStats = async (req: Request, res: Response<TUserStatsCollectionSchema>, next: NextFunction) => {
	try {
		const stats: TUserStatsCollectionSchema = await userService.getStats(req.username);

		res.status(200).json(stats);
	} catch (error) {
		next(error);
	}
}
