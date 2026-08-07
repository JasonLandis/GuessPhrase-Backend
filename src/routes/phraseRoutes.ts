import { Router } from 'express';
import {
	getGlobalPhrase,
	getUserPhrase,
	submitAttempt,
	submitUnauthenticatedAttempt,
	getPhraseAttempts,
	createUserPhrase,
	updateUserPhrase,
	deleteUserPhrase,
	getGlobalDateData,
	getUserDateData,
	validateWords
} from '../controllers/phraseController.js';
import { authorize } from '../middleware/authorize.js';

export const phraseRoutes = Router();

phraseRoutes.get('/global/:date', getGlobalPhrase);
phraseRoutes.get('/user/:date/:username', authorize, getUserPhrase);
phraseRoutes.post('/attempt', authorize, submitAttempt);
phraseRoutes.post('/unauthenticated-attempt', submitUnauthenticatedAttempt);
phraseRoutes.get('/attempts/:phrase_id', authorize, getPhraseAttempts);
phraseRoutes.post('/create', authorize, createUserPhrase);
phraseRoutes.put('/update', authorize, updateUserPhrase);
phraseRoutes.delete('/delete/:phrase_id', authorize, deleteUserPhrase);
phraseRoutes.get('/date-data', authorize, getGlobalDateData);
phraseRoutes.get('/date-data/:username', authorize, getUserDateData);
phraseRoutes.post('/validate-words', validateWords);
