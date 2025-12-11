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
import { makeThrottle } from '../middleware/throttle.js';

export const authRoutes = Router();

authRoutes.post('/register', makeThrottle({ points: 5, duration: 60, blockDuration: 0, keyPrefix: 'reg' }), register);
authRoutes.post('/login', makeThrottle({ points: 5, duration: 60, blockDuration: 300, keyPrefix: 'log' }), login);
authRoutes.post('/logout', authorize, logout);
authRoutes.post('/refresh', refresh);
authRoutes.post(
	'/send-email-verification',
	makeThrottle({ points: 3, duration: 60, blockDuration: 0, keyPrefix: 'sev' }),
	authorize,
	sendEmailVerification
);
authRoutes.post('/verify-email', makeThrottle({ points: 5, duration: 60, blockDuration: 300, keyPrefix: 'vem' }), verifyEmail);
authRoutes.post('/send-reset-password', makeThrottle({ points: 3, duration: 60, blockDuration: 0, keyPrefix: 'srp' }), sendResetPassword);
authRoutes.post('/reset-password', makeThrottle({ points: 5, duration: 60, blockDuration: 300, keyPrefix: 'rpa' }), resetPassword);
authRoutes.delete('/delete-account', authorize, deleteAccount);
