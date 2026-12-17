import { existsSync } from 'node:fs';
import { defineConfig } from 'vitest/config';

if (existsSync('.env')) process.loadEnvFile('.env');

export default defineConfig({
  test: {
    include: ['e2e/**/*.e2e.ts'],
    testTimeout: 60_000,
    fileParallelism: false,
    // rtc-node logs at debug level otherwise.
    env: { NODE_ENV: 'production' },
    // Always print the transcript timeline, also when the test passes.
    reporters: ['default'],
    silent: false,
  },
});
