import 'dotenv/config';

export const clientHost = process.env['ENV']! === 'production' ? 'guessphrase-frontend-production.up.railway.app' : 'http://localhost:4200';
