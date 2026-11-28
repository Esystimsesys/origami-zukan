import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  use: {
    baseURL: 'http://127.0.0.1:4280/origami-zukan/',
    viewport: { width: 390, height: 844 },
    serviceWorkers: 'block',
    trace: 'off',
  },
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
  webServer: {
    // GitHub Pages と同じサブパス配信で確かめる
    command: 'npm run build:pages && npm run preview:pages -- --host 127.0.0.1 --port 4280 --strictPort',
    url: 'http://127.0.0.1:4280/origami-zukan/',
  },
})
