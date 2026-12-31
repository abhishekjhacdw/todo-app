import { defineConfig, devices } from '@playwright/test'
import path from 'node:path'

const frontendURL = 'http://127.0.0.1:5173'
const backendURL = 'http://127.0.0.1:8000'
const databasePath = path.resolve(__dirname, '.tmp/tasks.sqlite3')

export default defineConfig({
  testDir: './tests',
  workers: 1,
  fullyParallel: false,
  retries: 0,
  globalSetup: './support/global-setup.ts',
  use: {
    baseURL: frontendURL,
    headless: true,
    trace: 'on',
    screenshot: 'on',
    video: 'on',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: [
    {
      command: "bash -lc 'mkdir -p .tmp && cd ../backend && if [ ! -d .venv ]; then python -m venv .venv; fi && . .venv/bin/activate && python -m pip install -r requirements.txt && python -m uvicorn api.main:app --host 127.0.0.1 --port 8000'",
      cwd: '.',
      env: {
        ...process.env,
        DATABASE_URL: `sqlite:///${databasePath}`,
      },
      url: `${backendURL}/api/ready`,
      reuseExistingServer: false,
      timeout: 180000,
    },
    {
      command: "bash -lc 'cd ../frontend && if [ ! -d node_modules ]; then npm install; fi && VITE_API_URL=http://127.0.0.1:8000 npm run dev -- --host 127.0.0.1 --port 5173'",
      cwd: '.',
      url: frontendURL,
      reuseExistingServer: false,
      timeout: 180000,
    },
  ],
})
