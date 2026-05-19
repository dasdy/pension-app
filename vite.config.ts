/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import istanbul from 'vite-plugin-istanbul'

const coverage = process.env.COVERAGE === '1'

export default defineConfig({
  plugins: [
    react(),
    ...(coverage
      ? [
          istanbul({
            include: ['src/**/*.{ts,tsx}'],
            exclude: ['node_modules', 'src/**/*.test.ts', 'e2e/**'],
            extension: ['.ts', '.tsx'],
            requireEnv: false,
            forceBuildInstrument: false,
          }),
        ]
      : []),
  ],
  build: {
    sourcemap: false,
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    coverage: {
      provider: 'istanbul',
      reporter: ['text', 'json', 'html'],
      reportsDirectory: 'coverage/unit',
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/*.test.ts', 'src/**/*.d.ts'],
    },
  },
})
