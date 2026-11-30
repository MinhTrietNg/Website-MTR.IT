import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vitest/config';

// Test chạy thuần trong Node: mô phỏng chỉ sinh dữ liệu, không cần DOM.
export default defineConfig({
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
