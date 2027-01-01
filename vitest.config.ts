import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    css: false,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'json-summary'],
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        'src/main.tsx',
        'src/types.ts',
        'src/data/sampleDecks.ts',
        'src/test/**',
        'src/__tests__/**',
        'src/**/*.d.ts',
      ],
      thresholds: {
        lines: 95,
        statements: 95,
      },
    },
  },
});
