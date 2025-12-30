import { Redis } from 'ioredis';
import 'dotenv/config';

const redisConnection = process.env['ENV']! === 'production' ? process.env['REDIS_PROD']! : process.env['REDIS_DEV']!;

export const redis = new Redis(redisConnection, {
	enableOfflineQueue: false
});
