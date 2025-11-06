import { Router } from 'express';
import {
	register,
	login,
	logout,
	refresh,
	sendEmailVerification,
	verifyEmail,
	sendUsername,
	sendPasswordReset,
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
authRoutes.post('/send-username', sendUsername);
authRoutes.post('/send-password-reset', sendPasswordReset);
authRoutes.post('/reset-password', resetPassword);
authRoutes.delete('/delete-account', authorize, deleteAccount);
