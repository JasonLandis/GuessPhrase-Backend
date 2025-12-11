import 'dotenv/config';

export const validateEnv = () => {
	if (!process.env['DB_CONNECTION']) {
		throw new Error('DB_CONNECTION environment variable is not set.');
	}

	if (!process.env['JWT_ACCESS_SECRET']) {
		throw new Error('JWT_ACCESS_SECRET environment variable is not set.');
	}

	if (!process.env['JWT_REFRESH_SECRET']) {
		throw new Error('JWT_REFRESH_SECRET environment variable is not set.');
	}

	if (!process.env['JWT_EMAIL_VERIFICATION_SECRET']) {
		throw new Error('JWT_EMAIL_VERIFICATION_SECRET environment variable is not set.');
	}

	if (!process.env['JWT_PASSWORD_RESET_SECRET']) {
		throw new Error('JWT_PASSWORD_RESET_SECRET environment variable is not set.');
	}

	if (!process.env['EMAIL_USER']) {
		throw new Error('EMAIL_USER environment variable is not set.');
	}

	if (!process.env['EMAIL_PASSWORD']) {
		throw new Error('EMAIL_PASSWORD environment variable is not set.');
	}

	if (!process.env['REDIS_PASSWORD']) {
		throw new Error('REDIS_PASSWORD environment variable is not set.');
	}
};
