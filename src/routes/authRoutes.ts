import { Router } from 'express';
import {
	register,
	login,
	logout,
	refresh,
	sendEmailVerification,
	verifyEmail,
	sendResetPassword,
	resetPassword,
	deleteAccount
} from '../controllers/authController.js';
import { authorize } from '../middleware/authorize.js';

export const authRoutes = Router();

authRoutes.post('/register', register);
authRoutes.post('/login', login);
authRoutes.post('/logout', authorize, logout);
authRoutes.post('/refresh', refresh);
authRoutes.post('/send-email-verification', authorize, sendEmailVerification);
authRoutes.post('/verify-email', verifyEmail);
authRoutes.post('/send-reset-password', sendResetPassword);
authRoutes.post('/reset-password', resetPassword);
authRoutes.delete('/delete-account', authorize, deleteAccount);
