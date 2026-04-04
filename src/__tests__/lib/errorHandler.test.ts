import { captureError } from '../../lib/errorHandler';

const mockCaptureException = jest.fn();
const mockCaptureMessage = jest.fn();

jest.mock('../../lib/sentry', () => ({
  Sentry: {
    captureException: (...args: unknown[]) => mockCaptureException(...args),
    captureMessage: (...args: unknown[]) => mockCaptureMessage(...args),
  },
}));

beforeEach(() => {
  jest.clearAllMocks();
});

describe('captureError', () => {
  it('calls Sentry.captureException for Error instances', () => {
    const err = new Error('test error');
    captureError(err);
    expect(mockCaptureException).toHaveBeenCalledWith(err, undefined);
  });

  it('passes context as extra to captureException', () => {
    const err = new Error('context error');
    const ctx = { screen: 'TestScreen', userId: 'u1' };
    captureError(err, ctx);
    expect(mockCaptureException).toHaveBeenCalledWith(err, { extra: ctx });
  });

  it('calls Sentry.captureMessage for non-Error values', () => {
    captureError('plain string error');
    expect(mockCaptureMessage).toHaveBeenCalledWith('plain string error', 'error');
    expect(mockCaptureException).not.toHaveBeenCalled();
  });

  it('returns the error message for Error instances', () => {
    const err = new Error('something broke');
    const result = captureError(err);
    expect(result).toBe('something broke');
  });

  it('returns fallback message for non-Error values', () => {
    const result = captureError('boom');
    expect(result).toBe('Something went wrong. Please try again.');
  });

  it('returns fallback for null', () => {
    const result = captureError(null);
    expect(result).toBe('Something went wrong. Please try again.');
  });

  it('does not throw if Sentry.captureException throws internally', () => {
    mockCaptureException.mockImplementationOnce(() => {
      throw new Error('Sentry is down');
    });
    const err = new Error('original');
    expect(() => captureError(err)).not.toThrow();
    expect(captureError(err)).toBe('original');
  });
});
