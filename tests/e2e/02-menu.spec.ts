import { expect, test, type Page } from '@playwright/test';

async function openDemoMenu(page: Page) {
  await page.goto('/m/demo');
  await expect(page.getByTestId('menu-root')).toBeVisible();
  await expect(page.getByTestId('menu-title')).toHaveText('Sabor Criollo');
}

test.describe('Menú público /m/demo', () => {
  test('flujo completo: producto simple + producto con variantes/opciones/extras + cupón + pedido por WhatsApp', async ({
    page,
    request,
  }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await openDemoMenu(page);

    // Negocio demo Premium: abierto, sin marca de agua, con "Lo más pedido" y secciones.
    await expect(page.getByTestId('open-badge')).toContainText('Abierto ahora');
    await expect(page.getByTestId('qbite-watermark')).toHaveCount(0);
    await expect(page.getByTestId('featured-rail')).toBeVisible();
    await expect(page.getByTestId('featured-prod-clasica')).toBeVisible();
    await expect(page.getByTestId('section-sec-burgers')).toBeVisible();
    await expect(page.getByTestId('section-sec-pizzas')).toBeVisible();
    // No debe existir la antigua pestaña "Datos" ni "Fotos del local".
    const bodyText = await page.locator('body').innerText();
    expect(bodyText).not.toContain('Fotos del local');
    expect(bodyText).not.toContain('reseñas');

    // 1) Producto simple: se agrega directo al carrito.
    await page.getByTestId('add-product-prod-refresco').click();
    await expect(page.getByTestId('cart-bar')).toBeVisible();
    await expect(page.getByTestId('cart-count')).toHaveText('1');

    // 2) Producto con variantes + opción obligatoria + extras.
    await page.getByTestId('add-product-prod-clasica').click();
    const modal = page.getByTestId('product-modal');
    await expect(modal).toBeVisible();
    const addBtn = modal.getByTestId('modal-add');
    // La variante inicial (Sencilla) viene preseleccionada, pero falta la opción obligatoria.
    await expect(addBtn).toBeDisabled();
    await expect(addBtn).toContainText('Término de la carne');

    await modal.getByTestId('variant-Doble').check();
    await expect(addBtn).toBeDisabled();
    await modal.getByTestId('option-Término de la carne-Al punto').check();
    await expect(addBtn).toBeEnabled();
    // Doble ($8) + opción sin costo; todavía sin extra.
    await expect(addBtn).toContainText('8');
    await modal.getByTestId('extra-Queso extra').check();
    // Doble ($8) + Queso extra ($1) = $9
    await expect(addBtn).toContainText('9');

    await addBtn.click();
    await expect(modal).toHaveCount(0);
    await expect(page.getByTestId('cart-count')).toHaveText('2');

    // 3) Carrito: recogida en el local + cupón BIENVENIDO (10%).
    await page.getByTestId('cart-bar').click();
    const drawer = page.getByTestId('cart-drawer');
    await expect(drawer).toBeVisible();
    await expect(drawer.getByTestId('cart-lines')).toContainText('Hamburguesa clásica');
    await expect(drawer.getByTestId('cart-lines')).toContainText('Refresco');

    await drawer.getByTestId('fulfillment-pickup').click();

    await drawer.getByTestId('checkout-coupon').fill('bienvenido');
    await drawer.getByTestId('apply-coupon').click();
    await expect(drawer.getByTestId('summary-discount')).toBeVisible();
    await expect(drawer.getByTestId('summary-discount')).toContainText('BIENVENIDO');
    // Subtotal 1.50 + 9.00 = 10.50; 10% = 1.05; total = 9.45
    await expect(drawer.getByTestId('summary-total')).toContainText(/9[.,]45/);

    await drawer.getByTestId('checkout-name').fill('Ana Pérez E2E');
    await drawer.getByTestId('checkout-phone').fill('5551234567');
    await drawer.getByTestId('checkout-notes').fill('Pedido de prueba automatizado');

    await drawer.getByTestId('checkout-submit').click();

    // 4) Éxito: pedido guardado + link wa.me con mensaje estructurado.
    const success = page.getByTestId('order-success');
    await expect(success).toBeVisible({ timeout: 15_000 });
    const wa = success.getByTestId('whatsapp-link');
    await expect(wa).toBeVisible();
    const href = await wa.getAttribute('href');
    expect(href).toBeTruthy();
    const url = new URL(href!);
    expect(url.origin + url.pathname).toBe('https://wa.me/5355123456');
    // Quitamos los asteriscos de formato de WhatsApp para comprobar el texto plano.
    const text = (url.searchParams.get('text') ?? '').replace(/\*/g, '');
    expect(text).toContain('Nuevo pedido');
    expect(text).toContain('Sabor Criollo');
    expect(text).toContain('Ana Pérez E2E');
    expect(text).toContain('5551234567');
    expect(text).toContain('Recoger en el local');
    expect(text).toContain('Hamburguesa clásica (Doble)');
    expect(text).toContain('Término de la carne: Al punto');
    expect(text).toContain('Extra: Queso extra (+$1.00)');
    expect(text).toContain('Refresco en lata');
    expect(text).toContain('BIENVENIDO');
    expect(text).toContain('Subtotal: $10.50');
    expect(text).toContain('-$1.05');
    expect(text).toContain('Total: $9.45');
    expect(text).toContain('Pedido de prueba automatizado');

    // 5) El pedido quedó persistido en el servidor (visible en la API del panel con sesión demo).
    const login = await request.post('/api/demo-login');
    expect(login.status()).toBe(200);
    const list = await request.get('/api/orders');
    expect(list.status()).toBe(200);
    const data = (await list.json()) as { ok: boolean; orders: Array<{ id: string; customer_name: string; total: number; status: string; items: Array<{ product_name: string; quantity: number }> }> };
    const saved = data.orders.find((o) => o.customer_name === 'Ana Pérez E2E');
    expect(saved, 'el pedido debe estar guardado en el store').toBeTruthy();
    expect(saved!.status).toBe('pending');
    expect(Number(saved!.total)).toBeCloseTo(9.45, 2);
    expect(saved!.items.map((i) => `${i.quantity}x ${i.product_name}`)).toEqual(
      expect.arrayContaining(['1x Hamburguesa clásica', '1x Refresco en lata'])
    );
    // El shortId del modal coincide con el id real.
    const shortId = saved!.id.replace(/-/g, '').slice(0, 6).toUpperCase();
    await expect(success).toContainText(`#${shortId}`);

    await success.getByTestId('success-close').click();
    await expect(success).toHaveCount(0);
    expect(pageErrors).toEqual([]);
  });

  test('delivery con zona Premium: exige zona y dirección, aplica costo de zona y mínimo', async ({ page }) => {
    await openDemoMenu(page);

    // 2x Hamburguesa clásica Doble + Queso extra = $18 (supera el mínimo de Zona norte: $15)
    await page.getByTestId('add-product-prod-clasica').click();
    const modal = page.getByTestId('product-modal');
    await modal.getByTestId('variant-Doble').check();
    await modal.getByTestId('option-Término de la carne-Al punto').check();
    await modal.getByTestId('extra-Queso extra').check();
    await modal.getByRole('button', { name: 'Agregar una unidad' }).click();
    await expect(modal.getByTestId('modal-qty')).toHaveText('2');
    await expect(modal.getByTestId('modal-add')).toContainText('18');
    await modal.getByTestId('modal-add').click();

    await page.getByTestId('cart-bar').click();
    const drawer = page.getByTestId('cart-drawer');
    await expect(drawer).toBeVisible();

    await drawer.getByTestId('fulfillment-delivery').click();
    const submit = drawer.getByTestId('checkout-submit');

    // Sin zona seleccionada no se puede enviar.
    await expect(submit).toBeDisabled();
    await drawer.getByTestId('checkout-zone').selectOption('zone-norte');

    // Con Zona norte: subtotal $18 + envío $3.50 = $21.50
    await expect(drawer.getByTestId('summary-total')).toContainText(/21[.,]50/);

    // Cupón 10% sobre subtotal ($1.80) → total $19.70
    await drawer.getByTestId('checkout-coupon').fill('BIENVENIDO');
    await drawer.getByTestId('apply-coupon').click();
    await expect(drawer.getByTestId('summary-total')).toContainText(/19[.,]70/);

    await drawer.getByTestId('checkout-name').fill('Luis Delivery E2E');
    await drawer.getByTestId('checkout-phone').fill('5550001111');
    // Sin dirección: la validación del cliente muestra el error y no llama al servidor.
    await submit.click();
    await expect(drawer.getByTestId('checkout-error')).toContainText('dirección');

    await drawer.getByTestId('checkout-address').fill('Calle 8 #45, Zona norte');
    // Pedido programado (Premium): el campo existe.
    await expect(drawer.getByTestId('checkout-scheduled')).toBeVisible();

    await submit.click();
    const success = page.getByTestId('order-success');
    await expect(success).toBeVisible({ timeout: 15_000 });
    const href = await success.getByTestId('whatsapp-link').getAttribute('href');
    const text = (new URL(href!).searchParams.get('text') ?? '').replace(/\*/g, '');
    expect(text).toContain('Delivery');
    expect(text).toContain('Zona: Zona norte');
    expect(text).toContain('Dirección: Calle 8 #45, Zona norte');
    expect(text).toContain('Envío: $3.50');
    expect(text).toContain('Total: $19.70');
  });

  test('producto con opción obligatoria de un solo grupo (Pollo crispy) y persistencia del carrito', async ({ page }) => {
    await openDemoMenu(page);

    await page.getByTestId('add-product-prod-pollo').click();
    const modal = page.getByTestId('product-modal');
    await expect(modal).toBeVisible();
    const addBtn = modal.getByTestId('modal-add');
    // "Salsa" es obligatoria con 3 opciones → no hay elección inicial.
    await expect(addBtn).toBeDisabled();
    await modal.getByTestId('option-Salsa-BBQ').check();
    await expect(addBtn).toBeEnabled();
    await addBtn.click();
    await expect(modal).toHaveCount(0);

    await expect(page.getByTestId('cart-count')).toHaveText('1');
    // El carrito persiste en localStorage tras recargar.
    await page.reload();
    await expect(page.getByTestId('menu-root')).toBeVisible();
    await expect(page.getByTestId('cart-bar')).toBeVisible();
    await expect(page.getByTestId('cart-count')).toHaveText('1');

    // Quitar el artículo vacía el carrito.
    await page.getByTestId('cart-bar').click();
    await page.getByRole('button', { name: 'Quitar Pollo crispy' }).click();
    await expect(page.getByTestId('cart-drawer')).toHaveCount(0);
    await expect(page.getByTestId('cart-bar')).toHaveCount(0);
  });

  test('slug inexistente devuelve 404 con página amigable', async ({ page }) => {
    const res = await page.goto('/m/negocio-que-no-existe-xyz');
    expect(res?.status()).toBe(404);
    await expect(page.locator('body')).toContainText(/no encontramos/i);
  });
});
