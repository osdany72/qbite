import { beforeEach, describe, expect, it } from 'vitest';
import { runPlanReminders, formatExpiry, type ReminderDeps } from '@/lib/reminders';
import { localStore, resetLocalDb } from '@/lib/data/local';
import type { EmailInput } from '@/lib/email';

const NOW = new Date('2026-06-10T12:00:00.000Z');
const DAY_MS = 24 * 60 * 60 * 1000;
const plusDays = (d: number) => new Date(NOW.getTime() + d * DAY_MS);

async function createPaidBusiness(expiresAt: string) {
  const biz = await localStore.createBusiness({
    owner_id: 'owner-rem',
    name: 'Cafetería Prueba',
    slug: 'cafeteria-prueba',
    plan: 'normal',
    plan_billing: 'monthly',
    whatsapp: '5355000000',
  });
  await localStore.updateBusiness(biz.id, { plan_expires_at: expiresAt });
  return biz.id;
}

function makeDeps(over: Partial<ReminderDeps> & { sent?: EmailInput[]; sendOk?: boolean } = {}) {
  const sent = over.sent ?? [];
  const deps: ReminderDeps = {
    store: localStore,
    sendEmail: async (input) => {
      sent.push(input);
      return over.sendOk ?? true;
    },
    resolveEmail: async () => 'duena@ejemplo.com',
    appUrl: 'https://qbite.test',
    now: NOW,
    log: () => {},
    ...over,
  };
  return { deps, sent };
}

beforeEach(() => {
  resetLocalDb();
});

describe('runPlanReminders: avisos a 7, 3 y 1 día y degradación al vencer', () => {
  it('secuencia completa: 7d → 3d → 1d → vencimiento con degradación a Free', async () => {
    const expiresAt = plusDays(7).toISOString();
    const id = await createPaidBusiness(expiresAt);
    const sent: EmailInput[] = [];

    // 7 días antes
    let res = await runPlanReminders(makeDeps({ now: NOW, sent }).deps);
    let out = res.outcomes.find((o) => o.businessId === id)!;
    expect(out).toMatchObject({ action: 'reminder_7d', daysLeft: 7, emailSent: true, downgraded: false });
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ to: 'duena@ejemplo.com' });
    expect(sent[0].subject).toBe('Tu plan Normal de Qbite vence en 7 días');
    expect(sent[0].text).toContain('Renovar: https://qbite.test/dashboard/plan');
    expect(sent[0].html).toContain('https://qbite.test/dashboard/plan');
    let b = (await localStore.getBusinessById(id))!;
    expect(b.reminder_7d_sent).toBe(true);
    expect(b.reminder_3d_sent).toBe(false);
    expect(b.plan).toBe('normal');

    // Mismo día otra vez: no reenvía
    res = await runPlanReminders(makeDeps({ now: NOW, sent }).deps);
    out = res.outcomes.find((o) => o.businessId === id)!;
    expect(out).toMatchObject({ action: 'none', emailSent: false });
    expect(sent).toHaveLength(1);

    // 3 días antes
    res = await runPlanReminders(makeDeps({ now: plusDays(4), sent }).deps);
    out = res.outcomes.find((o) => o.businessId === id)!;
    expect(out).toMatchObject({ action: 'reminder_3d', daysLeft: 3, emailSent: true });
    expect(sent).toHaveLength(2);
    expect(sent[1].subject).toBe('Tu plan Normal de Qbite vence en 3 días');
    b = (await localStore.getBusinessById(id))!;
    expect(b.reminder_3d_sent).toBe(true);

    // 1 día antes
    res = await runPlanReminders(makeDeps({ now: plusDays(6), sent }).deps);
    out = res.outcomes.find((o) => o.businessId === id)!;
    expect(out).toMatchObject({ action: 'reminder_1d', daysLeft: 1, emailSent: true });
    expect(sent).toHaveLength(3);
    expect(sent[2].subject).toBe('Tu plan Normal de Qbite vence mañana');
    b = (await localStore.getBusinessById(id))!;
    expect(b.reminder_1d_sent).toBe(true);
    expect(b.plan).toBe('normal');

    // Día del vencimiento: aviso de vencimiento + downgrade a Free
    res = await runPlanReminders(makeDeps({ now: plusDays(7), sent }).deps);
    out = res.outcomes.find((o) => o.businessId === id)!;
    expect(out).toMatchObject({ action: 'expired', daysLeft: 0, emailSent: true, downgraded: true });
    expect(sent).toHaveLength(4);
    expect(sent[3].subject).toBe('Tu plan Normal de Qbite venció');
    expect(sent[3].text).toContain('pasó al plan Free');
    expect(sent[3].text).toContain('no se borran');
    b = (await localStore.getBusinessById(id))!;
    expect(b.plan).toBe('free');
    expect(b.plan_billing).toBe('monthly');
    expect(b.lifetime).toBe(false);
    expect(b.plan_expires_at).toBeNull();
    expect(b.reminder_7d_sent).toBe(false);
    expect(b.reminder_3d_sent).toBe(false);
    expect(b.reminder_1d_sent).toBe(false);

    // Al día siguiente ya no hay nada que avisar ni que degradar
    res = await runPlanReminders(makeDeps({ now: plusDays(8), sent }).deps);
    expect(res.scanned).toBe(0);
    expect(sent).toHaveLength(4);
  });

  it('degrada inmediatamente aunque el cron no haya pasado antes (varios días vencido)', async () => {
    const id = await createPaidBusiness(plusDays(-3).toISOString());
    const { deps, sent } = makeDeps({ now: NOW });
    const res = await runPlanReminders(deps);
    const out = res.outcomes.find((o) => o.businessId === id)!;
    expect(out).toMatchObject({ action: 'expired', downgraded: true, emailSent: true });
    expect(sent).toHaveLength(1);
    expect(sent[0].subject).toBe('Tu plan Normal de Qbite venció');
    const b = (await localStore.getBusinessById(id))!;
    expect(b.plan).toBe('free');
    // Los datos del negocio se conservan (menú demo intacto)
    expect((await localStore.listProducts('biz-demo')).length).toBeGreaterThan(10);
  });

  it('envía el recordatorio que corresponde según los días restantes si el cron no corrió antes', async () => {
    const expiresAt = plusDays(7).toISOString();
    const id = await createPaidBusiness(expiresAt);
    const { deps, sent } = makeDeps({ now: plusDays(5) }); // quedan 2 días
    const res = await runPlanReminders(deps);
    const out = res.outcomes.find((o) => o.businessId === id)!;
    expect(out).toMatchObject({ action: 'reminder_3d', daysLeft: 2, emailSent: true });
    expect(sent).toHaveLength(1);
    expect(sent[0].subject).toBe('Tu plan Normal de Qbite vence en 2 días');
    const b = (await localStore.getBusinessById(id))!;
    expect(b.reminder_3d_sent).toBe(true);
    expect(b.reminder_7d_sent).toBe(false);
  });

  it('con 8 días o más no envía nada', async () => {
    const id = await createPaidBusiness(plusDays(8).toISOString());
    const { deps, sent } = makeDeps({ now: NOW });
    const res = await runPlanReminders(deps);
    const out = res.outcomes.find((o) => o.businessId === id)!;
    expect(out).toMatchObject({ action: 'none', emailSent: false, downgraded: false });
    expect(sent).toHaveLength(0);
  });

  it('si el correo falla, no marca el aviso como enviado (se reintenta al día siguiente)', async () => {
    const id = await createPaidBusiness(plusDays(7).toISOString());
    const sent: EmailInput[] = [];
    const res = await runPlanReminders(makeDeps({ now: NOW, sent, sendOk: false }).deps);
    const out = res.outcomes.find((o) => o.businessId === id)!;
    expect(out).toMatchObject({ action: 'reminder_7d', emailSent: false });
    expect((await localStore.getBusinessById(id))!.reminder_7d_sent).toBe(false);

    const res2 = await runPlanReminders(makeDeps({ now: plusDays(1), sent, sendOk: true }).deps);
    const out2 = res2.outcomes.find((o) => o.businessId === id)!;
    expect(out2).toMatchObject({ action: 'reminder_7d', daysLeft: 6, emailSent: true });
    expect((await localStore.getBusinessById(id))!.reminder_7d_sent).toBe(true);
  });

  it('el día del vencimiento degrada aunque el correo falle o no haya email del dueño', async () => {
    const id = await createPaidBusiness(plusDays(-1).toISOString());
    const res = await runPlanReminders(
      makeDeps({ now: NOW, sendOk: false, resolveEmail: async () => null }).deps
    );
    const out = res.outcomes.find((o) => o.businessId === id)!;
    expect(out).toMatchObject({ action: 'expired', emailSent: false, downgraded: true });
    expect((await localStore.getBusinessById(id))!.plan).toBe('free');
  });

  it('sin email del dueño no marca recordatorios ni envía correo', async () => {
    const id = await createPaidBusiness(plusDays(3).toISOString());
    const { deps, sent } = makeDeps({ now: NOW, resolveEmail: async () => null });
    const res = await runPlanReminders(deps);
    const out = res.outcomes.find((o) => o.businessId === id)!;
    expect(out).toMatchObject({ action: 'reminder_3d', emailSent: false, downgraded: false });
    expect(sent).toHaveLength(0);
    const b = (await localStore.getBusinessById(id))!;
    expect(b.reminder_3d_sent).toBe(false);
    expect(b.plan).toBe('normal');
  });

  it('ignora planes free y lifetime', async () => {
    const lifetimeBiz = await localStore.createBusiness({
      owner_id: 'owner-life',
      name: 'Life',
      slug: 'life',
      plan: 'premium',
      lifetime: true,
    });
    await localStore.updateBusiness(lifetimeBiz.id, { plan_expires_at: plusDays(2).toISOString() });
    const { deps, sent } = makeDeps({ now: NOW });
    const res = await runPlanReminders(deps);
    expect(res.scanned).toBe(0);
    expect(res.outcomes).toHaveLength(0);
    expect(sent).toHaveLength(0);
  });

  it('formatExpiry usa fecha larga en UTC', () => {
    expect(formatExpiry('2026-06-17T23:30:00.000Z')).toContain('17');
    expect(formatExpiry('2026-06-17T23:30:00.000Z')).toContain('junio');
  });
});
