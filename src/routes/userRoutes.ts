import { Router } from 'express';
import {
	friendRequest,
	removeFriend,
	getFriends,
	getFriendRequestsFrom,
	getFriendRequestsTo,
	getStats,
	getPhraseManagementData
} from '../controllers/userController.js';
import { authorize } from '../middleware/authorize.js';

export const userRoutes = Router();

userRoutes.post('/friend/:username', authorize, friendRequest);
userRoutes.post('/unfriend/:username', authorize, removeFriend);
userRoutes.get('/friend-requests-from', authorize, getFriendRequestsFrom);
userRoutes.get('/friend-requests-to', authorize, getFriendRequestsTo);
userRoutes.get('/friends', authorize, getFriends);
userRoutes.get('/stats', authorize, getStats);
userRoutes.get('/phrase-management-data', authorize, getPhraseManagementData);
