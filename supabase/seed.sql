-- Qbite — datos de ejemplo (negocio demo "Sabor Criollo", slug: demo)
-- Ejecutar después de las migraciones (supabase db reset lo hace automáticamente en local,
-- o pega este archivo en el SQL Editor de Supabase para tener /m/demo en producción).
-- Es idempotente: puedes ejecutarlo varias veces sin duplicar nada.
--
-- Usuario dueño demo: demo@qbite.local / QbiteDemo2026!
-- (cámbiale la contraseña o elimínalo si no quieres acceso de demostración en producción).

-- ============================================================
-- 1. Usuario dueño demo en auth (dispara el trigger que crea el profile)
-- ============================================================
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
)
values (
  '00000000-0000-0000-0000-000000000000',
  '00000000-0000-4000-8000-000000000001',
  'authenticated', 'authenticated', 'demo@qbite.local',
  crypt('QbiteDemo2026!', gen_salt('bf')),
  now(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  '{"full_name":"Sabor Criollo (demo)"}'::jsonb,
  now(), now(), '', '', '', ''
)
on conflict (id) do nothing;

insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (
  gen_random_uuid(),
  '00000000-0000-4000-8000-000000000001',
  '00000000-0000-4000-8000-000000000001',
  '{"sub":"00000000-0000-4000-8000-000000000001","email":"demo@qbite.local","email_verified":true,"phone_verified":false}'::jsonb,
  'email', now(), now(), now()
)
on conflict do nothing;

insert into public.profiles (id, full_name)
values ('00000000-0000-4000-8000-000000000001', 'Sabor Criollo (demo)')
on conflict (id) do nothing;

-- ============================================================
-- 2. Negocio demo (plan Premium de por vida, publicado)
-- ============================================================
insert into public.businesses (
  id, owner_id, name, slug, theme, timezone, primary_currency, secondary_enabled,
  secondary_currency, exchange_rate, whatsapp, phone, address, map_url, welcome_message,
  delivery_zone, delivery_cost, delivery_time, delivery_min, hours_enabled, open_time, close_time,
  plan, plan_billing, plan_expires_at, lifetime, published
)
values (
  '00000000-0000-4000-8000-000000000010',
  '00000000-0000-4000-8000-000000000001',
  'Sabor Criollo', 'demo', 'clasico', 'America/Havana', 'USD', true,
  'CUP', 320, '5355123456', '+53 5512 3456', 'Calle Central #123, Centro', 'https://maps.google.com/?q=Calle+Central+123',
  'Bienvenido a Sabor Criollo. Pide por WhatsApp y te confirmamos en minutos.',
  'Centro y zonas cercanas', 2, '30-45 min', 10, false, '09:00', '22:00',
  'premium', 'once', null, true, true
)
on conflict do nothing;

-- ============================================================
-- 3. Menú, secciones y productos
-- ============================================================
insert into public.menus (id, business_id, name, is_active, position)
values ('00000000-0000-4000-8000-000000000011', '00000000-0000-4000-8000-000000000010', 'Carta principal', true, 0)
on conflict do nothing;

insert into public.sections (id, business_id, menu_id, name, prep_time, position)
values
  ('00000000-0000-4000-8000-000000000021', '00000000-0000-4000-8000-000000000010', '00000000-0000-4000-8000-000000000011', 'Hamburguesas', '12-15 min', 0),
  ('00000000-0000-4000-8000-000000000022', '00000000-0000-4000-8000-000000000010', '00000000-0000-4000-8000-000000000011', 'Pizzas y pastas', '15-20 min', 1),
  ('00000000-0000-4000-8000-000000000023', '00000000-0000-4000-8000-000000000010', '00000000-0000-4000-8000-000000000011', 'Antojos', '10-15 min', 2),
  ('00000000-0000-4000-8000-000000000024', '00000000-0000-4000-8000-000000000010', '00000000-0000-4000-8000-000000000011', 'Bebidas', null, 3),
  ('00000000-0000-4000-8000-000000000025', '00000000-0000-4000-8000-000000000010', '00000000-0000-4000-8000-000000000011', 'Postres', null, 4)
on conflict do nothing;

insert into public.products (
  id, business_id, menu_id, section_id, name, description, price, old_price, image_url, badge,
  available, stock, prep_time, featured, variants, options, extras, position
)
values
  (
    '00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000010', '00000000-0000-4000-8000-000000000011', '00000000-0000-4000-8000-000000000021',
    'Hamburguesa clásica', 'Carne de res a la plancha, queso, lechuga, tomate y salsa de la casa.', 5.50, 6.50, '/demo/burgers.jpg', 'Popular',
    true, 30, '15 min', true,
    '[{"name":"Sencilla","price":5.5},{"name":"Doble","price":8}]'::jsonb,
    '[{"name":"Término de la carne","required":true,"choices":[{"name":"Bien cocida","price":0},{"name":"Al punto","price":0}]}]'::jsonb,
    '[{"name":"Queso extra","price":1},{"name":"Bacon","price":1.5},{"name":"Papas fritas","price":2}]'::jsonb,
    0
  ),
  (
    '00000000-0000-4000-8000-000000000032', '00000000-0000-4000-8000-000000000010', '00000000-0000-4000-8000-000000000011', '00000000-0000-4000-8000-000000000021',
    'Hamburguesa BBQ', 'Doble carne, queso cheddar, cebolla caramelizada y salsa BBQ ahumada.', 7.00, null, '/demo/burgers-2.jpg', null,
    true, null, null, true,
    '[]'::jsonb, '[]'::jsonb,
    '[{"name":"Queso extra","price":1},{"name":"Aro de cebolla","price":1.25}]'::jsonb,
    1
  ),
  (
    '00000000-0000-4000-8000-000000000033', '00000000-0000-4000-8000-000000000010', '00000000-0000-4000-8000-000000000011', '00000000-0000-4000-8000-000000000022',
    'Pizza margarita', 'Salsa de tomate, mozzarella fresca y albahaca.', 8.00, null, '/demo/pizza.jpg', null,
    true, null, null, true,
    '[{"name":"Mediana","price":8},{"name":"Familiar","price":12}]'::jsonb,
    '[]'::jsonb,
    '[{"name":"Extra queso","price":1.5},{"name":"Pepperoni","price":2}]'::jsonb,
    0
  ),
  (
    '00000000-0000-4000-8000-000000000034', '00000000-0000-4000-8000-000000000010', '00000000-0000-4000-8000-000000000011', '00000000-0000-4000-8000-000000000022',
    'Pizza de pepperoni', 'Pepperoni, mozzarella y orégano.', 9.50, null, '/demo/pizza-2.jpg', null,
    true, null, null, false,
    '[]'::jsonb, '[]'::jsonb, '[]'::jsonb,
    1
  ),
  (
    '00000000-0000-4000-8000-000000000035', '00000000-0000-4000-8000-000000000010', '00000000-0000-4000-8000-000000000011', '00000000-0000-4000-8000-000000000022',
    'Pasta alfredo', 'Fettuccini en salsa cremosa de parmesano con pollo a la plancha.', 7.50, null, '/demo/pasta.jpg', null,
    true, null, null, false,
    '[]'::jsonb, '[]'::jsonb, '[]'::jsonb,
    2
  ),
  (
    '00000000-0000-4000-8000-000000000036', '00000000-0000-4000-8000-000000000010', '00000000-0000-4000-8000-000000000011', '00000000-0000-4000-8000-000000000023',
    'Pollo crispy', 'Pechuga empanizada con papas fritas y salsa de la casa.', 6.50, null, '/demo/chicken.jpg', 'Nuevo',
    true, null, null, false,
    '[]'::jsonb,
    '[{"name":"Salsa","required":true,"choices":[{"name":"Ajo","price":0},{"name":"BBQ","price":0},{"name":"Picante","price":0}]}]'::jsonb,
    '[]'::jsonb,
    0
  ),
  (
    '00000000-0000-4000-8000-000000000037', '00000000-0000-4000-8000-000000000010', '00000000-0000-4000-8000-000000000011', '00000000-0000-4000-8000-000000000023',
    'Tacos de carne (3 uds)', 'Tortillas de maíz con carne desmechada, cilantro y cebolla.', 6.00, null, '/demo/tacos.jpg', null,
    true, null, null, false,
    '[]'::jsonb, '[]'::jsonb, '[]'::jsonb,
    1
  ),
  (
    '00000000-0000-4000-8000-000000000038', '00000000-0000-4000-8000-000000000010', '00000000-0000-4000-8000-000000000011', '00000000-0000-4000-8000-000000000023',
    'Empanadas de carne (3 uds)', 'Empanadas horneadas rellenas de carne molida y especias.', 3.50, null, '/demo/empanadas.jpg', null,
    true, null, null, false,
    '[]'::jsonb, '[]'::jsonb, '[]'::jsonb,
    2
  ),
  (
    '00000000-0000-4000-8000-000000000039', '00000000-0000-4000-8000-000000000010', '00000000-0000-4000-8000-000000000011', '00000000-0000-4000-8000-000000000023',
    'Ensalada césar', 'Lechuga romana, crutones, parmesano y aderezo césar.', 5.00, null, '/demo/salads.jpg', null,
    true, null, null, false,
    '[]'::jsonb, '[]'::jsonb, '[]'::jsonb,
    3
  ),
  (
    '00000000-0000-4000-8000-000000000040', '00000000-0000-4000-8000-000000000010', '00000000-0000-4000-8000-000000000011', '00000000-0000-4000-8000-000000000024',
    'Jugo natural', 'Recién exprimido, sin azúcar añadida.', 2.00, null, '/demo/juices.jpg', null,
    true, null, null, false,
    '[{"name":"Mango","price":2},{"name":"Piña","price":2},{"name":"Guayaba","price":2.5}]'::jsonb,
    '[]'::jsonb, '[]'::jsonb,
    0
  ),
  (
    '00000000-0000-4000-8000-000000000041', '00000000-0000-4000-8000-000000000010', '00000000-0000-4000-8000-000000000011', '00000000-0000-4000-8000-000000000024',
    'Refresco en lata', 'Bien frío. Consulta sabores disponibles.', 1.50, null, '/demo/drinks.jpg', null,
    true, null, null, false,
    '[]'::jsonb, '[]'::jsonb, '[]'::jsonb,
    1
  ),
  (
    '00000000-0000-4000-8000-000000000042', '00000000-0000-4000-8000-000000000010', '00000000-0000-4000-8000-000000000011', '00000000-0000-4000-8000-000000000024',
    'Café cubano', 'Espresso corto y dulce.', 1.25, null, '/demo/coffee.jpg', null,
    true, null, null, false,
    '[]'::jsonb, '[]'::jsonb, '[]'::jsonb,
    2
  ),
  (
    '00000000-0000-4000-8000-000000000043', '00000000-0000-4000-8000-000000000010', '00000000-0000-4000-8000-000000000011', '00000000-0000-4000-8000-000000000025',
    'Flan de la casa', 'Flan de vainilla con caramelo.', 2.75, null, '/demo/desserts.jpg', 'Casero',
    true, null, null, false,
    '[]'::jsonb, '[]'::jsonb, '[]'::jsonb,
    0
  )
on conflict do nothing;

-- ============================================================
-- 4. Cupón, zonas de envío y equipo
-- ============================================================
insert into public.coupons (id, business_id, code, type, value, max_uses, used_count, expires_at, active)
values (
  '00000000-0000-4000-8000-000000000051', '00000000-0000-4000-8000-000000000010',
  'BIENVENIDO', 'percentage', 10, null, 0, null, true
)
on conflict do nothing;

insert into public.shipping_zones (id, business_id, name, cost, min_order, is_active)
values
  ('00000000-0000-4000-8000-000000000061', '00000000-0000-4000-8000-000000000010', 'Centro', 2.00, 10.00, true),
  ('00000000-0000-4000-8000-000000000062', '00000000-0000-4000-8000-000000000010', 'Zona norte', 3.50, 15.00, true)
on conflict do nothing;

insert into public.staff_members (id, business_id, user_id, email, role, permissions)
values (
  '00000000-0000-4000-8000-000000000071', '00000000-0000-4000-8000-000000000010',
  null, 'encargado@saborcriollo.demo', 'manager', '{}'::jsonb
)
on conflict do nothing;

-- ============================================================
-- 5. Pedidos de ejemplo (para que el panel y las analíticas tengan datos)
-- ============================================================
insert into public.orders (
  id, business_id, menu_id, customer_name, customer_phone, customer_address, status,
  subtotal, discount, delivery_cost, total, currency, notes, created_at, updated_at
)
values
  (
    '00000000-0000-4000-8000-000000000081', '00000000-0000-4000-8000-000000000010', '00000000-0000-4000-8000-000000000011',
    'Laura Méndez', '+53 5555 0101', 'Calle 8 #45, Centro', 'pending',
    19.00, 1.90, 2.00, 19.10, 'USD', 'Tocar el timbre dos veces.',
    now() - interval '18 minutes', now() - interval '18 minutes'
  ),
  (
    '00000000-0000-4000-8000-000000000082', '00000000-0000-4000-8000-000000000010', '00000000-0000-4000-8000-000000000011',
    'Carlos Pérez', '+53 5555 0202', null, 'ready',
    15.50, 0, 0, 15.50, 'USD', null,
    now() - interval '26 hours', now() - interval '25 hours'
  )
on conflict do nothing;

insert into public.order_items (id, order_id, product_id, product_name, unit_price, quantity, notes, options, extras, subtotal)
values
  (
    '00000000-0000-4000-8000-000000000091', '00000000-0000-4000-8000-000000000081', '00000000-0000-4000-8000-000000000031',
    'Hamburguesa clásica', 6.50, 2, null,
    '[{"name":"Término de la carne: Bien cocida","price":0}]'::jsonb,
    '[{"name":"Queso extra","price":1}]'::jsonb,
    13.00
  ),
  (
    '00000000-0000-4000-8000-000000000092', '00000000-0000-4000-8000-000000000081', '00000000-0000-4000-8000-000000000040',
    'Jugo natural', 2.00, 3, null,
    '[]'::jsonb, '[]'::jsonb,
    6.00
  ),
  (
    '00000000-0000-4000-8000-000000000093', '00000000-0000-4000-8000-000000000082', '00000000-0000-4000-8000-000000000033',
    'Pizza margarita', 8.00, 1, null,
    '[]'::jsonb,
    '[{"name":"Extra queso","price":1.5}]'::jsonb,
    9.50
  ),
  (
    '00000000-0000-4000-8000-000000000094', '00000000-0000-4000-8000-000000000082', '00000000-0000-4000-8000-000000000037',
    'Tacos de carne (3 uds)', 6.00, 1, null,
    '[]'::jsonb, '[]'::jsonb,
    6.00
  )
on conflict do nothing;

-- ============================================================
-- 6. Analíticas de ejemplo (visitas de los últimos 14 días)
-- ============================================================
insert into public.analytics_events (business_id, event_name, payload, created_at)
select
  '00000000-0000-4000-8000-000000000010',
  'menu_view',
  '{"source":"seed"}'::jsonb,
  now() - (d || ' days')::interval - (i || ' minutes')::interval
from generate_series(0, 13) as d
cross join lateral generate_series(1, 8 + ((d * 7) % 11) + case when d < 3 then 6 else 0 end) as i;
