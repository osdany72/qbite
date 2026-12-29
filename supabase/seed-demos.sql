-- Qbite — 4 menús de ejemplo adicionales (además de Sabor Criollo /m/demo)
-- Taquería El Fuego (CDMX · brasas), Pizzería Bella Napoli (Buenos Aires · elegante),
-- Heladería Polar (Santiago · minimal) y Café Altura (Madrid · oscuro).
-- Generado desde lib/data/extra-demos.ts. Es idempotente: reemplaza sólo estos 4 negocios demo.
-- Ejecutar después de supabase/seed.sql (usa el mismo usuario demo como dueño).

begin;

-- Limpieza idempotente de estos 4 negocios (cascada a menús, productos, pedidos, cupones, zonas, analíticas)
delete from public.businesses where id in (
  '00000000-0000-4000-8000-000000000100',
  '00000000-0000-4000-8000-000000000200',
  '00000000-0000-4000-8000-000000000300',
  '00000000-0000-4000-8000-000000000400'
);

-- ============================================================
-- Taquería El Fuego — brasas · taqueria-el-fuego
-- ============================================================
insert into public.businesses (
  id, owner_id, name, slug, logo_url, theme, brand_color, timezone, primary_currency, secondary_enabled,
  secondary_currency, exchange_rate, whatsapp, phone, address, map_url, welcome_message,
  delivery_zone, delivery_cost, delivery_time, delivery_min, hours_enabled, open_time, close_time,
  plan, plan_billing, plan_expires_at, lifetime, published, created_at, updated_at
) values (
  '00000000-0000-4000-8000-000000000100', '00000000-0000-4000-8000-000000000001', 'Taquería El Fuego', 'taqueria-el-fuego', null, 'brasas', null, 'America/Mexico_City', 'USD', true,
  'MXN', 18.5, '525555550101', '+52 55 5555 0101', 'Av. Álvaro Obregón 128, Roma Norte, CDMX', 'https://maps.google.com/?q=Av+Alvaro+Obregon+128+Roma+Norte+CDMX', 'Tacos al pastor recién cortados, salsas de la casa y aguas frescas. Pide por WhatsApp y te avisamos cuando esté listo.',
  'Roma Norte, Condesa y Juárez', 1.5, '25-35 min', 8, false, '13:00', '23:30',
  'premium'::public.plan_type, 'once', null, true, true, '2026-01-15T12:00:00.000Z', '2026-01-15T12:00:00.000Z'
);

insert into public.menus (id, business_id, name, is_active, position, created_at) values
  ('00000000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-000000000100', 'Carta principal', true, 0, '2026-01-15T12:00:00.000Z');

insert into public.sections (id, business_id, menu_id, name, prep_time, position, created_at) values
  ('00000000-0000-4000-8000-000000000110', '00000000-0000-4000-8000-000000000100', '00000000-0000-4000-8000-000000000101', 'Para empezar', '5-8 min', 0, '2026-01-15T12:00:00.000Z'),
  ('00000000-0000-4000-8000-000000000111', '00000000-0000-4000-8000-000000000100', '00000000-0000-4000-8000-000000000101', 'Tacos al carbón', '10-15 min', 1, '2026-01-15T12:00:00.000Z'),
  ('00000000-0000-4000-8000-000000000112', '00000000-0000-4000-8000-000000000100', '00000000-0000-4000-8000-000000000101', 'Aguas y cocteles', null, 2, '2026-01-15T12:00:00.000Z'),
  ('00000000-0000-4000-8000-000000000113', '00000000-0000-4000-8000-000000000100', '00000000-0000-4000-8000-000000000101', 'Postres', null, 3, '2026-01-15T12:00:00.000Z')
;

insert into public.products (
  id, business_id, menu_id, section_id, name, description, price, old_price, image_url, badge,
  available, stock, prep_time, featured, variants, options, extras, position, created_at, updated_at
) values
  (
'00000000-0000-4000-8000-000000000120', '00000000-0000-4000-8000-000000000100', '00000000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-000000000110',
'Guacamole con totopos', 'Aguacate machacado al momento con jitomate, cebolla, cilantro y chile serrano. Con totopos de maíz.', 4.5, null, '/demo/guacamole.jpg', 'Popular',
true, null, '8 min', true,
'[]'::jsonb, '[{"name":"Nivel de picante","required":true,"choices":[{"name":"Suave","price":0},{"name":"Medio","price":0},{"name":"Fuego","price":0}]}]'::jsonb, '[{"name":"Totopos extra","price":1},{"name":"Queso fresco","price":1.25},{"name":"Chicharrón","price":1.5}]'::jsonb, 0, '2026-01-15T12:00:00.000Z', '2026-01-15T12:00:00.000Z'
  ),
  (
'00000000-0000-4000-8000-000000000121', '00000000-0000-4000-8000-000000000100', '00000000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-000000000110',
'Quesadilla de queso Oaxaca', 'Tortilla hecha a mano con queso Oaxaca derretido y pico de gallo.', 3.8, null, '/demo/quesadilla.jpg', null,
true, null, null, false,
'[]'::jsonb, '[{"name":"Tortilla","required":true,"choices":[{"name":"Maíz","price":0},{"name":"Harina","price":0}]}]'::jsonb, '[{"name":"Guacamole","price":1.25},{"name":"Pollo al pastor","price":1.8},{"name":"Queso extra","price":0.9}]'::jsonb, 1, '2026-01-15T12:00:00.000Z', '2026-01-15T12:00:00.000Z'
  ),
  (
'00000000-0000-4000-8000-000000000122', '00000000-0000-4000-8000-000000000100', '00000000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-000000000111',
'Tacos al pastor (3 pzas)', 'Cerdo adobado en trompo, piña asada, cebolla y cilantro en tortilla de maíz.', 4.2, null, '/demo/tacos-pastor.jpg', 'Popular',
true, null, '12 min', true,
'[]'::jsonb, '[{"name":"Preparación","required":true,"choices":[{"name":"Con todo","price":0},{"name":"Sin cebolla","price":0},{"name":"Sin cilantro","price":0}]}]'::jsonb, '[{"name":"Queso gratinado","price":0.75},{"name":"Guacamole","price":1},{"name":"Piña extra","price":0.5},{"name":"Doble tortilla","price":0.3}]'::jsonb, 0, '2026-01-15T12:00:00.000Z', '2026-01-15T12:00:00.000Z'
  ),
  (
'00000000-0000-4000-8000-000000000123', '00000000-0000-4000-8000-000000000100', '00000000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-000000000111',
'Tacos de arrachera (3 pzas)', 'Arrachera marinada a la parrilla, cebollitas asadas y salsa verde tatemada.', 5.9, 6.8, '/demo/tacos-arrachera.jpg', 'Oferta',
true, null, '15 min', true,
'[]'::jsonb, '[]'::jsonb, '[{"name":"Queso","price":0.75},{"name":"Guacamole","price":1},{"name":"Salsa extra","price":0.4}]'::jsonb, 1, '2026-01-15T12:00:00.000Z', '2026-01-15T12:00:00.000Z'
  ),
  (
'00000000-0000-4000-8000-000000000124', '00000000-0000-4000-8000-000000000100', '00000000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-000000000111',
'Tacos árabes (2 pzas)', 'Pan árabe tostado con carne al pastor, ensalada de col, crema y salsa roja.', 4.8, null, '/demo/empanadas.jpg', null,
true, null, null, false,
'[]'::jsonb, '[]'::jsonb, '[{"name":"Queso","price":0.75},{"name":"Aguacate","price":1}]'::jsonb, 2, '2026-01-15T12:00:00.000Z', '2026-01-15T12:00:00.000Z'
  ),
  (
'00000000-0000-4000-8000-000000000125', '00000000-0000-4000-8000-000000000100', '00000000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-000000000112',
'Aguas frescas del día', 'Jamaica, horchata o sandía. Preparadas en casa, sin conservadores.', 2.2, null, '/demo/juices.jpg', null,
true, null, null, false,
'[{"name":"Vaso 12 oz","price":2.2},{"name":"Medio litro","price":4},{"name":"Jarra 1 L","price":6}]'::jsonb, '[]'::jsonb, '[]'::jsonb, 0, '2026-01-15T12:00:00.000Z', '2026-01-15T12:00:00.000Z'
  ),
  (
'00000000-0000-4000-8000-000000000126', '00000000-0000-4000-8000-000000000100', '00000000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-000000000112',
'Margarita El Fuego', 'Tequila blanco, jugo de lima, triple seco y escarchado de chile piquín. Solo mayores de edad.', 5.8, null, '/demo/drinks.jpg', 'Coctelería',
true, null, null, false,
'[]'::jsonb, '[]'::jsonb, '[]'::jsonb, 1, '2026-01-15T12:00:00.000Z', '2026-01-15T12:00:00.000Z'
  ),
  (
'00000000-0000-4000-8000-000000000127', '00000000-0000-4000-8000-000000000100', '00000000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-000000000113',
'Churros con chocolate', 'Cuatro churros recién hechos con azúcar y canela, con chocolate caliente para mojar.', 3.5, 4.2, '/demo/churros.jpg', 'Oferta',
true, null, null, true,
'[]'::jsonb, '[]'::jsonb, '[{"name":"Helado de vainilla","price":1.2},{"name":"Cajeta","price":0.6}]'::jsonb, 0, '2026-01-15T12:00:00.000Z', '2026-01-15T12:00:00.000Z'
  ),
  (
'00000000-0000-4000-8000-000000000128', '00000000-0000-4000-8000-000000000100', '00000000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-000000000113',
'Brownie con helado', 'Brownie tibio de chocolate oscuro con helado de vainilla y caramelo.', 4.2, null, '/demo/desserts.jpg', null,
true, null, null, false,
'[]'::jsonb, '[]'::jsonb, '[]'::jsonb, 1, '2026-01-15T12:00:00.000Z', '2026-01-15T12:00:00.000Z'
  )
;

insert into public.coupons (id, business_id, code, type, value, max_uses, used_count, expires_at, active, created_at) values
  ('00000000-0000-4000-8000-000000000150', '00000000-0000-4000-8000-000000000100', 'FUEGO15', 'percentage'::public.coupon_type, 15, null, 0, null, true, '2026-01-15T12:00:00.000Z')
;

insert into public.shipping_zones (id, business_id, name, cost, min_order, is_active) values
  ('00000000-0000-4000-8000-000000000160', '00000000-0000-4000-8000-000000000100', 'Roma Norte y Condesa', 1.5, 8, true),
  ('00000000-0000-4000-8000-000000000161', '00000000-0000-4000-8000-000000000100', 'Juárez y Centro', 2.25, 12, true)
;

insert into public.staff_members (id, business_id, user_id, email, role, permissions, created_at) values
  ('00000000-0000-4000-8000-000000000170', '00000000-0000-4000-8000-000000000100', null, 'encargado@elfuego.demo', 'manager'::public.staff_role, '{}'::jsonb, '2026-01-15T12:00:00.000Z')
;

insert into public.orders (
  id, business_id, menu_id, customer_name, customer_phone, customer_address, status,
  subtotal, discount, delivery_cost, total, currency, notes, created_at, updated_at
) values
  ('00000000-0000-4000-8000-000000000180', '00000000-0000-4000-8000-000000000100', '00000000-0000-4000-8000-000000000101', 'Mariana López', '+52 55 5555 0188', 'Calle Orizaba 42, Roma Norte', 'pending'::public.order_status, 17.3, 0, 1.5, 18.8, 'USD', 'Salsa verde aparte, por favor.', now() - make_interval(mins => 22), now() - make_interval(mins => 14)),
  ('00000000-0000-4000-8000-000000000181', '00000000-0000-4000-8000-000000000100', '00000000-0000-4000-8000-000000000101', 'Diego Ramírez', '+52 55 5555 0162', null, 'ready'::public.order_status, 9.4, 0, 0, 9.4, 'USD', null, now() - make_interval(mins => 1560), now() - make_interval(mins => 1552))
;

insert into public.order_items (id, order_id, product_id, product_name, unit_price, quantity, notes, options, extras, subtotal) values
  ('00000000-0000-4000-8000-000000000190', '00000000-0000-4000-8000-000000000180', '00000000-0000-4000-8000-000000000122', 'Tacos al pastor (3 pzas)', 4.2, 2, null, '[]'::jsonb, '[]'::jsonb, 8.4),
  ('00000000-0000-4000-8000-000000000191', '00000000-0000-4000-8000-000000000180', '00000000-0000-4000-8000-000000000120', 'Guacamole con totopos', 4.5, 1, null, '[]'::jsonb, '[]'::jsonb, 4.5),
  ('00000000-0000-4000-8000-000000000192', '00000000-0000-4000-8000-000000000180', '00000000-0000-4000-8000-000000000125', 'Aguas frescas del día', 2.2, 2, null, '[]'::jsonb, '[]'::jsonb, 4.4),
  ('00000000-0000-4000-8000-000000000193', '00000000-0000-4000-8000-000000000181', '00000000-0000-4000-8000-000000000123', 'Tacos de arrachera (3 pzas)', 5.9, 1, null, '[]'::jsonb, '[]'::jsonb, 5.9),
  ('00000000-0000-4000-8000-000000000194', '00000000-0000-4000-8000-000000000181', '00000000-0000-4000-8000-000000000127', 'Churros con chocolate', 3.5, 1, null, '[]'::jsonb, '[]'::jsonb, 3.5)
;

insert into public.analytics_events (business_id, event_name, payload, created_at)
select
  '00000000-0000-4000-8000-000000000100',
  'menu_view',
  '{"source":"seed"}'::jsonb,
  now() - make_interval(days => d) - make_interval(mins => ((d * 43 + i * 17 + 29) % 720))
from generate_series(0, 13) as d
cross join lateral generate_series(1, 5 + ((d * 5 + 3) % 9) + case when d < 3 then 4 else 0 end) as i;

-- ============================================================
-- Pizzería Bella Napoli — elegante · pizzeria-bella-napoli
-- ============================================================
insert into public.businesses (
  id, owner_id, name, slug, logo_url, theme, brand_color, timezone, primary_currency, secondary_enabled,
  secondary_currency, exchange_rate, whatsapp, phone, address, map_url, welcome_message,
  delivery_zone, delivery_cost, delivery_time, delivery_min, hours_enabled, open_time, close_time,
  plan, plan_billing, plan_expires_at, lifetime, published, created_at, updated_at
) values (
  '00000000-0000-4000-8000-000000000200', '00000000-0000-4000-8000-000000000001', 'Pizzería Bella Napoli', 'pizzeria-bella-napoli', null, 'elegante', null, 'America/Argentina/Buenos_Aires', 'USD', false,
  'CUP', 1, '5491155550102', '+54 11 5555 0102', 'Av. Corrientes 1530, Buenos Aires', 'https://maps.google.com/?q=Av+Corrientes+1530+Buenos+Aires', 'Masa madre fermentada 48 horas y horno a la piedra. La pizza como en Nápoles, recién salida del horno a tu mesa.',
  'Palermo, Recoleta y Belgrano', 2.5, '35-45 min', 12, false, '19:00', '00:30',
  'premium'::public.plan_type, 'once', null, true, true, '2026-01-15T12:00:00.000Z', '2026-01-15T12:00:00.000Z'
);

insert into public.menus (id, business_id, name, is_active, position, created_at) values
  ('00000000-0000-4000-8000-000000000201', '00000000-0000-4000-8000-000000000200', 'Carta principal', true, 0, '2026-01-15T12:00:00.000Z');

insert into public.sections (id, business_id, menu_id, name, prep_time, position, created_at) values
  ('00000000-0000-4000-8000-000000000210', '00000000-0000-4000-8000-000000000200', '00000000-0000-4000-8000-000000000201', 'Para picar', '8-10 min', 0, '2026-01-15T12:00:00.000Z'),
  ('00000000-0000-4000-8000-000000000211', '00000000-0000-4000-8000-000000000200', '00000000-0000-4000-8000-000000000201', 'Pizzas a la piedra', '15-20 min', 1, '2026-01-15T12:00:00.000Z'),
  ('00000000-0000-4000-8000-000000000212', '00000000-0000-4000-8000-000000000200', '00000000-0000-4000-8000-000000000201', 'Pastas y lasañas', '18-22 min', 2, '2026-01-15T12:00:00.000Z'),
  ('00000000-0000-4000-8000-000000000213', '00000000-0000-4000-8000-000000000200', '00000000-0000-4000-8000-000000000201', 'Postres', null, 3, '2026-01-15T12:00:00.000Z'),
  ('00000000-0000-4000-8000-000000000214', '00000000-0000-4000-8000-000000000200', '00000000-0000-4000-8000-000000000201', 'Bebidas', null, 4, '2026-01-15T12:00:00.000Z')
;

insert into public.products (
  id, business_id, menu_id, section_id, name, description, price, old_price, image_url, badge,
  available, stock, prep_time, featured, variants, options, extras, position, created_at, updated_at
) values
  (
'00000000-0000-4000-8000-000000000220', '00000000-0000-4000-8000-000000000200', '00000000-0000-4000-8000-000000000201', '00000000-0000-4000-8000-000000000210',
'Bruschettas rústicas (4 uds)', 'Pan de campo tostado con tomate, rúcula, jamón crudo y aceite de oliva.', 4.8, null, '/demo/bruschetta.jpg', null,
true, null, '8 min', false,
'[]'::jsonb, '[]'::jsonb, '[{"name":"Parmesano","price":0.8}]'::jsonb, 0, '2026-01-15T12:00:00.000Z', '2026-01-15T12:00:00.000Z'
  ),
  (
'00000000-0000-4000-8000-000000000221', '00000000-0000-4000-8000-000000000200', '00000000-0000-4000-8000-000000000201', '00000000-0000-4000-8000-000000000211',
'Pizza margarita', 'Salsa de tomate San Marzano, muzzarella fresca, albahaca y aceite de oliva.', 9.5, 11, '/demo/pizza.jpg', 'Popular',
true, null, '18 min', true,
'[{"name":"Mediana","price":9.5},{"name":"Familiar","price":13.5}]'::jsonb, '[{"name":"Masa","required":true,"choices":[{"name":"Clásica","price":0},{"name":"Integral","price":0},{"name":"Sin gluten","price":1.5}]}]'::jsonb, '[{"name":"Muzzarella extra","price":1.5},{"name":"Pepperoni","price":2},{"name":"Albahaca fresca","price":0.5}]'::jsonb, 0, '2026-01-15T12:00:00.000Z', '2026-01-15T12:00:00.000Z'
  ),
  (
'00000000-0000-4000-8000-000000000222', '00000000-0000-4000-8000-000000000200', '00000000-0000-4000-8000-000000000201', '00000000-0000-4000-8000-000000000211',
'Pizza de pepperoni', 'Muzzarella, pepperoni artesanal y orégano.', 11, null, '/demo/pizza-pepperoni.jpg', null,
true, null, null, true,
'[{"name":"Mediana","price":11},{"name":"Familiar","price":15.5}]'::jsonb, '[]'::jsonb, '[{"name":"Muzzarella extra","price":1.5},{"name":"Aceitunas verdes","price":0.9}]'::jsonb, 1, '2026-01-15T12:00:00.000Z', '2026-01-15T12:00:00.000Z'
  ),
  (
'00000000-0000-4000-8000-000000000223', '00000000-0000-4000-8000-000000000200', '00000000-0000-4000-8000-000000000201', '00000000-0000-4000-8000-000000000211',
'Pizza cuatro quesos', 'Muzzarella, gorgonzola, parmesano y fontina sobre masa fina.', 12.5, null, '/demo/pizza-cuatro-quesos.jpg', 'Nuevo',
true, null, null, true,
'[]'::jsonb, '[]'::jsonb, '[{"name":"Parmesano extra","price":1.2},{"name":"Miel de abeja","price":0.8}]'::jsonb, 2, '2026-01-15T12:00:00.000Z', '2026-01-15T12:00:00.000Z'
  ),
  (
'00000000-0000-4000-8000-000000000224', '00000000-0000-4000-8000-000000000200', '00000000-0000-4000-8000-000000000201', '00000000-0000-4000-8000-000000000211',
'Pizza rúcula y parmesano', 'Muzzarella, rúcula fresca, tomates cherry y lascas de parmesano.', 12.2, null, '/demo/pizza-napolitana.jpg', null,
true, null, null, false,
'[]'::jsonb, '[]'::jsonb, '[]'::jsonb, 3, '2026-01-15T12:00:00.000Z', '2026-01-15T12:00:00.000Z'
  ),
  (
'00000000-0000-4000-8000-000000000225', '00000000-0000-4000-8000-000000000200', '00000000-0000-4000-8000-000000000201', '00000000-0000-4000-8000-000000000211',
'Pizza hawaiana', 'Muzzarella, jamón cocido, piña asada y pollo a la plancha.', 11.2, null, '/demo/pizza-2.jpg', null,
true, null, null, false,
'[]'::jsonb, '[]'::jsonb, '[]'::jsonb, 4, '2026-01-15T12:00:00.000Z', '2026-01-15T12:00:00.000Z'
  ),
  (
'00000000-0000-4000-8000-000000000226', '00000000-0000-4000-8000-000000000200', '00000000-0000-4000-8000-000000000201', '00000000-0000-4000-8000-000000000212',
'Lasaña de la nonna', 'Capas de pasta fresca, ragú de carne cocido a fuego lento, bechamel y parmesano gratinado.', 10.5, null, '/demo/lasana.jpg', 'Casero',
true, null, '20 min', true,
'[]'::jsonb, '[]'::jsonb, '[]'::jsonb, 0, '2026-01-15T12:00:00.000Z', '2026-01-15T12:00:00.000Z'
  ),
  (
'00000000-0000-4000-8000-000000000227', '00000000-0000-4000-8000-000000000200', '00000000-0000-4000-8000-000000000201', '00000000-0000-4000-8000-000000000212',
'Fusilli al pesto', 'Pesto genovés de albahaca, piñones y parmesano con tomates cherry.', 8.9, null, '/demo/pasta.jpg', null,
true, null, null, false,
'[]'::jsonb, '[]'::jsonb, '[]'::jsonb, 1, '2026-01-15T12:00:00.000Z', '2026-01-15T12:00:00.000Z'
  ),
  (
'00000000-0000-4000-8000-000000000228', '00000000-0000-4000-8000-000000000200', '00000000-0000-4000-8000-000000000201', '00000000-0000-4000-8000-000000000213',
'Tiramisú de la casa', 'Bizcocho borracho en café, crema de mascarpone y cacao amargo.', 4.8, null, '/demo/tiramisu.jpg', null,
true, null, null, true,
'[]'::jsonb, '[]'::jsonb, '[]'::jsonb, 0, '2026-01-15T12:00:00.000Z', '2026-01-15T12:00:00.000Z'
  ),
  (
'00000000-0000-4000-8000-000000000229', '00000000-0000-4000-8000-000000000200', '00000000-0000-4000-8000-000000000201', '00000000-0000-4000-8000-000000000214',
'Limonada de la casa', 'Limones exprimidos al momento, agua con gas y un toque de menta.', 2.8, null, '/demo/limonada.jpg', null,
true, null, null, false,
'[{"name":"Vaso","price":2.8},{"name":"Jarra","price":7.5}]'::jsonb, '[]'::jsonb, '[]'::jsonb, 0, '2026-01-15T12:00:00.000Z', '2026-01-15T12:00:00.000Z'
  )
;

insert into public.coupons (id, business_id, code, type, value, max_uses, used_count, expires_at, active, created_at) values
  ('00000000-0000-4000-8000-000000000250', '00000000-0000-4000-8000-000000000200', 'NAPOLI10', 'percentage'::public.coupon_type, 10, null, 0, null, true, '2026-01-15T12:00:00.000Z')
;

insert into public.shipping_zones (id, business_id, name, cost, min_order, is_active) values
  ('00000000-0000-4000-8000-000000000260', '00000000-0000-4000-8000-000000000200', 'Palermo', 2.5, 15, true),
  ('00000000-0000-4000-8000-000000000261', '00000000-0000-4000-8000-000000000200', 'Recoleta', 3, 18, true),
  ('00000000-0000-4000-8000-000000000262', '00000000-0000-4000-8000-000000000200', 'Belgrano', 3.5, 20, true)
;

insert into public.staff_members (id, business_id, user_id, email, role, permissions, created_at) values
  ('00000000-0000-4000-8000-000000000270', '00000000-0000-4000-8000-000000000200', null, 'encargado@bellanapoli.demo', 'manager'::public.staff_role, '{}'::jsonb, '2026-01-15T12:00:00.000Z')
;

insert into public.orders (
  id, business_id, menu_id, customer_name, customer_phone, customer_address, status,
  subtotal, discount, delivery_cost, total, currency, notes, created_at, updated_at
) values
  ('00000000-0000-4000-8000-000000000280', '00000000-0000-4000-8000-000000000200', '00000000-0000-4000-8000-000000000201', 'Sofía Fernández', '+54 11 5555 0144', 'Av. Santa Fe 1890, Palermo', 'pending'::public.order_status, 26.3, 0, 2.5, 28.8, 'USD', 'Sin orégano en la margarita.', now() - make_interval(mins => 17), now() - make_interval(mins => 9)),
  ('00000000-0000-4000-8000-000000000281', '00000000-0000-4000-8000-000000000200', '00000000-0000-4000-8000-000000000201', 'Mateo Álvarez', '+54 11 5555 0163', null, 'ready'::public.order_status, 12.3, 0, 0, 12.3, 'USD', null, now() - make_interval(mins => 1500), now() - make_interval(mins => 1492))
;

insert into public.order_items (id, order_id, product_id, product_name, unit_price, quantity, notes, options, extras, subtotal) values
  ('00000000-0000-4000-8000-000000000290', '00000000-0000-4000-8000-000000000280', '00000000-0000-4000-8000-000000000222', 'Pizza de pepperoni', 11, 1, null, '[]'::jsonb, '[]'::jsonb, 11),
  ('00000000-0000-4000-8000-000000000291', '00000000-0000-4000-8000-000000000280', '00000000-0000-4000-8000-000000000226', 'Lasaña de la nonna', 10.5, 1, null, '[]'::jsonb, '[]'::jsonb, 10.5),
  ('00000000-0000-4000-8000-000000000292', '00000000-0000-4000-8000-000000000280', '00000000-0000-4000-8000-000000000228', 'Tiramisú de la casa', 4.8, 1, null, '[]'::jsonb, '[]'::jsonb, 4.8),
  ('00000000-0000-4000-8000-000000000293', '00000000-0000-4000-8000-000000000281', '00000000-0000-4000-8000-000000000221', 'Pizza margarita', 9.5, 1, null, '[]'::jsonb, '[]'::jsonb, 9.5),
  ('00000000-0000-4000-8000-000000000294', '00000000-0000-4000-8000-000000000281', '00000000-0000-4000-8000-000000000229', 'Limonada de la casa', 2.8, 1, null, '[]'::jsonb, '[]'::jsonb, 2.8)
;

insert into public.analytics_events (business_id, event_name, payload, created_at)
select
  '00000000-0000-4000-8000-000000000200',
  'menu_view',
  '{"source":"seed"}'::jsonb,
  now() - make_interval(days => d) - make_interval(mins => ((d * 43 + i * 17 + 58) % 720))
from generate_series(0, 13) as d
cross join lateral generate_series(1, 5 + ((d * 5 + 6) % 9) + case when d < 3 then 4 else 0 end) as i;

-- ============================================================
-- Heladería Polar — minimal · heladeria-polar
-- ============================================================
insert into public.businesses (
  id, owner_id, name, slug, logo_url, theme, brand_color, timezone, primary_currency, secondary_enabled,
  secondary_currency, exchange_rate, whatsapp, phone, address, map_url, welcome_message,
  delivery_zone, delivery_cost, delivery_time, delivery_min, hours_enabled, open_time, close_time,
  plan, plan_billing, plan_expires_at, lifetime, published, created_at, updated_at
) values (
  '00000000-0000-4000-8000-000000000300', '00000000-0000-4000-8000-000000000001', 'Heladería Polar', 'heladeria-polar', null, 'minimal', '#C2255C', 'America/Santiago', 'USD', true,
  'CLP', 950, '56955550103', '+56 9 5555 0103', 'Av. Providencia 2120, Santiago', 'https://maps.google.com/?q=Av+Providencia+2120+Santiago', 'Helados artesanales batidos cada mañana con fruta de temporada. Elige tus sabores y te lo llevamos bien frío.',
  'Providencia, Ñuñoa y Las Condes', 2, '20-30 min', 8, false, '12:00', '22:00',
  'premium'::public.plan_type, 'once', null, true, true, '2026-01-15T12:00:00.000Z', '2026-01-15T12:00:00.000Z'
);

insert into public.menus (id, business_id, name, is_active, position, created_at) values
  ('00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000300', 'Carta principal', true, 0, '2026-01-15T12:00:00.000Z');

insert into public.sections (id, business_id, menu_id, name, prep_time, position, created_at) values
  ('00000000-0000-4000-8000-000000000310', '00000000-0000-4000-8000-000000000300', '00000000-0000-4000-8000-000000000301', 'Helados artesanales', '5-8 min', 0, '2026-01-15T12:00:00.000Z'),
  ('00000000-0000-4000-8000-000000000311', '00000000-0000-4000-8000-000000000300', '00000000-0000-4000-8000-000000000301', 'Malteadas', '5 min', 1, '2026-01-15T12:00:00.000Z'),
  ('00000000-0000-4000-8000-000000000312', '00000000-0000-4000-8000-000000000300', '00000000-0000-4000-8000-000000000301', 'Para endulzar', null, 2, '2026-01-15T12:00:00.000Z')
;

insert into public.products (
  id, business_id, menu_id, section_id, name, description, price, old_price, image_url, badge,
  available, stock, prep_time, featured, variants, options, extras, position, created_at, updated_at
) values
  (
'00000000-0000-4000-8000-000000000320', '00000000-0000-4000-8000-000000000300', '00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000310',
'Cono artesanal', 'Una o dos bolas de helado artesanal en cono de barquillo. Pregunta por los sabores del día.', 3.5, null, '/demo/helado-cono.jpg', 'Popular',
true, null, '3 min', true,
'[{"name":"Una bola","price":3.5},{"name":"Dos bolas","price":4.8}]'::jsonb, '[{"name":"Sabor principal","required":true,"choices":[{"name":"Chocolate 70%","price":0},{"name":"Vainilla de Madagascar","price":0},{"name":"Frutilla de la casa","price":0},{"name":"Dulce de leche","price":0},{"name":"Limón de Pica","price":0},{"name":"Pistacho","price":0.8}]}]'::jsonb, '[{"name":"Salsa de chocolate","price":0.6},{"name":"Maní tostado","price":0.5},{"name":"Barquillo extra","price":0.4}]'::jsonb, 0, '2026-01-15T12:00:00.000Z', '2026-01-15T12:00:00.000Z'
  ),
  (
'00000000-0000-4000-8000-000000000321', '00000000-0000-4000-8000-000000000300', '00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000310',
'Copa Polar', 'Tres bolas a elección con crema batida, frutillas frescas, plátano y salsa de chocolate.', 5.9, 6.9, '/demo/helado-copa.jpg', 'Oferta',
true, null, null, true,
'[]'::jsonb, '[]'::jsonb, '[{"name":"Salsa de chocolate","price":0.6},{"name":"Maní tostado","price":0.5},{"name":"Galleta extra","price":0.4}]'::jsonb, 1, '2026-01-15T12:00:00.000Z', '2026-01-15T12:00:00.000Z'
  ),
  (
'00000000-0000-4000-8000-000000000322', '00000000-0000-4000-8000-000000000300', '00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000310',
'Sundae de cookies', 'Helado de vainilla y chocolate, salsa de fudge, galletas trituradas y crema batida.', 5.5, null, '/demo/helado-sundae.jpg', null,
true, null, null, false,
'[]'::jsonb, '[]'::jsonb, '[{"name":"Salsa extra","price":0.5}]'::jsonb, 2, '2026-01-15T12:00:00.000Z', '2026-01-15T12:00:00.000Z'
  ),
  (
'00000000-0000-4000-8000-000000000323', '00000000-0000-4000-8000-000000000300', '00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000311',
'Malteada de cookies', 'Helado artesanal de vainilla, galletas trituradas, leche fría y crema batida.', 4.9, null, '/demo/malteada-cookies.jpg', null,
true, null, '5 min', true,
'[]'::jsonb, '[]'::jsonb, '[{"name":"Crema extra","price":0.5},{"name":"Shot de espresso","price":0.9}]'::jsonb, 0, '2026-01-15T12:00:00.000Z', '2026-01-15T12:00:00.000Z'
  ),
  (
'00000000-0000-4000-8000-000000000324', '00000000-0000-4000-8000-000000000300', '00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000311',
'Malteada de frutilla', 'Frutillas naturales, helado de crema y leche. Sin saborizantes artificiales.', 4.9, null, '/demo/malteada-frutilla.jpg', null,
true, null, null, false,
'[]'::jsonb, '[]'::jsonb, '[{"name":"Crema extra","price":0.5}]'::jsonb, 1, '2026-01-15T12:00:00.000Z', '2026-01-15T12:00:00.000Z'
  ),
  (
'00000000-0000-4000-8000-000000000325', '00000000-0000-4000-8000-000000000300', '00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000312',
'Brownie tibio con helado', 'Brownie de chocolate recién horneado con una bola de helado de vainilla y caramelo.', 5.5, null, '/demo/desserts.jpg', 'Popular',
true, null, null, true,
'[]'::jsonb, '[]'::jsonb, '[]'::jsonb, 0, '2026-01-15T12:00:00.000Z', '2026-01-15T12:00:00.000Z'
  )
;

insert into public.coupons (id, business_id, code, type, value, max_uses, used_count, expires_at, active, created_at) values
  ('00000000-0000-4000-8000-000000000350', '00000000-0000-4000-8000-000000000300', 'POLAR15', 'percentage'::public.coupon_type, 15, null, 0, null, true, '2026-01-15T12:00:00.000Z')
;

insert into public.shipping_zones (id, business_id, name, cost, min_order, is_active) values
  ('00000000-0000-4000-8000-000000000360', '00000000-0000-4000-8000-000000000300', 'Providencia y Ñuñoa', 2, 10, true),
  ('00000000-0000-4000-8000-000000000361', '00000000-0000-4000-8000-000000000300', 'Las Condes', 2.8, 14, true)
;

insert into public.staff_members (id, business_id, user_id, email, role, permissions, created_at) values
  ('00000000-0000-4000-8000-000000000370', '00000000-0000-4000-8000-000000000300', null, 'encargado@heladeriapolar.demo', 'manager'::public.staff_role, '{}'::jsonb, '2026-01-15T12:00:00.000Z')
;

insert into public.orders (
  id, business_id, menu_id, customer_name, customer_phone, customer_address, status,
  subtotal, discount, delivery_cost, total, currency, notes, created_at, updated_at
) values
  ('00000000-0000-4000-8000-000000000380', '00000000-0000-4000-8000-000000000300', '00000000-0000-4000-8000-000000000301', 'Camila Rojas', '+56 9 5555 0177', 'Av. Los Leones 1200, Providencia', 'pending'::public.order_status, 11.9, 0, 2, 13.9, 'USD', 'Pasar antes de las 20:00.', now() - make_interval(mins => 14), now() - make_interval(mins => 6)),
  ('00000000-0000-4000-8000-000000000381', '00000000-0000-4000-8000-000000000300', '00000000-0000-4000-8000-000000000301', 'Tomás Silva', '+56 9 5555 0192', null, 'ready'::public.order_status, 11.4, 0, 0, 11.4, 'USD', null, now() - make_interval(mins => 1680), now() - make_interval(mins => 1672))
;

insert into public.order_items (id, order_id, product_id, product_name, unit_price, quantity, notes, options, extras, subtotal) values
  ('00000000-0000-4000-8000-000000000390', '00000000-0000-4000-8000-000000000380', '00000000-0000-4000-8000-000000000320', 'Cono artesanal', 3.5, 2, null, '[]'::jsonb, '[]'::jsonb, 7),
  ('00000000-0000-4000-8000-000000000391', '00000000-0000-4000-8000-000000000380', '00000000-0000-4000-8000-000000000323', 'Malteada de cookies', 4.9, 1, null, '[]'::jsonb, '[]'::jsonb, 4.9),
  ('00000000-0000-4000-8000-000000000392', '00000000-0000-4000-8000-000000000381', '00000000-0000-4000-8000-000000000321', 'Copa Polar', 5.9, 1, null, '[]'::jsonb, '[]'::jsonb, 5.9),
  ('00000000-0000-4000-8000-000000000393', '00000000-0000-4000-8000-000000000381', '00000000-0000-4000-8000-000000000325', 'Brownie tibio con helado', 5.5, 1, null, '[]'::jsonb, '[]'::jsonb, 5.5)
;

insert into public.analytics_events (business_id, event_name, payload, created_at)
select
  '00000000-0000-4000-8000-000000000300',
  'menu_view',
  '{"source":"seed"}'::jsonb,
  now() - make_interval(days => d) - make_interval(mins => ((d * 43 + i * 17 + 87) % 720))
from generate_series(0, 13) as d
cross join lateral generate_series(1, 5 + ((d * 5 + 9) % 9) + case when d < 3 then 4 else 0 end) as i;

-- ============================================================
-- Café Altura — oscuro · cafe-altura
-- ============================================================
insert into public.businesses (
  id, owner_id, name, slug, logo_url, theme, brand_color, timezone, primary_currency, secondary_enabled,
  secondary_currency, exchange_rate, whatsapp, phone, address, map_url, welcome_message,
  delivery_zone, delivery_cost, delivery_time, delivery_min, hours_enabled, open_time, close_time,
  plan, plan_billing, plan_expires_at, lifetime, published, created_at, updated_at
) values (
  '00000000-0000-4000-8000-000000000400', '00000000-0000-4000-8000-000000000001', 'Café Altura', 'cafe-altura', null, 'oscuro', null, 'Europe/Madrid', 'USD', true,
  'EUR', 0.92, '34655550104', '+34 655 55 01 04', 'Calle de Fuencarral 45, Malasaña, Madrid', 'https://maps.google.com/?q=Calle+de+Fuencarral+45+Madrid', 'Café de especialidad tostado en casa, brunch hasta las 13:00 y repostería del día. Pide para llevar o recoger en barra.',
  'Malasaña, Chueca y Chamberí', 1.8, '15-25 min', 6, false, '08:00', '20:00',
  'premium'::public.plan_type, 'once', null, true, true, '2026-01-15T12:00:00.000Z', '2026-01-15T12:00:00.000Z'
);

insert into public.menus (id, business_id, name, is_active, position, created_at) values
  ('00000000-0000-4000-8000-000000000401', '00000000-0000-4000-8000-000000000400', 'Carta principal', true, 0, '2026-01-15T12:00:00.000Z');

insert into public.sections (id, business_id, menu_id, name, prep_time, position, created_at) values
  ('00000000-0000-4000-8000-000000000410', '00000000-0000-4000-8000-000000000400', '00000000-0000-4000-8000-000000000401', 'Café de especialidad', '3-5 min', 0, '2026-01-15T12:00:00.000Z'),
  ('00000000-0000-4000-8000-000000000411', '00000000-0000-4000-8000-000000000400', '00000000-0000-4000-8000-000000000401', 'Brunch y tostadas', '8-12 min', 1, '2026-01-15T12:00:00.000Z'),
  ('00000000-0000-4000-8000-000000000412', '00000000-0000-4000-8000-000000000400', '00000000-0000-4000-8000-000000000401', 'Repostería', null, 2, '2026-01-15T12:00:00.000Z')
;

insert into public.products (
  id, business_id, menu_id, section_id, name, description, price, old_price, image_url, badge,
  available, stock, prep_time, featured, variants, options, extras, position, created_at, updated_at
) values
  (
'00000000-0000-4000-8000-000000000420', '00000000-0000-4000-8000-000000000400', '00000000-0000-4000-8000-000000000401', '00000000-0000-4000-8000-000000000410',
'Cappuccino', 'Espresso doble con leche emulsionada y una capa densa de espuma.', 3.2, null, '/demo/cafe-cappuccino.jpg', 'Popular',
true, null, '4 min', true,
'[{"name":"Clásico","price":3.2},{"name":"Grande","price":3.8}]'::jsonb, '[{"name":"Tipo de leche","required":true,"choices":[{"name":"Entera","price":0},{"name":"Deslactosada","price":0},{"name":"Avena","price":0.4},{"name":"Almendra","price":0.4}]}]'::jsonb, '[]'::jsonb, 0, '2026-01-15T12:00:00.000Z', '2026-01-15T12:00:00.000Z'
  ),
  (
'00000000-0000-4000-8000-000000000421', '00000000-0000-4000-8000-000000000400', '00000000-0000-4000-8000-000000000401', '00000000-0000-4000-8000-000000000410',
'Espresso doble', 'Mezcla de la casa con notas de cacao, avellana y caramelo.', 2.4, null, '/demo/cafe-espresso.jpg', null,
true, null, null, false,
'[]'::jsonb, '[]'::jsonb, '[]'::jsonb, 1, '2026-01-15T12:00:00.000Z', '2026-01-15T12:00:00.000Z'
  ),
  (
'00000000-0000-4000-8000-000000000422', '00000000-0000-4000-8000-000000000400', '00000000-0000-4000-8000-000000000401', '00000000-0000-4000-8000-000000000410',
'Latte de vainilla', 'Espresso, leche texturizada y sirope de vainilla de Madagascar.', 3.8, null, '/demo/cafe-latte.jpg', null,
true, null, null, false,
'[]'::jsonb, '[{"name":"Tipo de leche","required":true,"choices":[{"name":"Entera","price":0},{"name":"Deslactosada","price":0},{"name":"Avena","price":0.4},{"name":"Almendra","price":0.4}]}]'::jsonb, '[{"name":"Sirope extra","price":0.5},{"name":"Crema batida","price":0.5}]'::jsonb, 2, '2026-01-15T12:00:00.000Z', '2026-01-15T12:00:00.000Z'
  ),
  (
'00000000-0000-4000-8000-000000000423', '00000000-0000-4000-8000-000000000400', '00000000-0000-4000-8000-000000000401', '00000000-0000-4000-8000-000000000410',
'Cold brew', 'Café de Etiopía extraído en frío durante 16 horas. Suave, dulce y sin amargor.', 4.2, null, '/demo/cafe-cold-brew.jpg', 'Nuevo',
true, null, null, true,
'[]'::jsonb, '[]'::jsonb, '[]'::jsonb, 3, '2026-01-15T12:00:00.000Z', '2026-01-15T12:00:00.000Z'
  ),
  (
'00000000-0000-4000-8000-000000000424', '00000000-0000-4000-8000-000000000400', '00000000-0000-4000-8000-000000000401', '00000000-0000-4000-8000-000000000410',
'Matcha latte helado', 'Matcha ceremonial batido a mano con leche fría y un toque de vainilla.', 4, null, '/demo/cafe-matcha.jpg', null,
true, null, null, false,
'[]'::jsonb, '[{"name":"Tipo de leche","required":true,"choices":[{"name":"Entera","price":0},{"name":"Avena","price":0.4},{"name":"Almendra","price":0.4}]}]'::jsonb, '[]'::jsonb, 4, '2026-01-15T12:00:00.000Z', '2026-01-15T12:00:00.000Z'
  ),
  (
'00000000-0000-4000-8000-000000000425', '00000000-0000-4000-8000-000000000400', '00000000-0000-4000-8000-000000000401', '00000000-0000-4000-8000-000000000411',
'Tostada de huevo y tomate asado', 'Pan de masa madre, huevo a la plancha, tomate asado y aceite de oliva virgen extra.', 6.9, null, '/demo/breakfast.jpg', null,
true, null, '10 min', true,
'[]'::jsonb, '[]'::jsonb, '[{"name":"Aguacate","price":1.5},{"name":"Pavo","price":1.2}]'::jsonb, 0, '2026-01-15T12:00:00.000Z', '2026-01-15T12:00:00.000Z'
  ),
  (
'00000000-0000-4000-8000-000000000426', '00000000-0000-4000-8000-000000000400', '00000000-0000-4000-8000-000000000401', '00000000-0000-4000-8000-000000000411',
'Sándwich tostado de pollo', 'Pan de molde dorado a la plancha con pollo, queso y salsa de la casa. Con alioli y mostaza.', 6.5, null, '/demo/sandwiches.jpg', null,
true, null, '8 min', false,
'[]'::jsonb, '[]'::jsonb, '[{"name":"Papas rústicas","price":2}]'::jsonb, 1, '2026-01-15T12:00:00.000Z', '2026-01-15T12:00:00.000Z'
  ),
  (
'00000000-0000-4000-8000-000000000427', '00000000-0000-4000-8000-000000000400', '00000000-0000-4000-8000-000000000401', '00000000-0000-4000-8000-000000000412',
'Croissant de mantequilla', 'Hojaldrado fuera, tierno por dentro. Horneado cada mañana.', 2.8, null, '/demo/cafe-croissant.jpg', null,
true, null, null, false,
'[]'::jsonb, '[]'::jsonb, '[{"name":"Mermelada casera","price":0.6},{"name":"Jamón y queso","price":1.4}]'::jsonb, 0, '2026-01-15T12:00:00.000Z', '2026-01-15T12:00:00.000Z'
  ),
  (
'00000000-0000-4000-8000-000000000428', '00000000-0000-4000-8000-000000000400', '00000000-0000-4000-8000-000000000401', '00000000-0000-4000-8000-000000000412',
'Cheesecake de arándanos', 'Base de galleta, crema de queso y compota de arándanos.', 5.2, null, '/demo/cafe-cheesecake.jpg', 'Popular',
true, null, null, true,
'[]'::jsonb, '[]'::jsonb, '[]'::jsonb, 1, '2026-01-15T12:00:00.000Z', '2026-01-15T12:00:00.000Z'
  ),
  (
'00000000-0000-4000-8000-000000000429', '00000000-0000-4000-8000-000000000400', '00000000-0000-4000-8000-000000000401', '00000000-0000-4000-8000-000000000412',
'Brownie de chocolate', 'Brownie denso con nueces tostadas y sal marina.', 4.2, 4.8, '/demo/desserts.jpg', 'Oferta',
true, null, null, false,
'[]'::jsonb, '[]'::jsonb, '[]'::jsonb, 2, '2026-01-15T12:00:00.000Z', '2026-01-15T12:00:00.000Z'
  )
;

insert into public.coupons (id, business_id, code, type, value, max_uses, used_count, expires_at, active, created_at) values
  ('00000000-0000-4000-8000-000000000450', '00000000-0000-4000-8000-000000000400', 'ALTURA10', 'percentage'::public.coupon_type, 10, null, 0, null, true, '2026-01-15T12:00:00.000Z')
;

insert into public.shipping_zones (id, business_id, name, cost, min_order, is_active) values
  ('00000000-0000-4000-8000-000000000460', '00000000-0000-4000-8000-000000000400', 'Malasaña y Chueca', 1.8, 8, true),
  ('00000000-0000-4000-8000-000000000461', '00000000-0000-4000-8000-000000000400', 'Chamberí', 2.2, 10, true)
;

insert into public.staff_members (id, business_id, user_id, email, role, permissions, created_at) values
  ('00000000-0000-4000-8000-000000000470', '00000000-0000-4000-8000-000000000400', null, 'encargado@cafealtura.demo', 'manager'::public.staff_role, '{}'::jsonb, '2026-01-15T12:00:00.000Z')
;

insert into public.orders (
  id, business_id, menu_id, customer_name, customer_phone, customer_address, status,
  subtotal, discount, delivery_cost, total, currency, notes, created_at, updated_at
) values
  ('00000000-0000-4000-8000-000000000480', '00000000-0000-4000-8000-000000000400', '00000000-0000-4000-8000-000000000401', 'Lucía García', '+34 655 55 0199', 'Calle del Pez 12, Malasaña', 'pending'::public.order_status, 10.1, 0, 1.8, 11.9, 'USD', 'Cappuccino con leche de avena.', now() - make_interval(mins => 19), now() - make_interval(mins => 11)),
  ('00000000-0000-4000-8000-000000000481', '00000000-0000-4000-8000-000000000400', '00000000-0000-4000-8000-000000000401', 'Javier Martín', '+34 655 55 0174', null, 'ready'::public.order_status, 14.6, 0, 0, 14.6, 'USD', null, now() - make_interval(mins => 1620), now() - make_interval(mins => 1612))
;

insert into public.order_items (id, order_id, product_id, product_name, unit_price, quantity, notes, options, extras, subtotal) values
  ('00000000-0000-4000-8000-000000000490', '00000000-0000-4000-8000-000000000480', '00000000-0000-4000-8000-000000000420', 'Cappuccino', 3.2, 1, null, '[]'::jsonb, '[]'::jsonb, 3.2),
  ('00000000-0000-4000-8000-000000000491', '00000000-0000-4000-8000-000000000480', '00000000-0000-4000-8000-000000000425', 'Tostada de huevo y tomate asado', 6.9, 1, null, '[]'::jsonb, '[]'::jsonb, 6.9),
  ('00000000-0000-4000-8000-000000000492', '00000000-0000-4000-8000-000000000481', '00000000-0000-4000-8000-000000000423', 'Cold brew', 4.2, 1, null, '[]'::jsonb, '[]'::jsonb, 4.2),
  ('00000000-0000-4000-8000-000000000493', '00000000-0000-4000-8000-000000000481', '00000000-0000-4000-8000-000000000428', 'Cheesecake de arándanos', 5.2, 2, null, '[]'::jsonb, '[]'::jsonb, 10.4)
;

insert into public.analytics_events (business_id, event_name, payload, created_at)
select
  '00000000-0000-4000-8000-000000000400',
  'menu_view',
  '{"source":"seed"}'::jsonb,
  now() - make_interval(days => d) - make_interval(mins => ((d * 43 + i * 17 + 116) % 720))
from generate_series(0, 13) as d
cross join lateral generate_series(1, 5 + ((d * 5 + 12) % 9) + case when d < 3 then 4 else 0 end) as i;

commit;
