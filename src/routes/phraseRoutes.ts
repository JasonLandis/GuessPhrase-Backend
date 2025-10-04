import { Router } from 'express';
import { getGlobalPhrase, submitAttempt } from '../controllers/phraseController.js';
import { authorize } from '../middleware/authorize.js';

export const phraseRoutes = Router();

phraseRoutes.get('/global/:date', getGlobalPhrase);
phraseRoutes.post('/attempt', authorize, submitAttempt);
