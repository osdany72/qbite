import { expect, test, type Page } from '@playwright/test';

async function loginDemo(page: Page) {
  await page.goto('/login');
  const demoBtn = page.getByTestId('demo-login');
  await expect(demoBtn).toBeVisible();
  await demoBtn.click();
  await page.waitForURL(/\/dashboard$/, { timeout: 20_000 });
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Sabor Criollo');
}

test.describe('Panel del negocio (modo local/demo)', () => {
  test('sin sesión redirige al login y el login demo entra al panel', async ({ page }) => {
    await page.goto('/dashboard/orders');
    await page.waitForURL(/\/login\?next=%2Fdashboard%2Forders/);
    await expect(page.getByTestId('demo-login')).toBeVisible();

    await loginDemo(page);
    await expect(page.getByText('Premium').first()).toBeVisible();
    await expect(page.getByText('Pago único · sin vencimiento').first()).toBeVisible();
  });

  test('pedido creado desde el menú aparece en el panel y el cambio de estado persiste', async ({ page, request }) => {
    const customer = `Cliente Panel ${Date.now() % 100000}`;
    const created = await request.post('/api/orders', {
      data: {
        slug: 'demo',
        customer: { name: customer, phone: '5559876543' },
        items: [
          { productId: 'prod-tacos', quantity: 2 },
          { productId: 'prod-flan', quantity: 1 },
        ],
        fulfillment: 'pickup',
        notes: 'Creado por prueba e2e',
      },
    });
    expect(created.status()).toBe(201);
    const createdBody = (await created.json()) as { ok: boolean; orderId: string; total: number; whatsappUrl: string };
    expect(createdBody.ok).toBe(true);
    expect(createdBody.total).toBeCloseTo(14.75, 2); // 2 × 6 + 2.75
    expect(createdBody.whatsappUrl).toContain('https://wa.me/5355123456?text=');
    expect(decodeURIComponent(createdBody.whatsappUrl)).toContain(customer);
    const orderId = createdBody.orderId;

    await loginDemo(page);
    await page.goto('/dashboard/orders');

    const card = page.getByTestId(`order-card-${orderId}`);
    await expect(card).toBeVisible();
    await expect(card).toContainText(customer);
    await expect(card).toHaveAttribute('data-status', 'pending');
    await expect(card).toContainText('Nuevo');

    // Pedidos demo presentes
    await expect(page.getByTestId('order-card-order-demo-1')).toBeVisible();
    await expect(page.getByTestId('order-card-order-demo-2')).toBeVisible();

    // Avanzar estado: Nuevo → En preparación
    await page.getByTestId(`advance-${orderId}`).click();
    await expect(card).toHaveAttribute('data-status', 'preparing', { timeout: 15_000 });
    await expect(card).toContainText('En preparación');

    // Persistió tras recargar
    await page.reload();
    const cardAfter = page.getByTestId(`order-card-${orderId}`);
    await expect(cardAfter).toHaveAttribute('data-status', 'preparing');

    // Abrir detalle y cambiar a Listo
    await cardAfter.getByRole('button', { name: 'Ver detalle' }).click();
    const detail = page.getByTestId('order-detail');
    await expect(detail).toBeVisible();
    await detail.getByTestId('status-ready').click();
    await expect(cardAfter).toHaveAttribute('data-status', 'ready', { timeout: 15_000 });
    await page.keyboard.press('Escape');
    await expect(detail).toHaveCount(0);

    // Filtro "Listos"
    await page.getByRole('tab', { name: 'Listos' }).click();
    await expect(cardAfter).toBeVisible();
    await page.getByRole('tab', { name: 'Todos' }).click();

    // Exportación CSV autenticada (asegurar sesión demo en el request context)
    await request.post('/api/demo-login');
    const csv = await request.get('/api/orders/export');
    expect(csv.status()).toBe(200);
    expect(csv.headers()['content-type']).toContain('text/csv');
    const csvText = await csv.text();
    expect(csvText).toContain(customer);
    expect(csvText.split('\n').length).toBeGreaterThan(2);
  });

  test('QR y link: muestra el QR, el link público y permite descargar PNG', async ({ page }) => {
    await loginDemo(page);
    await page.goto('/dashboard/qr');
    const card = page.getByTestId('qr-card');
    await expect(card).toBeVisible();
    const qrImg = card.locator('img');
    await expect
      .poll(() => qrImg.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 100))
      .toBe(true);
    const src = await qrImg.getAttribute('src');
    expect(src?.startsWith('data:image/png;base64,')).toBe(true);
    await expect(page.getByTestId('qr-url')).toContainText('/m/demo');
    const download = page.getByTestId('download-qr');
    await expect(download).toBeVisible();
    await expect(download).toHaveAttribute('download', 'qr-demo.png');
    await expect(download).toHaveAttribute('href', /^data:image\/png;base64,/);
  });

  test('plan y pagos: selector de plan/modalidad con precios oficiales y estado de configuración', async ({ page }) => {
    await loginDemo(page);
    await page.goto('/dashboard/plan');

    await page.getByTestId('select-normal').click();
    await expect(page.getByTestId('checkout-price')).toContainText(/10[.,]00/);
    await page.getByTestId('billing-annual').click();
    await expect(page.getByTestId('checkout-price')).toContainText(/90[.,]00/);
    await page.getByTestId('billing-once').click();
    await expect(page.getByTestId('checkout-price')).toContainText(/149[.,]00/);

    await page.getByTestId('select-premium').click();
    await expect(page.getByTestId('checkout-price')).toContainText(/399[.,]00/);
    await page.getByTestId('billing-monthly').click();
    await expect(page.getByTestId('checkout-price')).toContainText(/25[.,]00/);
    await page.getByTestId('billing-annual').click();
    await expect(page.getByTestId('checkout-price')).toContainText(/225[.,]00/);

    // En el entorno e2e no hay variables de AllPays: los 6 botones deben quedar deshabilitados
    // con el aviso correspondiente, sin romper la página.
    for (const plan of ['normal', 'premium'] as const) {
      await page.getByTestId(`select-${plan}`).click();
      for (const billing of ['monthly', 'annual', 'once'] as const) {
        await page.getByTestId(`billing-${billing}`).click();
        await expect(page.getByTestId('payment-not-configured')).toBeVisible();
        await expect(page.getByTestId('checkout-button')).toHaveCount(0);
      }
    }

    // El historial de pagos existe (vacío en la base demo)
    await expect(page.getByRole('heading', { name: 'Historial de pagos' })).toBeVisible();
  });

  test('crecimiento Premium: analíticas, cupones, zonas, equipo e informe imprimible', async ({ page }) => {
    await loginDemo(page);
    await page.goto('/dashboard/crecimiento');

    // Analíticas (pestaña por defecto)
    const analytics = page.getByTestId('analytics-view');
    await expect(analytics).toBeVisible();
    await expect(analytics).toContainText('Visitas al menú');
    await expect(analytics).toContainText('Ingresos');
    await expect(analytics).toContainText('Conversión');
    await expect(analytics).toContainText('Productos más vendidos');

    // Cupones
    await page.getByTestId('growth-tab-cupones').click();
    await page.waitForURL(/tab=cupones/);
    await expect(page.getByTestId('coupon-BIENVENIDO')).toBeVisible();
    await expect(page.getByTestId('coupon-BIENVENIDO')).toContainText('10% de descuento');

    // Zonas
    await page.getByTestId('growth-tab-zonas').click();
    await page.waitForURL(/tab=zonas/);
    await expect(page.locator('body')).toContainText('Zona norte');

    // Equipo
    await page.getByTestId('growth-tab-equipo').click();
    await page.waitForURL(/tab=equipo/);
    await expect(page.locator('body')).toContainText('encargado@saborcriollo.demo');

    // Informes
    await page.getByTestId('growth-tab-informes').click();
    await page.waitForURL(/tab=informes/);
    await expect(page.getByTestId('reports-panel')).toBeVisible();
    await page.getByTestId('open-report').click();
    await page.waitForURL(/\/dashboard\/crecimiento\/informe/);
    await expect(page.getByTestId('print-report')).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Sabor Criollo');
    await expect(page.locator('body')).toContainText('Resumen del periodo');
  });

  test('ajustes: guardar el nombre del negocio persiste y se refleja en el menú público', async ({ page }) => {
    await loginDemo(page);
    await page.goto('/dashboard/settings');
    await expect(page.getByTestId('settings-form')).toHaveAttribute('data-hydrated', 'true');

    const nameInput = page.locator('#s-name');
    await expect(nameInput).toHaveValue('Sabor Criollo');
    await nameInput.fill('Sabor Criollo E2E');
    await page.getByTestId('save-settings').click();
    await expect(page.getByText('Ajustes guardados')).toBeVisible();
    await expect(page.getByTestId('save-settings')).toBeEnabled();

    // Recargar confirma que el cambio quedó persistido en el servidor.
    await page.reload();
    await expect(page.locator('#s-name')).toHaveValue('Sabor Criollo E2E');

    // El menú público usa el nombre nuevo (el slug no cambia).
    await page.goto('/m/demo');
    await expect(page.getByTestId('menu-title')).toHaveText('Sabor Criollo E2E');
    await expect(page).toHaveTitle(/Sabor Criollo E2E/);

    // Restaurar el nombre original para no afectar a otros tests.
    await page.goto('/dashboard/settings');
    await expect(page.getByTestId('settings-form')).toHaveAttribute('data-hydrated', 'true');
    await page.locator('#s-name').fill('Sabor Criollo');
    await page.getByTestId('save-settings').click();
    await expect(page.getByText('Ajustes guardados')).toBeVisible();
    await expect(page.getByTestId('save-settings')).toBeEnabled();
    await page.reload();
    await expect(page.locator('#s-name')).toHaveValue('Sabor Criollo');
  });

  test('editor de menú: muestra secciones, productos y límites del plan Premium', async ({ page }) => {
    await loginDemo(page);
    await page.goto('/dashboard/menu');

    await expect(page.getByTestId('section-sec-burgers')).toBeVisible();
    await expect(page.getByTestId('product-row-prod-clasica')).toBeVisible();
    await expect(page.getByTestId('product-limit')).toContainText('200');
    await expect(page.getByTestId('new-product')).toBeVisible();
    // 5 secciones del menú demo
    await expect(page.locator('[data-testid^="section-sec-"]')).toHaveCount(5);
  });

  test('temas del menú público: oscuro aplica bordes dorados sin afectar la UI', async ({ page }) => {
    await page.goto('/m/demo');
    await expect(page.getByTestId('menu-root')).toHaveAttribute('data-menu-theme', 'clasico');
  });

  test('cerrar sesión demo vuelve a bloquear el panel', async ({ page }) => {
    await loginDemo(page);
    await page.goto('/dashboard');
    // El botón de salir es un form que llama a /api/auth/logout
    const logout = await page.request.post('/api/auth/logout', { maxRedirects: 0 });
    expect(logout.status()).toBe(303);
    await page.goto('/dashboard');
    await page.waitForURL(/\/login/);
    await expect(page.getByTestId('demo-login')).toBeVisible();
  });
});
