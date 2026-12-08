import { resolve } from 'path'
import { defineConfig, externalizeDepsPlugin } from 'electron-vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  main: {
    logLevel: 'warn',
    plugins: [externalizeDepsPlugin({
      exclude: ['@mc-modpack-manager/shared']
    })],
    build: {
      lib: {
        entry: resolve('electron/main.ts'),
      },
    },
  },
  preload: {
    logLevel: 'warn',
    plugins: [externalizeDepsPlugin({
      exclude: ['@mc-modpack-manager/shared']
    })],
    build: {
      lib: {
        entry: resolve('electron/preload.ts'),
      },
    },
  },
  renderer: {
    logLevel: 'warn',
    root: '.',
    resolve: {
      alias: {
        '@shared': resolve('../shared/src'),
      },
    },
    plugins: [react()],
    build: {
      rollupOptions: {
        input: resolve('index.html'),
      },
    },
  },
})
