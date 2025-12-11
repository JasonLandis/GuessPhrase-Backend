import { Redis } from 'ioredis';
import 'dotenv/config';

export const redis = new Redis(`redis://default:${process.env['REDIS_PASSWORD']!}@trolley.proxy.rlwy.net:48158`, {
	enableOfflineQueue: false
});
