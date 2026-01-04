import 'dotenv/config';

export const validateEnv = () => {
	if (!process.env['ENV']) {
		throw new Error('ENV environment variable is not set.');
	}

	if (!process.env['POSTGRES']) {
		throw new Error('POSTGRES environment variable is not set.');
	}

	if (!process.env['REDIS']) {
		throw new Error('REDIS environment variable is not set.');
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

	if (!process.env['PORT']) {
		throw new Error('PORT environment variable is not set.');
	}
};
