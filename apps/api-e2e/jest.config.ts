export default {
  displayName: 'api-e2e',
  preset: '../../jest.preset.js',
  globalSetup: '<rootDir>/src/support/global-setup.ts',
  globalTeardown: '<rootDir>/src/support/global-teardown.ts',
  setupFiles: ['<rootDir>/src/support/test-setup.ts'],
  testEnvironment: 'node',
  maxWorkers: 1,
  transform: {
    '^.+\\.ts$': [
      'ts-jest',
      {
        tsconfig: '<rootDir>/tsconfig.spec.json',
      },
    ],
    '^.+\\.(js|mjs)$': '<rootDir>/../../tools/jest/mjs-cjs-transformer.cjs',
  },
  transformIgnorePatterns: [
    '/node_modules/(?!(.*\\.mjs$|better-auth|@better-auth|@better-fetch|better-call|jose|nanostores|@noble|defu|kysely))',
  ],
  moduleFileExtensions: ['ts', 'js', 'mjs', 'html'],
  coverageDirectory: '../../coverage/api-e2e',
};
