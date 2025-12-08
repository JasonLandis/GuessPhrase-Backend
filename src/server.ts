import './sentry.js';
import * as Sentry from '@sentry/node';
import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import 'dotenv/config';
import { clientHost, port } from './config.js';
import { validateEnv } from './utils/validateEnv.js';
import { notFoundHandler } from './middleware/notFoundHandler.js';
import { errorHandler } from './middleware/errorHandler.js';
import { authRoutes } from './routes/authRoutes.js';
import { phraseRoutes } from './routes/phraseRoutes.js';
import { userRoutes } from './routes/userRoutes.js';

validateEnv();

const app = express();

app.use(cors({ origin: [clientHost], credentials: true }));

app.use(express.json());
app.use(cookieParser());

app.use('/auth', authRoutes);
app.use('/api/phrase', phraseRoutes);
app.use('/api/user', userRoutes);

Sentry.setupExpressErrorHandler(app);
app.use(notFoundHandler);
app.use(errorHandler);

app.listen(port, () => {
	console.log(`Server is running on port ${port}`);
});
