import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/{unit,integration}/**/*.test.mjs'],
    coverage: {
      provider: 'v8',
      include: [
        'app.js',
        '{config,controllers,middlewares,models,routes,services,utils}/**/*.js'
      ],
      reporter: ['text', 'html']
    }
  }
});