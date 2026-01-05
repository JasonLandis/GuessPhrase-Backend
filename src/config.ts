import 'dotenv/config';

export const clientHost = process.env['ENV']! === 'production' ? 'https://www.guessphrase.com' : 'http://localhost:4200';
