import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// Cada archivo de test corre en su propio worker: base local aislada en el directorio temporal.
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qbite-unit-'));
process.env.QBITE_DATA_FILE = path.join(dir, 'qbite-unit.json');

// Forzar modo local/demo (sin Supabase) en tests unitarios.
process.env.NEXT_PUBLIC_SUPABASE_URL = '';
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = '';
process.env.SUPABASE_SERVICE_ROLE_KEY = '';
process.env.NEXT_PUBLIC_APP_URL = 'https://qbite.test';
process.env.CRON_SECRET = '';
delete process.env.RESEND_API_KEY;
process.env.EMAIL_FROM = 'Qbite <avisos@qbite.test>';
process.env.ADMIN_EMAIL = '';
process.env.ALLPAYS_SIGNATURE_PAYLOAD = 'auto';
process.env.ALLPAYS_VERIFY_AMOUNT = 'false';
process.env.ALLPAYS_SIGNATURE_HEADER = 'X-AllPays-Signature';
for (const prefix of [
  'NORMAL_MONTHLY',
  'NORMAL_ANNUAL',
  'NORMAL_LIFETIME',
  'PREMIUM_MONTHLY',
  'PREMIUM_ANNUAL',
  'PREMIUM_LIFETIME',
]) {
  delete process.env[`ALLPAYS_PAYMENT_ID_${prefix}`];
  delete process.env[`ALLPAYS_PAYMENT_SECRET_${prefix}`];
}
