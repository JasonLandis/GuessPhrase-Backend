import { Router } from 'express';
import { getGlobalPhrase, getPhraseAttempts, submitAttempt } from '../controllers/phraseController.js';
import { authorize } from '../middleware/authorize.js';

export const phraseRoutes = Router();

phraseRoutes.get('/global/:date', getGlobalPhrase);
phraseRoutes.get('/attempts/:phrase_id', authorize, getPhraseAttempts);
phraseRoutes.post('/attempt', authorize, submitAttempt);
