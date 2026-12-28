# Checklist de despliegue — Qbite (Cloudflare Workers)

Estado: `[x]` hecho y verificado, `[ ]` pendiente del dueño del proyecto (requiere cuentas/credenciales reales).

> Regla: los secretos se escriben **solo** en Cloudflare → Workers → Settings → Variables and Secrets o en `.env.local` (nunca en git, chat o capturas). Si un secreto se compartió por chat, rótalo antes de producción.

## 1. Repositorio
- [x] Git instalado y `git init -b main` en `qbite-next`.
- [x] Repo creado en GitHub (`osdany72/qbite`) y `main` subido.
- [x] `.gitignore` excluye `.env.local`, `.data/`, `node_modules/`, `.next/`, `.open-next/`, `.wrangler/`, `public/sw.js`, `public/workbox-*.js`, `test-results/`, `playwright-report/`, `cloudflare-env.d.ts`.

## 2. Supabase
- [x] Proyecto `qbite` creado (ref `esrhmbjatiohxwenemep`, región us-west-2, plan free).
- [x] Migraciones `0001_init.sql` (con `set/reset check_function_bodies`) y `0002_storage.sql` aplicadas; 15 tablas y 22 políticas RLS; bucket `menu-images`.
- [x] `seed.sql` aplicado: negocio demo Sabor Criollo (premium/lifetime/publicado), 13 productos, cupón `BIENVENIDO`, 2 zonas, 2 pedidos, 1 staff, analíticas 14 días.
- [x] GRANTs añadidos a las tablas y secuencias para `anon`, `authenticated`, `service_role` (RLS sigue protegiendo filas).
- [x] Auth configurado: Site URL `https://qbite.taru-proxy-osd.workers.dev`, Redirect URLs incluyen localhost y la URL de producción.
- [x] Variables en Cloudflare: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (secret).

## 3. Cloudflare Workers
- [x] `@opennextjs/cloudflare@1.21.2` + `wrangler@4.177.0` instalados.
- [x] `wrangler.jsonc`, `open-next.config.ts` (caché estático de solo lectura) y `custom-worker.ts` (cron scheduled) añadidos.
- [x] `public/_headers` con caché de assets estáticos y cabeceras de seguridad.
- [x] Secretos subidos con `wrangler secret bulk`: `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET`.
- [x] Variables de producción en `wrangler.jsonc` (`vars`): AllPays IDs, signature config, `NEXT_PUBLIC_APP_URL`, `ALLPAYS_WEBHOOK_BASE_URL`, `EMAIL_FROM`, `ADMIN_EMAIL`.
- [x] Desplegado con `npm run cf:deploy` → `https://qbite.taru-proxy-osd.workers.dev` (Version ID `cd15e254-fa43-47ee-871e-99a1414f12de`).
- [x] Cron Trigger configurado: `0 13 * * *` (13:00 UTC) ejecuta `/api/cron/plan-reminders` vía `scheduled` handler.
- [ ] (Opcional) Dominio propio: añadir custom domain al Worker y actualizar `NEXT_PUBLIC_APP_URL`, Site URL de Supabase, webhook de AllPays y `businesses.custom_domain`.

## 4. AllPays
- [x] 6 links de pago configurados (`ALLPAYS_PAYMENT_ID_*`).
- [ ] Configurar la URL de notificación en cada link: `https://qbite.taru-proxy-osd.workers.dev/api/payments/allpays/webhook`.
- [ ] Subir los `ALLPAYS_PAYMENT_SECRET_*` como secrets del Worker (hoy están en blanco).
- [ ] Confirmar en el panel de AllPays el nombre del parámetro de estado (`status`/`state`/…) y el formato exacto de `X-AllPays-Signature`; fijar `ALLPAYS_SIGNATURE_PAYLOAD`.
- [ ] Confirmar que AllPays reenvía `ref` o que se resuelve por `pay_request_hash`.
- [ ] Probar con un pago real pequeño: 401 con firma inválida, 200 con firma válida, activación del plan, fila en `payment_transactions`, idempotencia al reenviar.

## 5. Verificación funcional (HTTPS) — realizada
- [x] `GET https://qbite.taru-proxy-osd.workers.dev/` → 200, precios oficiales, capturas reales.
- [x] `GET /m/demo` → 200, negocio Sabor Criollo con 13 productos.
- [x] Pedido real creado en Supabase (`orders` + `order_items`) y respuesta con `wa.me/5355123456?text=...` estructurado (luego limpiado).
- [x] `GET /api/cron/plan-reminders` sin auth → 401; con `Authorization: Bearer <CRON_SECRET>` → 200 (`scanned: 0`).
- [x] Webhook con firma inválida → 401.
- [x] Cron Trigger probado en local (`wrangler dev`) con el handler `scheduled`: respuesta 200.
- [ ] Registrar un negocio nuevo con enlace mágico real (correo → `/auth/callback` → `/onboarding`).
- [ ] Descargar QR PNG desde `/dashboard/qr` en producción.
- [ ] Probar los 6 botones de pago (redirigen a `https://allpays.co/pay?payment_id=...`).
- [x] Lighthouse móvil en `/`: Performance 86, Accessibility 97, Best Practices 96, SEO 92 (≥ 80).

## 6. Post-despliegue
- [ ] Rotar cualquier secreto compartido por chat (contraseña de DB, service role, CRON_SECRET).
- [ ] Revisar logs del Worker (`wrangler tail` o dashboard) para `[allpays]` y `[cron]`.
- [ ] Programar revisión mensual de `payment_requests` en `pending`.