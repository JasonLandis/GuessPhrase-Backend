import { Router } from 'express';
import { friendRequest, removeFriend, getFriends, getStats } from '../controllers/userController.js';
import { authorize } from '../middleware/authorize.js';

export const userRoutes = Router();

userRoutes.post('/friend/:username', authorize, friendRequest);
userRoutes.post('/unfriend/:username', authorize, removeFriend);
userRoutes.get('/friends', authorize, getFriends);
userRoutes.get('/stats', authorize, getStats);
