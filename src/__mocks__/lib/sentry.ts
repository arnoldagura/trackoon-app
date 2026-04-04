export const Sentry = {
  captureException: jest.fn(),
  captureMessage: jest.fn(),
  init: jest.fn(),
  addBreadcrumb: jest.fn(),
};

export const initSentry = jest.fn();
