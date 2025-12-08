import * as Sentry from '@sentry/node';

Sentry.init({
	dsn: 'https://38cdb7e7eac4f9d0003ce6a93605ce8b@o4510500660510720.ingest.us.sentry.io/4510500760125440',
	// Setting this option to true will send default PII data to Sentry.
	// For example, automatic IP address collection on events
	sendDefaultPii: true
});
