import * as Sentry from '@sentry/react';

Sentry.init({
    dsn: import.meta.env.VITE_SENTRY_DSN,
    environment: import.meta.env.MODE,
    enabled: import.meta.env.PROD,
    tracesSampleRate: 0.1,
    replaysSessionSampleRate: 0,
    replaysOnErrorSampleRate: 0,
    ignoreErrors: [
        /has no method 'updateFrom'/i,
        /serviceWorker\.register/i
    ]
});

// The error boundary imports this module lazily, so it captures only after init.
export const captureException = (error, context) => Sentry.captureException(error, context);
