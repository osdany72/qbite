import 'server-only';
import type { EmailInput } from './email';
import type { DataStore } from './store';
import type { Business } from './types';
import { billingLabel, PLAN_LABEL } from './plans';

export type ReminderAction = 'reminder_7d' | 'reminder_3d' | 'reminder_1d' | 'expired' | 'none';

export interface ReminderOutcome {
  businessId: string;
  businessName: string;
  action: ReminderAction;
  daysLeft: number;
  emailSent: boolean;
  downgraded: boolean;
}

export interface ReminderDeps {
  store: DataStore;
  sendEmail: (input: EmailInput) => Promise<boolean>;
  resolveEmail: (ownerId: string) => Promise<string | null>;
  appUrl: string;
  now?: Date;
  log?: (msg: string, data?: unknown) => void;
}

const DAY_MS = 24 * 60 * 60 * 1000;

function utcDayNumber(d: Date) {
  return Math.floor(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) / DAY_MS);
}

export function formatExpiry(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('es-ES', { dateStyle: 'long', timeZone: 'UTC' }).format(d);
}

function reminderEmail(business: Business, daysLeft: number, appUrl: string): EmailInput {
  const plan = PLAN_LABEL[business.plan];
  const billing = billingLabel(business.plan_billing);
  const until = business.plan_expires_at ? formatExpiry(business.plan_expires_at) : '';
  const when = daysLeft <= 1 ? 'mañana' : `en ${daysLeft} días`;
  const url = `${appUrl}/dashboard/plan`;
  const subject =
    daysLeft <= 1
      ? `Tu plan ${plan} de Qbite vence mañana`
      : `Tu plan ${plan} de Qbite vence en ${daysLeft} días`;
  const text = [
    `Hola, ${business.name}:`,
    '',
    `Tu plan ${plan} (${billing}) vence ${when}: ${until}.`,
    'Para que tu menú siga sin marca de agua y con todas las funciones, renueva cuando quieras desde tu panel.',
    'No hacemos cargos automáticos: la renovación la haces tú con un clic.',
    '',
    `Renovar: ${url}`,
    '',
    'Equipo Qbite',
  ].join('\n');
  const html = `
  <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;color:#1E1410;line-height:1.55">
    <h2 style="font-size:20px;margin:0 0 12px">Tu plan ${plan} vence ${when}</h2>
    <p>Hola, <strong>${escapeHtml(business.name)}</strong>:</p>
    <p>Tu plan <strong>${plan} (${billing})</strong> vence el <strong>${until}</strong>.</p>
    <p>Para que tu menú siga sin marca de agua y con todas las funciones, renueva desde tu panel. No hacemos cargos automáticos: la renovación la haces tú.</p>
    <p style="margin:24px 0">
      <a href="${url}" style="background:#F2542D;color:#fff;text-decoration:none;padding:12px 20px;border-radius:999px;font-weight:700;display:inline-block">Renovar mi plan</a>
    </p>
    <p style="color:#7E6C62;font-size:13px">Equipo Qbite</p>
  </div>`;
  return { to: '', subject, text, html };
}

function expiryEmail(business: Business, appUrl: string): EmailInput {
  const plan = PLAN_LABEL[business.plan];
  const url = `${appUrl}/dashboard/plan`;
  const subject = `Tu plan ${plan} de Qbite venció`;
  const text = [
    `Hola, ${business.name}:`,
    '',
    `Tu plan ${plan} venció. Tu cuenta pasó al plan Free: tu menú sigue publicado, pero se aplican los límites del plan Free (1 menú, 10 productos, marca de agua).`,
    'Tus productos, secciones y pedidos no se borran. Al renovar recuperas todo al instante.',
    '',
    `Renovar: ${url}`,
    '',
    'Equipo Qbite',
  ].join('\n');
  const html = `
  <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;color:#1E1410;line-height:1.55">
    <h2 style="font-size:20px;margin:0 0 12px">Tu plan ${plan} venció</h2>
    <p>Hola, <strong>${escapeHtml(business.name)}</strong>:</p>
    <p>Tu plan <strong>${plan}</strong> venció y tu cuenta pasó al plan Free. Tu menú sigue publicado, con los límites del plan Free (1 menú, 10 productos, marca de agua).</p>
    <p>Tus productos, secciones y pedidos no se borran: al renovar recuperas todo al instante.</p>
    <p style="margin:24px 0">
      <a href="${url}" style="background:#F2542D;color:#fff;text-decoration:none;padding:12px 20px;border-radius:999px;font-weight:700;display:inline-block">Renovar ahora</a>
    </p>
    <p style="color:#7E6C62;font-size:13px">Equipo Qbite</p>
  </div>`;
  return { to: '', subject, text, html };
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);
}

/**
 * Revisa todos los negocios con plan de pago (no lifetime) y:
 *  - envía recordatorio a 7, 3 y 1 día(s) del vencimiento (una vez cada uno),
 *  - el día del vencimiento envía aviso de vencimiento y degrada el negocio a Free.
 * Pensado para ejecutarse a diario vía Vercel Cron (/api/cron/plan-reminders).
 */
export async function runPlanReminders(deps: ReminderDeps): Promise<{ scanned: number; outcomes: ReminderOutcome[] }> {
  const now = deps.now ?? new Date();
  const log = deps.log ?? ((msg: string, data?: unknown) => console.info(msg, data ?? ''));
  const businesses = await deps.store.listRemindableBusinesses();
  const outcomes: ReminderOutcome[] = [];

  for (const b of businesses) {
    if (!b.plan_expires_at || b.plan === 'free' || b.lifetime) continue;
    const expiryDate = new Date(b.plan_expires_at);
    if (Number.isNaN(expiryDate.getTime())) continue;
    // Días naturales (en UTC) hasta la fecha de vencimiento: el cron diario avisa
    // exactamente los días D-7, D-3 y D-1 y degrada el día D, sea cual sea la hora del pago.
    const daysLeft = utcDayNumber(expiryDate) - utcDayNumber(now);

    let action: ReminderAction = 'none';
    let flagField: 'reminder_7d_sent' | 'reminder_3d_sent' | 'reminder_1d_sent' | null = null;

    if (daysLeft <= 0) action = 'expired';
    else if (daysLeft <= 1 && !b.reminder_1d_sent) {
      action = 'reminder_1d';
      flagField = 'reminder_1d_sent';
    } else if (daysLeft <= 3 && !b.reminder_3d_sent) {
      action = 'reminder_3d';
      flagField = 'reminder_3d_sent';
    } else if (daysLeft <= 7 && !b.reminder_7d_sent) {
      action = 'reminder_7d';
      flagField = 'reminder_7d_sent';
    }

    if (action === 'none') {
      outcomes.push({ businessId: b.id, businessName: b.name, action, daysLeft, emailSent: false, downgraded: false });
      continue;
    }

    const email = await deps.resolveEmail(b.owner_id).catch(() => null);
    let emailSent = false;
    if (email) {
      const payload = action === 'expired' ? expiryEmail(b, deps.appUrl) : reminderEmail(b, daysLeft, deps.appUrl);
      payload.to = email;
      emailSent = await deps.sendEmail(payload).catch((err) => {
        log('[reminders] error enviando email', { businessId: b.id, error: String(err) });
        return false;
      });
    } else {
      log('[reminders] negocio sin email de dueño; no se envía aviso', { businessId: b.id });
    }

    if (action === 'expired') {
      // El vencimiento se aplica siempre, aunque el correo falle.
      await deps.store.updateBusiness(b.id, {
        plan: 'free',
        plan_billing: 'monthly',
        lifetime: false,
        plan_expires_at: null,
        reminder_7d_sent: false,
        reminder_3d_sent: false,
        reminder_1d_sent: false,
      });
      outcomes.push({ businessId: b.id, businessName: b.name, action, daysLeft, emailSent, downgraded: true });
    } else if (emailSent && flagField) {
      await deps.store.updateBusiness(b.id, { [flagField]: true });
      outcomes.push({ businessId: b.id, businessName: b.name, action, daysLeft, emailSent, downgraded: false });
    } else {
      outcomes.push({ businessId: b.id, businessName: b.name, action, daysLeft, emailSent, downgraded: false });
    }
  }

  return { scanned: businesses.length, outcomes };
}
