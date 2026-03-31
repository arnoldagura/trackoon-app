import * as Sentry from '@sentry/react-native';

const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN;

export function initSentry() {
  if (!dsn) return; // Skip in development if DSN not configured

  Sentry.init({
    dsn,
    environment: process.env.EXPO_PUBLIC_APP_ENV ?? 'development',
    enableNativeNagger: false,
    tracesSampleRate: 0.2,
  });
}

export { Sentry };
