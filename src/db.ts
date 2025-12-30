import pgPromise from 'pg-promise';
import 'dotenv/config';

const pgp = pgPromise();

const dbConnection = process.env['ENV']! === 'production' ? process.env['POSTGRES_PROD']! : process.env['POSTGRES_DEV']!;

export const db = pgp(dbConnection);
