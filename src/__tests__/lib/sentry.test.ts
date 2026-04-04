/**
 * Tests for sentry.ts initialization guard.
 * Verifies that initSentry() is a no-op when DSN is absent,
 * and that the Sentry export is usable.
 */

jest.mock('@sentry/react-native', () => ({
  init: jest.fn(),
  captureException: jest.fn(),
  captureMessage: jest.fn(),
  addBreadcrumb: jest.fn(),
}));

// eslint-disable-next-line @typescript-eslint/no-var-requires
const SentryRN = require('@sentry/react-native');
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { initSentry, Sentry } = require('../../lib/sentry');

beforeEach(() => {
  jest.clearAllMocks();
});

describe('sentry module', () => {
  it('exports Sentry object', () => {
    expect(Sentry).toBeDefined();
    expect(typeof Sentry.captureException).toBe('function');
    expect(typeof Sentry.captureMessage).toBe('function');
  });

  it('initSentry() does not throw when DSN is undefined', () => {
    const orig = process.env.EXPO_PUBLIC_SENTRY_DSN;
    delete process.env.EXPO_PUBLIC_SENTRY_DSN;
    expect(() => initSentry()).not.toThrow();
    process.env.EXPO_PUBLIC_SENTRY_DSN = orig;
  });

  it('initSentry() skips Sentry.init when no DSN is configured', () => {
    const orig = process.env.EXPO_PUBLIC_SENTRY_DSN;
    delete process.env.EXPO_PUBLIC_SENTRY_DSN;
    initSentry();
    expect(SentryRN.init).not.toHaveBeenCalled();
    process.env.EXPO_PUBLIC_SENTRY_DSN = orig;
  });
});
