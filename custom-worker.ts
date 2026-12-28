/**
 * Worker personalizado de Cloudflare.
 *
 * Reutiliza el handler `fetch` generado por OpenNext y añade el handler
 * `scheduled` para el Cron Trigger diario que ejecuta los recordatorios de plan
 * (`/api/cron/plan-reminders`). Así no dependemos del cron de Vercel.
 */
// @ts-expect-error `.open-next/worker.js` se genera durante el build de OpenNext.
import openNextHandler from './.open-next/worker.js';

type FetchHandler = (request: Request, env: WorkerEnv, ctx: ExecutionContext) => Promise<Response> | Response;

interface WorkerEnv {
  CRON_SECRET?: string;
  NEXT_PUBLIC_APP_URL?: string;
  [key: string]: unknown;
}

interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}

interface ScheduledController {
  readonly cron: string;
  readonly scheduledTime: number;
  noRetry(): void;
}

const handler = openNextHandler as { fetch: FetchHandler };

async function runPlanReminders(env: WorkerEnv, ctx: ExecutionContext) {
  const base = (env.NEXT_PUBLIC_APP_URL || 'https://qbite.taru-proxy-osd.workers.dev').replace(/\/$/, '');
  const headers: Record<string, string> = {};
  if (env.CRON_SECRET) headers.authorization = `Bearer ${env.CRON_SECRET}`;
  const request = new Request(`${base}/api/cron/plan-reminders`, { headers });
  const response = await handler.fetch(request, env, ctx);
  let body = '';
  try {
    body = await response.text();
  } catch {
    body = '';
  }
  console.log('[cron] plan-reminders', response.status, body.slice(0, 500));
  if (!response.ok) {
    throw new Error(`Cron plan-reminders respondió ${response.status}`);
  }
}

export default {
  fetch: handler.fetch,
  async scheduled(controller: ScheduledController, env: WorkerEnv, ctx: ExecutionContext) {
    console.log('[cron] trigger', controller.cron, new Date(controller.scheduledTime).toISOString());
    ctx.waitUntil(runPlanReminders(env, ctx));
  },
};
