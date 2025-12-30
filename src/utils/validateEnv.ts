import 'dotenv/config';

export const validateEnv = () => {
	if (!process.env['ENV']) {
		throw new Error('ENV environment variable is not set.');
	}

	if (!process.env['POSTGRES_DEV']) {
		throw new Error('POSTGRES_DEV environment variable is not set.');
	}

	if (!process.env['POSTGRES_PROD']) {
		throw new Error('POSTGRES_PROD environment variable is not set.');
	}

	if (!process.env['REDIS_DEV']) {
		throw new Error('REDIS_DEV environment variable is not set.');
	}

	if (!process.env['REDIS_PROD']) {
		throw new Error('REDIS_PROD environment variable is not set.');
	}

	if (!process.env['SENTRY_DSN']) {
		throw new Error('SENTRY_DSN environment variable is not set.');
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
};
