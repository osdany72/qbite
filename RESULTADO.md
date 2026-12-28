# Resultado — Qbite SaaS (estado actual)

## Completado

### Infraestructura y configuración
- [x] Next.js 15.5.31 + TypeScript + Tailwind 3.4 + shadcn/ui (componentes Radix) + lucide-react.
- [x] ESLint flat config (ESLint 9), Prettier, Vitest, Playwright.
- [x] PWA: manifest + iconos PNG (192, 512, maskable, apple-touch) + service worker generado por next-pwa en build de producción.
- [x] Headers de seguridad (nosniff, Referrer-Policy, X-Frame-Options, Permissions-Policy).
- [x] `QBITE_DATA_FILE` override, modo local/demo sin credenciales.
- [x] `scripts/generate-icons.mjs` para regenerar iconos PWA desde `public/icon.svg`.
- [x] `scripts/e2e-reset.mjs` para resetear la base local de pruebas.

### Datos
- [x] Interfaz `DataStore` (`lib/store.ts`) con dos implementaciones: local JSON y Supabase (service role).
- [x] Migraciones SQL: `0001_init.sql` (enums, tablas, RLS, RPC `decrement_product_stock`, índices únicos de pago) y `0002_storage.sql` (bucket `menu-images`).
- [x] `supabase/seed.sql`: negocio demo Sabor Criollo con UUIDs fijos (menú, 13 productos, cupón, zonas, staff, 2 pedidos, 14 días de analíticas).

### Planes y pagos
- [x] Planes: Free $0 / Normal $10/mes $90/año $149 único / Premium $25/mes $225/año $399 único.
- [x] Límites: menús 1/1/3, productos 10/60/200; `can()` por feature.
- [x] `effectivePlan` trata plan vencido como Free al instante (antes del cron).
- [x] `computeNewExpiry` con extensión de vigencia por mismo plan, desde ahora en cambio de plan/vencido, y lifetime sin vencimiento.
- [x] AllPays: 6 links de pago configurables; checkout URL con `&ref=<payment_request_id>`.
- [x] Webhook GET/POST con verificación HMAC-SHA256 (hex/base64, prefijo `sha256=`), 401 si firma inválida, 400 si falta `payment_id`.
- [x] Idempotencia por `(provider, provider_pay_request_hash)` y `(provider, provider_txid)`; transición a `paid` atómica (UPDATE condicional) para evitar doble acreditación bajo concurrencia.
- [x] Renovación failed → paid reclama la transacción y activa el plan.
- [x] Amount mismatch: aviso por defecto; rechazo con `ALLPAYS_VERIFY_AMOUNT=true`.
- [x] `resolveRequest` valida que el `ref` corresponda al mismo link/plan (anti-manipulación) y cae a la solicitud pendiente más reciente del link, y a la fallida más reciente si no hay pendientes.
- [x] Renovaciones manuales (sin cargos automáticos) y aviso 7/3/1 días + día del vencimiento por cron.
- [x] Cron `/api/cron/plan-reminders`: avisa y degrada a Free el día del vencimiento (datos conservados).

### Menú público
- [x] Menú público `/m/[slug]` con tema independiente del dashboard (`data-menu-theme`, variables `--m-*`).
- [x] Temas: clásico, oscuro, elegante, minimal, brasas; temas oscuros con bordes dorados.
- [x] Color de marca propio solo en Premium.
- [x] "Lo más pedido" arriba de secciones; fotos persistidas; sin "Fotos del local", sin "Datos", sin reseñas falsas.
- [x] Carrito con variantes, opciones obligatorias/opcionales, extras, notas, cantidad.
- [x] Cupones con validación en servidor; zonas de envío con costo/mínimo; pedido programado (Premium).
- [x] Validación completa en servidor (`lib/orders-server.ts`): precios, stock, cupones, zonas, horarios.
- [x] Mensaje estructurado de WhatsApp con subtotal, descuento, envío y total.
- [x] QR con icono centrado (en el panel); `#menu=z1:` links comprimidos; shortener deshabilitado.

### Panel
- [x] Login: enlace mágico (Supabase) o botón demo (modo local).
- [x] Dashboard: resumen, menú (editor con secciones, productos, límites), pedidos (filtros, avance de estado, detalle, CSV), QR, plan y pagos, crecimiento (analíticas, cupones, zonas, equipo, informes), ajustes.
- [x] Impresión térmica (iframe 80 mm) y informe PDF (print-optimizado).
- [x] Ajustes del negocio se reflejan en el menú público.
- [x] Logout 303 → `/`.

### Correos
- [x] `lib/email.ts` con envío vía Resend; en modo local registra en consola.

### Pruebas
- [x] 103 tests unitarios (Vitest) pasando: planes, pedidos, pagos, recordatorios, analíticas, AllPays.
- [x] E2E (Playwright): **22/22 pasando** con Microsoft Edge (`channel: 'msedge'`). Cubren landing + precios, flujo completo de pedido en `/m/demo` con WhatsApp, panel (login demo, pedidos, QR, plan, crecimiento, ajustes, menú, logout) y APIs (control de acceso, validaciones, webhook, cron).

## Despliegue (completado en Cloudflare)

- [x] Git instalado y repo subido a GitHub (`osdany72/qbite`).
- [x] Proyecto Supabase `qbite` creado, migraciones + seed + GRANTs aplicados, Auth configurado.
- [x] Desplegado en Cloudflare Workers (`@opennextjs/cloudflare`) → `https://qbite.taru-proxy-osd.workers.dev`.
- [x] Cron Trigger `0 13 * * *` programado y probado (`/api/cron/plan-reminders`).
- [x] Capturas reales generadas (`public/screenshots/menu-demo-mobile.png`, `dashboard-desktop.png`).
- [x] Smoke tests en producción: `/` 200, `/m/demo` 200, pedido real 201 + `wa.me`, webhook inválido 401, cron con/sin auth.
- [ ] Configurar los `ALLPAYS_PAYMENT_SECRET_*` y la URL de notificación en AllPays; probar un pago real.
- [ ] Configurar Resend (`RESEND_API_KEY`) y un dominio verificado para `EMAIL_FROM`.
- [ ] (Opcional) Dominio propio: añadir custom domain al Worker y actualizar `NEXT_PUBLIC_APP_URL`, Site URL de Supabase y webhook de AllPays.
- [x] Lighthouse móvil: Performance 86, Accessibility 97, Best Practices 96, SEO 92 (≥ 80).

## Archivos de documentación

- `README.md` — guía técnica completa.
- `MARKETING.md` — posicionamiento, planes, textos por canal, objeciones.
- `DEPLOY_CHECKLIST.md` — checklist paso a paso para producción.
- `.env.example` — variables documentadas.
