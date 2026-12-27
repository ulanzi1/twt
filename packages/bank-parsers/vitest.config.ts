import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    passWithNoTests: true,
    // Opening a locked Office file alone takes seconds on a CI runner (6.6 s seen). ⛔ A speed budget: those are the `toBeLessThan` assertions.
    testTimeout: 30_000,
  },
});
