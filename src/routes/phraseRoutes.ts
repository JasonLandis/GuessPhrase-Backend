import { Router } from 'express';
import { getGlobalPhrase } from '../controllers/phraseController.js';

export const phraseRoutes = Router();

phraseRoutes.get('/global/:date', getGlobalPhrase);
