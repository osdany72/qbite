# Qbite — menú digital con pedidos por WhatsApp (SaaS)

Qbite es una app SaaS para que un negocio de comida publique su carta con fotos y precios, comparta un link y un QR, y reciba pedidos ordenados por WhatsApp. Incluye panel de pedidos, analíticas, cupones, zonas de envío, equipo, informes, métodos de pago configurables por negocio (efectivo, transferencia, PayPal, links de Stripe/Mercado Pago, métodos personalizados), propinas y planes de pago con AllPays.

**Web:** https://qbite.qbitehq.workers.dev · **Demos:** https://qbite.qbitehq.workers.dev/demos

- **Stack**: Next.js 15 (App Router) + React 19 + TypeScript, Tailwind CSS 3.4, componentes estilo shadcn/ui (Radix), lucide-react, Supabase (Auth mágico, Postgres con RLS, Storage), Cloudflare Workers + OpenNext (deploy + cron), AllPays (pagos de los planes de Qbite), Resend (correos de vencimiento), `qrcode`, `next-pwa`, `sharp`, Vitest y Playwright.
- **Idioma de la interfaz**: español (es-ES). Precios en USD.
- **Guías públicas**: `/menu-digital-restaurantes`, `/menu-qr-restaurante`, `/pedidos-whatsapp-restaurante` y `/digital-menu-restaurants` (inglés).

## Inicio rápido

Requisitos: Node.js 20+ (probado en Node 26) y npm.

```bash
npm install
npm run dev        # http://localhost:4173
```

Sin variables de entorno, la app arranca en **modo local/demo**:

- Los datos se guardan en `.data/qbite.json` y se siembran los **5 negocios demo**: Sabor Criollo (`/m/demo`), Taquería El Fuego (`/m/taqueria-el-fuego`), Pizzería Bella Napoli (`/m/pizzeria-bella-napoli`), Heladería Polar (`/m/heladeria-polar`) y Café Altura (`/m/cafe-altura`), cada uno con su tema, ciudad, carta, cupón y portada.
- La galería pública de ejemplos está en `/demos` (y en la sección `#ejemplos` de la landing).
- El panel se abre en `/login` con el botón **Entrar al panel demo** (cookie `qbite_demo`, solo en modo local).
- El login con enlace mágico de Supabase se desactiva en modo local.

Para producción se configura Supabase (ver más abajo); la app cambia de backend automáticamente.

## Scripts

| Script | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo en el puerto 4173. |
| `npm run build` | Build de producción (incluye service worker PWA en `public/`). |
| `npm run start` | Sirve el build en el puerto 4173. |
| `npm run typecheck` | `tsc --noEmit`. |
| `npm run lint` | ESLint (flat config, reglas de Next). |
| `npm run test:unit` | Tests unitarios con Vitest (`tests/unit`). |
| `npm run test:e2e` | Reinicia `.data/e2e.json` y ejecuta Playwright (`tests/e2e`). Requiere `npm run build` antes. |
| `npm run format` | Prettier. |
| `node scripts/generate-icons.mjs` | Regenera los iconos PNG de la PWA desde `public/icon.svg`. |

## Variables de entorno

Todas están documentadas en [`.env.example`](.env.example). Copia a `.env.local` para desarrollo y configúralas en Cloudflare Workers (variables y secretos del Worker) para producción. **Nunca** subas secretos al repositorio.

| Variable | Uso |
| --- | --- |
| `NEXT_PUBLIC_APP_URL` | URL pública sin barra final (ej. `https://qbite.app`). Se usa en QR, enlaces de WhatsApp y correos. |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | Supabase. La `service_role` solo se usa en el servidor (webhook, cron, panel). |
| `ALLPAYS_PAYMENT_ID_*` / `ALLPAYS_PAYMENT_SECRET_*` | Un par por cada link de pago: `NORMAL_MONTHLY`, `NORMAL_ANNUAL`, `NORMAL_LIFETIME`, `PREMIUM_MONTHLY`, `PREMIUM_ANNUAL`, `PREMIUM_LIFETIME`. El `payment_id` es público; el `secret` solo verifica la firma del webhook y nunca llega al navegador. Se usan como respaldo si el checkout dinámico no está activo o falla. |
| `ALLPAYS_DYNAMIC_CHECKOUTS` | `true` para crear un link de pago AllPays único por compra (`POST /v1/payments`) con `callback_url` apuntando al webhook y `?ref=<payment_request_id>`. Requiere `ALLPAYS_POLYGON_ADDRESS` y `ALLPAYS_WEBHOOK_BASE_URL`. |
| `ALLPAYS_POLYGON_ADDRESS` | Billetera Polygon (USDC) donde AllPays liquida los pagos. |
| `ALLPAYS_WEBHOOK_BASE_URL` | URL pública HTTPS del webhook que se incrusta en el `callback_url` de cada link dinámico (por defecto `${NEXT_PUBLIC_APP_URL}/api/payments/allpays/webhook`). |
| `ALLPAYS_SIGNATURE_HEADER` | Cabecera de firma (por defecto `X-AllPays-Signature`). |
| `ALLPAYS_SIGNATURE_PAYLOAD` | Qué contenido firma AllPays: `auto` (por defecto), `query`, `raw_body`, `raw_body+query`, `query+raw_body`. |
| `ALLPAYS_VERIFY_AMOUNT` | `true` para rechazar pagos cuyo importe no coincida con el precio del plan. |
| `CRON_SECRET` | Secreto del cron diario. Vercel Cron lo envía como `Authorization: Bearer <CRON_SECRET>`. Sin secreto, el cron solo funciona en modo local. |
| `RESEND_API_KEY`, `EMAIL_FROM` | Envío de correos de recordatorio/vencimiento. Si falta la clave, el cron registra el aviso en consola sin enviar. |
| `ADMIN_EMAIL` | Opcional, correo de soporte. |

## Modos de datos

La selección es automática (`lib/data/index.ts`):

- **Supabase** si están definidos `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` y `SUPABASE_SERVICE_ROLE_KEY`.
- **Local** en cualquier otro caso (`lib/data/local.ts`, archivo JSON).

Ambos implementan la misma interfaz `DataStore` (`lib/store.ts`).

### Puesta en marcha de Supabase

1. Crea un proyecto en Supabase y copia URL, anon key y service role key.
2. Aplica las migraciones en orden desde el SQL Editor (o `supabase db push` si tienes la CLI):
   - `supabase/migrations/0001_init.sql` — enums, tablas, funciones, triggers, RLS y RPC `decrement_product_stock`.
   - `supabase/migrations/0002_storage.sql` - bucket público `menu-images` y políticas de escritura por carpeta de usuario.
   - `supabase/migrations/0003_dynamic_payment_links.sql` - tabla `payment_link_secrets` (secret por `payment_id` dinámico, solo service role) y `payment_requests.provider_payment_id` indexado.
   - `supabase/migrations/0004_payment_methods.sql` - tablas `payment_methods` y `tip_settings` por negocio (RLS), y columnas `payment_method`, `payment_discount`, `tip_amount`, `tip_percent` en `orders`.
   - `supabase/seed.sql` - (opcional, solo demos) negocio Sabor Criollo, productos, pedidos y analíticas con UUIDs fijos.
   - `supabase/seed-demos.sql` - (opcional, solo demos) Taquería El Fuego, Pizzería Bella Napoli, Heladería Polar y Café Altura; es idempotente y se regenera desde `lib/data/extra-demos.ts`.
3. En Authentication → URL Configuration:
   - Site URL: tu dominio de producción.
   - Redirect URLs: `https://TU-DOMINIO/auth/callback` y `http://localhost:4173/auth/callback`.
4. Las policies RLS permiten al dueño leer/editar lo suyo; el servidor usa la service role para webhook, cron y panel (siempre validando la sesión del usuario).

## Planes y límites

| | Free | Normal | Premium |
| --- | --- | --- | --- |
| Precio | $0 | $10/mes · $90/año · $149 único | $25/mes · $225/año · $399 único |
| Menús | 1 | 1 | 3 |
| Productos | 10 | 60 | 200 |
| Pedidos | Sin panel | Panel + CSV, 90 días de historial | Panel + CSV, historial ilimitado |
| QR | Básico (en pantalla) | PNG de alta resolución | PNG de alta resolución |
| Cupones | — | 1 | Ilimitados |
| Horario | — | Sí | Sí |
| Otros | Marca de agua | Sin marca de agua | Analíticas, zonas de envío, 3 cuentas de equipo, impresión térmica, pedidos programados, sonido + push, logo/color de marca, dominio personalizado, informes PDF |

Los límites y permisos se definen en `lib/plans.ts` (`PLAN_LIMITS`, `can`, `effectivePlan`, `computeNewExpiry`) y se aplican en servidor. Si un plan de pago vence, `effectivePlan` lo trata como Free al instante aunque el cron aún no haya pasado; el cron además degrada el negocio (los datos se conservan).

## Pagos con AllPays

1. El panel (`/dashboard/plan`) pide a `POST /api/payments/create` una solicitud de pago. La ruta crea primero una fila lógica con `requestId` y, con checkout dinámico activo, llama a `POST https://api.allpays.co/v1/payments` con el importe fijo del plan (`amount_editable: false`, `fee_payer: customer`) y `callback_url = <webhook>?ref=<requestId>`. El `payment_secret` del link se guarda en `payment_link_secrets` (solo service role) y se devuelve la URL canónica `https://allpays.co/pay/<payment_id>`. Si el link dinámico falla, se usa el link estático del plan con `?ref=<requestId>` como respaldo.
2. AllPays llama al webhook `GET /api/payments/allpays/webhook?ref=...&payment_id=...&pay_request_hash=...&status=...` (conserva los query params del `callback_url`) con la cabecera `X-AllPays-Signature` (también se acepta POST).
3. El webhook (`lib/payments.ts`):
   - Responde `400` si falta `payment_id`, `401` si el `payment_id` es desconocido o la firma HMAC-SHA256 no es válida para el `payment_secret` de ese link (se acepta hex en mayúsculas/minúsculas o base64, con prefijo opcional `sha256=`). La firma se calcula sobre `timestamp + "\n" + query_canónica` (o el modo configurado en `ALLPAYS_SIGNATURE_PAYLOAD`).
   - Identifica la solicitud por `ref` (validando que corresponde al mismo link y plan), por `pay_request_hash` o, si no, por la solicitud pendiente más reciente de ese link (y como último recurso, el intento fallido más reciente).
   - Con `ALLPAYS_VERIFY_AMOUNT=true`, un pago con importe inferior al del plan nunca activa el plan; los importes superiores o no verificables se aceptan y registran para revisión.
   - Es **idempotente**: índices únicos por `(provider, provider_pay_request_hash)` y `(provider, provider_txid)`; la transición a `paid` de la transacción y de la solicitud es un UPDATE condicional atómico, de modo que dos webhooks simultáneos del mismo pago aplican el plan una sola vez.
   - En pago exitoso actualiza `businesses.plan`, `plan_billing`, `plan_expires_at`, `lifetime`, reinicia los avisos y registra la transacción `paid` en `payment_transactions`. Los estados fallidos se registran como `failed` y no tocan el plan; si luego llega el pago del mismo intento, pasa a `paid` y se activa el plan.
   - Responde `200` rápido en el resto de casos.
4. **Renovaciones** (`computeNewExpiry`): mismo plan vigente → suma 1 mes o 1 año desde el vencimiento actual; cambio de plan o plan vencido → cuenta desde ahora; pago único → `lifetime = true` sin vencimiento. No hay cargos automáticos: la renovación es manual con un clic.

> Nota: el nombre exacto del parámetro de estado y el contenido que firma AllPays pueden variar; por eso `ALLPAYS_SIGNATURE_PAYLOAD=auto` prueba las variantes habituales y el parser acepta varios nombres (`status`, `state`, `result`…). Antes de producción, confirma en el panel de AllPays el estado de prueba y el formato de firma y fija `ALLPAYS_SIGNATURE_PAYLOAD` al modo exacto.

## Recordatorios de vencimiento (cron)

`wrangler.jsonc` programa `/api/cron/plan-reminders` una vez al día (`0 13 * * *`, 13:00 UTC) mediante un Cron Trigger de Cloudflare y un Worker personalizado (`custom-worker.ts`).

- Envía un correo al dueño 7, 3 y 1 días antes del vencimiento, y el día del vencimiento.
- El día del vencimiento degrada el negocio a Free (1 menú, 10 productos, marca de agua). Nada se borra.
- Cada aviso se marca en `reminder_7d_sent` / `reminder_3d_sent` / `reminder_1d_sent`; si el correo falla, se reintenta en la siguiente ejecución.
- Los planes `lifetime` y `free` se ignoran.
- En local puedes probarlo con `GET /api/cron/plan-reminders` (sin secreto). En producción, con `Authorization: Bearer <CRON_SECRET>` (el Cron Trigger lo envía automáticamente).

## Estructura del proyecto

```
app/
  page.tsx                      Landing (precios, capturas reales, galería #ejemplos)
  menu-digital-restaurantes/    Landing SEO en español
  menu-qr-restaurante/          Landing SEO de menú QR
  pedidos-whatsapp-restaurante/ Landing SEO de pedidos por WhatsApp
  digital-menu-restaurants/     Landing SEO en inglés
  sitemap.ts / robots.ts        Sitemap y robots.txt dinámicos
  demos/                        Galería pública de los 5 menús de ejemplo
  login/                        Acceso (magic link o demo local)
  onboarding/                   Crear negocio
  m/[slug]/                     Menú público con portada por demo, cupones, carrito y pedidos
  dashboard/                    Panel: resumen, menú, pedidos, QR, plan, crecimiento, ajustes
  api/                          Órdenes, pagos, webhook, cron, cupones, analíticas, upload, export
  legal/                        Términos y privacidad
components/                     UI (ui/), panel (dashboard/), menú (menu/), landing y demo-showcase
lib/                            Dominio: planes, pedidos, pagos, AllPays, recordatorios, store
  data/                         Implementaciones local y Supabase + seed, demo-catalog y extra-demos
  supabase/                     Clientes admin, server, browser y middleware
supabase/                       Migraciones SQL, seed.sql y seed-demos.sql
tests/unit | tests/e2e          Vitest y Playwright
scripts/                        e2e-reset, generate-icons, screenshots
public/                         Iconos, manifest, imágenes demo (incl. covers/) y capturas
```

## Pruebas

```bash
npm run typecheck
npm run lint
npm run test:unit
npm run build
npm run test:e2e     # usa .data/e2e.json y el build de producción en el puerto 4173
```

- **Unitarias** (`tests/unit`, 113 pruebas): precios/límites/vencimientos, cálculo de pedidos (precios, opciones, extras, cupones, zonas, stock, métodos de pago, descuentos y propinas, incluido el flujo demo), webhook AllPays (firma, idempotencia, concurrencia, reintentos, cambios de plan, checkout dinámico y verificación de importe), recordatorios y analíticas.
- **E2E** (`tests/e2e`, 22 pruebas): landing y precios, flujo completo de pedido en `/m/demo` con WhatsApp, panel (login demo, pedidos, QR, plan, crecimiento, ajustes, menú, logout) y APIs (control de acceso, validaciones, webhook, cron).

## Seguridad

- RLS activado en todas las tablas; la service role solo se usa en rutas de servidor.
- Los precios, opciones, extras, cupones, zonas, horarios y stock se validan siempre en el servidor (`lib/orders-server.ts`); el cliente nunca fija importes.
- Webhook con verificación HMAC en tiempo constante y comparación del secreto por `payment_id`.
- Cabeceras `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options` y `Permissions-Policy`.
- Secretos solo en variables de entorno del servidor.

## PWA

- `public/manifest.webmanifest` + iconos `/icons/icon-192.png`, `/icons/icon-512.png` e `/icons/icon-maskable-512.png`.
- Service worker generado por `next-pwa` en `npm run build` (desactivado en desarrollo) con caché para imágenes y menús públicos.

## Despliegue

Resumen (detalle en [`DEPLOY_CHECKLIST.md`](DEPLOY_CHECKLIST.md)):

1. Sube el repo a GitHub e instala `@opennextjs/cloudflare` + Wrangler (ya incluidos).
2. Ejecuta `npm run cf:build` y luego `npx opennextjs-cloudflare deploy` (o conecta el repo a Workers Builds). El Worker `qbite` usa `custom-worker.ts` con Cron Trigger diario (`0 13 * * *`).
3. Configura las variables y secretos en Cloudflare (Workers → Settings → Variables and Secrets). Las variables públicas de producción están en `wrangler.jsonc`; los secretos (`SUPABASE_SERVICE_ROLE_KEY`, `ALLPAYS_PAYMENT_SECRET_*`, `CRON_SECRET`, `RESEND_API_KEY`) se cargan como secretos del Worker.
4. Aplica migraciones (`0001` a `0004`) y seeds (`seed.sql`, `seed-demos.sql`) en Supabase y configura las Redirect URLs.
5. Con checkout dinámico, el `callback_url` de cada link ya apunta a `https://qbite.qbitehq.workers.dev/api/payments/allpays/webhook`; no hace falta configurar una URL fija en AllPays.
6. Verifica `/`, `/demos`, los 5 menús `/m/<slug>`, crea un pedido real, comprueba el panel y completa un pago de prueba para confirmar que el webhook activa el plan.
