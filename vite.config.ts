import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { federation } from '@module-federation/vite'
import { resolve } from 'node:path'

export default defineConfig({
  plugins: [
    react(),
    // Host of the Module Federation remotes (src/remotes/registry.ts registers them at run time
    // from VITE_REMOTE_*). The shared packages are single copies the remotes reuse, in the same
    // version ranges as theirs: raising one here means raising it in the remotes too.
    federation({
      name: 'trem',
      remotes: {},
      shared: {
        react: { singleton: true, requiredVersion: '^19.3.0' },
        'react-dom': { singleton: true, requiredVersion: '^19.3.0' },
        'react-router': { singleton: true, requiredVersion: '^7.18.0' },
        '@mui/material': { singleton: true, requiredVersion: '^9.5.0' },
        '@emotion/react': { singleton: true },
        '@emotion/styled': { singleton: true },
      },
      dts: false,
    }),
  ],
  build: { target: 'esnext' },
  server: {
    port: 3004,
  },
  resolve: {
    alias: { '@': resolve(import.meta.dirname, 'src') },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    restoreMocks: true,
    // user-event types key by key: the long forms take 4-6 s when the files run in parallel.
    testTimeout: 15_000,
  },
})
