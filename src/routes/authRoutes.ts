import { Router } from 'express';
import { register, login, logout, refresh } from '../controllers/authController.js';
import { authorize } from '../middleware/authorize.js';

export const authRoutes = Router();

authRoutes.post('/register', register);
authRoutes.post('/login', login);
authRoutes.post('/logout', authorize, logout);
authRoutes.post('/refresh', refresh);
