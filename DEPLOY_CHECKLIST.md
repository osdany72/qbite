# Checklist de despliegue — Qbite

Estado de cada punto: `[x]` hecho y verificado en este repo, `[ ]` pendiente de que el dueño del proyecto lo ejecute (requiere cuentas/credenciales reales).

> Regla: los secretos se escriben **solo** en Vercel → Settings → Environment Variables (Production) o en `.env.local` (nunca en git, chat o capturas). Si un secreto se compartió por chat, rótalo antes de producción.

## 1. Repositorio

- [ ] Instalar Git (no está instalado en la máquina de desarrollo: `git --version` falla).
- [ ] `git init` en `qbite-next`, crear repo en GitHub y subir `main`.
- [ ] Comprobar que `.env.local`, `.data/`, `node_modules/`, `.next/`, `public/sw.js` y `public/workbox-*.js` no se suben (`.gitignore` ya los excluye).

## 2. Supabase

- [ ] Crear proyecto en https://supabase.com/dashboard (región más cercana).
- [ ] En **SQL Editor**, ejecutar en orden:
  1. `supabase/migrations/0001_init.sql`
  2. `supabase/migrations/0002_storage.sql`
  3. (Opcional, solo para demo) `supabase/seed.sql`
- [ ] Verificar en **Table Editor** que existen `businesses`, `menus`, `sections`, `products`, `orders`, `order_items`, `coupons`, `shipping_zones`, `staff_members`, `analytics_events`, `payment_requests`, `payment_transactions` y el bucket `menu-images` en Storage.
- [ ] En **Authentication → URL Configuration**:
  - Site URL: `https://TU-DOMINIO`
  - Redirect URLs: `https://TU-DOMINIO/auth/callback`, `http://localhost:4173/auth/callback`
- [ ] En **Authentication → Email Templates** (Magic Link): revisar que el enlace use `{{ .ConfirmationURL }}` y que el remitente sea válido (o configurar SMTP propio).
- [ ] Copiar a Vercel (Production): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`.

## 3. Vercel

- [ ] Importar el repo de GitHub en https://vercel.com/new (Framework: Next.js; Build: `npm run build`; Install: `npm install`).
- [ ] Variables de entorno de producción:
  - `NEXT_PUBLIC_APP_URL=https://TU-DOMINIO`
  - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
  - `ALLPAYS_PAYMENT_ID_*` y `ALLPAYS_PAYMENT_SECRET_*` de los 6 links
  - `ALLPAYS_SIGNATURE_HEADER=X-AllPays-Signature`, `ALLPAYS_SIGNATURE_PAYLOAD=auto` (ajustar al formato real confirmado), `ALLPAYS_VERIFY_AMOUNT=false`
  - `CRON_SECRET` (generar con `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`)
  - `RESEND_API_KEY` y `EMAIL_FROM` (dominio verificado en Resend)
  - `ADMIN_EMAIL` (opcional)
- [ ] Deploy. Anotar la URL `https://TU-DOMINIO`.
- [ ] Verificar que el cron aparece en Vercel → Settings → Cron Jobs: `/api/cron/plan-reminders` todos los días a las 13:00 UTC.
- [ ] (No requiere acción) `vercel.json` ya define el cron y cabeceras de seguridad.

## 4. AllPays

- [ ] En cada uno de los 6 links de pago (Normal/Premium × mensual/anual/pago único), configurar la URL de notificación:
  `https://TU-DOMINIO/api/payments/allpays/webhook`
- [ ] Confirmar en la documentación/panel de AllPays:
  - nombre del parámetro de estado para pago exitoso (la app acepta `status`, `state`, `payment_status`, `result`, `estado`…);
  - qué contenido firma `X-AllPays-Signature` y fijar `ALLPAYS_SIGNATURE_PAYLOAD` (`query`, `raw_body`, etc.);
  - si AllPays reenvía el parámetro `ref` en el webhook (si no, la app resuelve por `pay_request_hash` o por la solicitud pendiente más reciente del link).
- [ ] Probar con un pago real pequeño (o sandbox si existe):
  - [ ] El webhook responde `401` si se envía una firma inválida.
  - [ ] El webhook responde `200` y el negocio pasa al plan correcto (`plan`, `plan_billing`, `plan_expires_at`, `lifetime`).
  - [ ] Se crea la fila en `payment_transactions` con estado `paid`.
  - [ ] Reenviar el mismo webhook no extiende el plan dos veces (idempotencia).
  - [ ] Un pago fallido queda en `payment_transactions` como `failed` y no cambia el plan.

## 5. Verificación funcional en producción (HTTPS)

- [ ] `GET https://TU-DOMINIO/` → 200, precios correctos ($10/$90/$149, $25/$225/$399), capturas reales visibles.
- [ ] `GET https://TU-DOMINIO/m/demo` → 200 (si se aplicó el seed) o crear un negocio real desde `/onboarding`.
- [ ] Registrar un negocio nuevo con enlace mágico real (correo recibido → `/auth/callback` → `/onboarding`).
- [ ] Crear un pedido desde el menú: se guarda en Supabase (`orders` + `order_items`) y el botón abre `wa.me` con el mensaje estructurado.
- [ ] El pedido aparece en `/dashboard/orders`; cambiar estado y recargar.
- [ ] Descargar el QR PNG desde `/dashboard/qr`.
- [ ] Probar los 6 botones de pago con las variables configuradas: cada uno redirige a `https://allpays.co/pay?payment_id=...`.
- [ ] Cron manual autorizado: `curl -H "Authorization: Bearer $CRON_SECRET" https://TU-DOMINIO/api/cron/plan-reminders` → `{ ok: true, scanned, outcomes }`.
- [ ] Configurar un negocio de prueba con vencimiento a 7 días y otro vencido para comprobar correo y degradación (luego restaurar).
- [ ] Lighthouse móvil ≥ 80 en `/` (Performance, Accessibility, Best Practices, SEO).

## 6. Dominio propio (opcional)

- [ ] Añadir dominio en Vercel → Domains y actualizar `NEXT_PUBLIC_APP_URL`.
- [ ] Actualizar Site URL / Redirect URLs en Supabase y la URL del webhook en AllPays si cambia el dominio.
- [ ] Para dominios personalizados de clientes Premium: apuntar CNAME a Vercel y registrar el dominio en `businesses.custom_domain`.

## 7. Post-despliegue

- [ ] Rotar cualquier secreto que se haya pegado en un chat.
- [ ] Revisar logs de Vercel → Functions para `[allpays]` y `[cron]`.
- [ ] Programar revisión mensual de `payment_requests` en `pending` (posibles pagos sin webhook).
