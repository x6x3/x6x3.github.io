import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

const targets = ['safari16', 'ios16', 'chrome107', 'firefox104'];

export default defineConfig({
  base: '/',
  plugins: [react()],
  build: { target: targets, cssTarget: targets, sourcemap: false, chunkSizeWarningLimit: 600 },
  test: { include: ['tests/**/*.test.{ts,tsx}'] },
});
