/**
 * Captura capturas reales de la app para la landing:
 *   - public/screenshots/menu-demo-mobile.png  (360x640 @2x = 720x1280) desde /m/demo
 *   - public/screenshots/dashboard-desktop.png (1440x900) desde /dashboard (sesión demo)
 *
 * Requisitos: `npm run build` hecho y Microsoft Edge instalado.
 * Uso: node scripts/capture-screenshots.mjs
 */
import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const ROOT = path.resolve(import.meta.dirname, '..');
const PORT = 4174;
const BASE = `http://127.0.0.1:${PORT}`;
const DATA_FILE = '.data/screenshots.json';
const dataPath = path.join(ROOT, DATA_FILE);

// Base de datos local limpia (se siembra el negocio demo automáticamente).
fs.rmSync(dataPath, { force: true });

const server = spawn('npm run start -- -p ' + PORT, {
  shell: true,
  cwd: ROOT,
  env: {
    ...process.env,
    QBITE_DATA_FILE: DATA_FILE,
    NEXT_PUBLIC_APP_URL: BASE,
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
    CRON_SECRET: '',
    RESEND_API_KEY: '',
  },
  stdio: 'ignore',
});

const stop = () => {
  try {
    execSync(`taskkill /pid ${server.pid} /T /F`, { stdio: 'ignore' });
  } catch {}
};
process.on('exit', stop);

let ready = false;
for (let i = 0; i < 60; i++) {
  try {
    const r = await fetch(BASE);
    if (r.ok) {
      ready = true;
      break;
    }
  } catch {}
  await new Promise((r) => setTimeout(r, 500));
}
if (!ready) {
  console.error('El servidor no respondió a tiempo.');
  process.exit(1);
}

const outDir = path.join(ROOT, 'public', 'screenshots');
fs.mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({ channel: 'msedge', headless: true });

async function settle(page) {
  await page.evaluate(async () => {
    if (document.fonts?.ready) await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]);
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(900);
}

try {
  // 1) Menú público demo en móvil (360x640 @2x -> 720x1280)
  const mobile = await browser.newContext({
    viewport: { width: 360, height: 640 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    locale: 'es-ES',
  });
  const mPage = await mobile.newPage();
  await mPage.goto(`${BASE}/m/demo`, { waitUntil: 'domcontentloaded' });
  await mPage.waitForSelector('[data-testid="menu-title"]');
  await settle(mPage);
  await mPage.screenshot({ path: path.join(outDir, 'menu-demo-mobile.png'), type: 'png' });
  await mobile.close();
  console.log('OK public/screenshots/menu-demo-mobile.png');

  // 2) Panel del negocio en escritorio (1440x900)
  const desktop = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
    locale: 'es-ES',
    colorScheme: 'light',
  });
  const dPage = await desktop.newPage();
  const login = await desktop.request.post(`${BASE}/api/demo-login`);
  if (!login.ok()) throw new Error('No se pudo iniciar sesión demo: ' + login.status());
  await dPage.goto(`${BASE}/dashboard`, { waitUntil: 'domcontentloaded' });
  await dPage.waitForSelector('h1');
  await settle(dPage);
  await dPage.screenshot({ path: path.join(outDir, 'dashboard-desktop.png'), type: 'png' });
  await desktop.close();
  console.log('OK public/screenshots/dashboard-desktop.png');
} finally {
  await browser.close();
  stop();
  fs.rmSync(dataPath, { force: true });
}
process.exit(0);
