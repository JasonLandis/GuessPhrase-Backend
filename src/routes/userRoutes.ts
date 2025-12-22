import { Router } from 'express';
import {
	friendRequest,
	removeFriend,
	getFriends,
	getIncomingFriendRequests,
	declineFriendRequest,
	getStats,
	getPhraseManagementData
} from '../controllers/userController.js';
import { authorize } from '../middleware/authorize.js';

export const userRoutes = Router();

userRoutes.post('/friend/:username', authorize, friendRequest);
userRoutes.post('/unfriend/:username', authorize, removeFriend);
userRoutes.get('/friends', authorize, getFriends);
userRoutes.get('/incoming-friend-requests', authorize, getIncomingFriendRequests);
userRoutes.post('/decline-friend-request/:username', authorize, declineFriendRequest);
userRoutes.get('/stats', authorize, getStats);
userRoutes.get('/phrase-management-data', authorize, getPhraseManagementData);
