import { expect, test } from '@playwright/test';

test.describe('Landing pública', () => {
  test('muestra el hero, capturas reales y los precios oficiales en las tres modalidades', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    const res = await page.goto('/');
    expect(res?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Tu menú digital');

    // Capturas reales (no placeholders): ambas imágenes cargan correctamente.
    const heroImg = page.locator('img[src="/screenshots/menu-demo-mobile.png"]');
    const dashImg = page.locator('img[src="/screenshots/dashboard-desktop.png"]');
    await heroImg.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await expect
      .poll(() => heroImg.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0), { timeout: 15_000 })
      .toBe(true);
    await dashImg.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await expect
      .poll(() => dashImg.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0), { timeout: 15_000 })
      .toBe(true);

    // Precios oficiales: mensual (por defecto)
    const normal = page.getByTestId('plan-card-normal');
    const premium = page.getByTestId('plan-card-premium');
    await expect(page.getByTestId('price-free')).toHaveText('$0');
    await expect(normal.getByTestId('price-normal')).toHaveText('$10');
    await expect(premium.getByTestId('price-premium')).toHaveText('$25');

    // Anual
    await page.getByRole('tab', { name: /Anual/ }).click();
    await expect(normal.getByTestId('price-normal')).toHaveText('$90');
    await expect(premium.getByTestId('price-premium')).toHaveText('$225');

    // Pago único (de por vida)
    await page.getByRole('tab', { name: 'Pago único' }).click();
    await expect(normal.getByTestId('price-normal')).toHaveText('$149');
    await expect(premium.getByTestId('price-premium')).toHaveText('$399');

    // Sin textos prohibidos ni pruebas falsas
    const text = (await page.locator('body').innerText()).toLowerCase();
    for (const banned of [
      'localhost',
      'lorem',
      'próximamente',
      'proximamente',
      'coming soon',
      '+500 clientes',
      'inglés',
      'testimonio',
      'reseña',
    ]) {
      expect(text, `no debe aparecer "${banned}" en la landing`).not.toContain(banned);
    }

    // Botones principales con área táctil >= 44px
    const cta = page.getByRole('link', { name: /Crear mi menú gratis/ }).first();
    const box = await cta.boundingBox();
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
    const toggleBox = await page.getByTestId('theme-toggle').boundingBox();
    expect(toggleBox?.height ?? 0).toBeGreaterThanOrEqual(44);
    expect(toggleBox?.width ?? 0).toBeGreaterThanOrEqual(44);

    expect(pageErrors).toEqual([]);
  });

  test('enlaces públicos, legales, manifest e iconos PWA responden correctamente', async ({ request }) => {
    for (const path of ['/m/demo', '/login', '/legal/terminos', '/legal/privacidad', '/onboarding']) {
      const r = await request.get(path, { maxRedirects: 0 });
      // /onboarding redirige a /login sin sesión; el resto debe responder 200.
      if (path === '/onboarding') expect([200, 307, 302]).toContain(r.status());
      else expect(r.status(), path).toBe(200);
    }

    const manifestRes = await request.get('/manifest.webmanifest');
    expect(manifestRes.status()).toBe(200);
    const manifest = (await manifestRes.json()) as {
      name: string;
      start_url: string;
      display: string;
      icons: Array<{ src: string; sizes: string; purpose?: string }>;
    };
    expect(manifest.name).toContain('Qbite');
    expect(manifest.display).toBe('standalone');
    expect(manifest.icons.length).toBeGreaterThanOrEqual(3);
    for (const icon of manifest.icons) {
      const r = await request.get(icon.src);
      expect(r.status(), icon.src).toBe(200);
      expect(r.headers()['content-type']).toContain('image/png');
    }
    expect(manifest.icons.some((i) => i.purpose === 'maskable')).toBe(true);
  });

  test('el tema oscuro de la interfaz persiste y no cambia el tema del menú público', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => window.localStorage.setItem('qbite_ui_theme', 'light'));
    await page.reload();

    const html = page.locator('html');
    await expect(html).not.toHaveClass(/\bdark\b/);

    await page.getByTestId('theme-toggle').click();
    await expect(html).toHaveClass(/\bdark\b/);
    await expect(page.getByTestId('theme-toggle')).toHaveAttribute('aria-label', 'Cambiar a tema claro');

    await page.reload();
    await expect(html).toHaveClass(/\bdark\b/);
    expect(await page.evaluate(() => window.localStorage.getItem('qbite_ui_theme'))).toBe('dark');

    // El menú público (negocio demo, tema "clasico" claro) no se vuelve oscuro aunque la UI esté en oscuro.
    await page.goto('/m/demo');
    await expect(html).toHaveClass(/\bdark\b/);
    const menu = page.getByTestId('menu-root');
    await expect(menu).toHaveAttribute('data-menu-theme', 'clasico');
    const bg = await menu.evaluate((el) => getComputedStyle(el).backgroundColor);
    const [r, g, b] = (bg.match(/\d+/g) ?? ['0', '0', '0']).map(Number);
    const luminance = 0.299 * r + 0.587 * g + 0.114 * b;
    expect(luminance, `fondo del menú (${bg}) debe seguir siendo claro`).toBeGreaterThan(180);

    // Y la preferencia de la UI sigue guardada en la clave independiente.
    expect(await page.evaluate(() => window.localStorage.getItem('qbite_ui_theme'))).toBe('dark');
  });
});
