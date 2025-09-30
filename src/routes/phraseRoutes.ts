import { Router } from 'express';
import { getTodaysPhrase } from '../controllers/phraseController.js';

export const phraseRoutes = Router();

phraseRoutes.get('/', getTodaysPhrase);
