module.exports = {
  moduleFileExtensions: ['js', 'ts'],
  transform: {
    // Nock's HTTP interceptor uses import.meta.url to locate its WebAssembly module.
    '^.+\\.m?js$': '@swc/jest',
    '^.+\\.(jsx|ts|tsx)$': [
      'ts-jest',
      {
        tsconfig: '<rootDir>/tsconfig.json'
      }
    ]
  },
  // Transform Chalk, the proxy agent, Nock and their ESM dependencies for CommonJS tests.
  transformIgnorePatterns: [
    'node_modules[/\\\\](?!(chalk|https-proxy-agent|agent-base|proxy-agent-negotiate|nock|@mswjs|@open-draft|rettime)[/\\\\])'
  ],
  testMatch: ['**/test/**/*.test.(ts|js)'],
  testEnvironment: 'node',
  setupFilesAfterEnv: ['jest-extended/all'],
  coveragePathIgnorePatterns: ['test'],
  preset: 'ts-jest'
};
