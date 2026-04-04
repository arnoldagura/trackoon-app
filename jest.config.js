module.exports = {
  testMatch: ['**/__tests__/**/*.test.ts', '**/__tests__/**/*.test.tsx'],
  testEnvironment: 'node',
  collectCoverageFrom: [
    'src/lib/errorHandler.ts',
    'src/lib/seedCategories.ts',
    'src/lib/sync.ts',
    'src/lib/sentry.ts',
    'src/store/authStore.ts',
  ],
  coverageThreshold: {
    global: { lines: 80 },
  },
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx'],
  transform: {
    '^.+\\.(js|jsx|ts|tsx)$': [
      'babel-jest',
      {
        configFile: false,
        presets: [
          ['@babel/preset-env', { targets: { node: 'current' } }],
          ['@babel/preset-typescript', { allowDeclareFields: true }],
          ['@babel/preset-react'],
        ],
        plugins: [
          ['@babel/plugin-proposal-decorators', { legacy: true }],
          ['@babel/plugin-transform-class-properties', { loose: true }],
        ],
      },
    ],
  },
  moduleNameMapper: {
    // Mock React Native modules not needed for unit tests
    '^react-native$': require.resolve('./jest-mocks/react-native.js'),
    '^react-native/(.*)': require.resolve('./jest-mocks/react-native.js'),
    '^@react-native/(.*)': require.resolve('./jest-mocks/empty.js'),
    '^expo(.*)': require.resolve('./jest-mocks/empty.js'),
    '^@expo(.*)': require.resolve('./jest-mocks/empty.js'),
    '^react-native-gesture-handler(.*)': require.resolve('./jest-mocks/empty.js'),
    '^react-native-safe-area-context(.*)': require.resolve('./jest-mocks/empty.js'),
    '^@react-navigation(.*)': require.resolve('./jest-mocks/empty.js'),
    '^@sentry/react-native': require.resolve('./src/__mocks__/lib/sentry.ts'),
  },
};
