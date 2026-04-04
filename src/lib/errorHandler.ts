import { Sentry } from './sentry';

type ErrorContext = Record<string, unknown>;

/**
 * Capture an error to Sentry and return a user-friendly message.
 * Safe to call in catch blocks — never throws.
 */
export function captureError(err: unknown, context?: ErrorContext): string {
  try {
    if (err instanceof Error) {
      Sentry.captureException(err, context ? { extra: context } : undefined);
    } else {
      Sentry.captureMessage(String(err), 'error');
    }
  } catch {
    // Sentry itself failed — swallow silently, don't mask the original error
  }
  return err instanceof Error ? err.message : 'Something went wrong. Please try again.';
}
