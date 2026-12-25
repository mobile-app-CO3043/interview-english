jest.mock('@sentry/react-native', () => ({
  init: jest.fn(),
  wrap: (Component) => Component,
  setUser: jest.fn(),
  setTag: jest.fn(),
  addBreadcrumb: jest.fn(),
  captureException: jest.fn(),
  metrics: {
    count: jest.fn(),
    distribution: jest.fn(),
    gauge: jest.fn(),
  },
}));
