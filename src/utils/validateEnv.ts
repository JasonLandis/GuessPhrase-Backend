import 'dotenv/config';

export const validateEnv = () => {
	if (!process.env['DB_CONNECTION']) {
		throw new Error('DB_CONNECTION environment variable is not set.');
	}

	if (!process.env['PORT']) {
		throw new Error('PORT environment variable is not set.');
	}

	if (!process.env['JWT_ACCESS_SECRET']) {
		throw new Error('JWT_ACCESS_SECRET environment variable is not set.');
	}

	if (!process.env['JWT_REFRESH_SECRET']) {
		throw new Error('JWT_REFRESH_SECRET environment variable is not set.');
	}
};
