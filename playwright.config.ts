import { defineConfig, devices } from '@playwright/test';

const PORT = Number(process.env.QBITE_E2E_PORT || 4173);
const baseURL = `http://127.0.0.1:${PORT}`;

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL,
    locale: 'es-ES',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'off',
  },
  projects: [
  {
    name: 'msedge',
    use: { ...devices['Desktop Chrome'], channel: 'msedge' },
  },
],
  webServer: {
    command: 'npm run start',
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: {
      QBITE_DATA_FILE: '.data/e2e.json',
      NEXT_PUBLIC_APP_URL: baseURL,
      // Los tests e2e siempre corren en modo local/demo: se anulan las variables
      // de .env.local para que el resultado no dependa de la configuración local.
      NEXT_PUBLIC_SUPABASE_URL: '',
      NEXT_PUBLIC_SUPABASE_ANON_KEY: '',
      SUPABASE_SERVICE_ROLE_KEY: '',
      ALLPAYS_PAYMENT_ID_NORMAL_MONTHLY: '',
      ALLPAYS_PAYMENT_SECRET_NORMAL_MONTHLY: '',
      ALLPAYS_PAYMENT_ID_NORMAL_ANNUAL: '',
      ALLPAYS_PAYMENT_SECRET_NORMAL_ANNUAL: '',
      ALLPAYS_PAYMENT_ID_NORMAL_LIFETIME: '',
      ALLPAYS_PAYMENT_SECRET_NORMAL_LIFETIME: '',
      ALLPAYS_PAYMENT_ID_PREMIUM_MONTHLY: '',
      ALLPAYS_PAYMENT_SECRET_PREMIUM_MONTHLY: '',
      ALLPAYS_PAYMENT_ID_PREMIUM_ANNUAL: '',
      ALLPAYS_PAYMENT_SECRET_PREMIUM_ANNUAL: '',
      ALLPAYS_PAYMENT_ID_PREMIUM_LIFETIME: '',
      ALLPAYS_PAYMENT_SECRET_PREMIUM_LIFETIME: '',
      ALLPAYS_WEBHOOK_BASE_URL: '',
      CRON_SECRET: '',
      RESEND_API_KEY: '',
      EMAIL_FROM: '',
      ADMIN_EMAIL: '',
    },
  },
});
