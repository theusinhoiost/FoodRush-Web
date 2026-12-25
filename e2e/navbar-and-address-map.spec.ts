import { test, expect, Page } from '@playwright/test';
import { setupApiMocks } from './helpers/api-mock';

async function login(page: Page): Promise<void> {
  await setupApiMocks(page);
  await page.goto('/login');
  await page.fill('#email', 'entregador@foodrush.com');
  await page.fill('#password', '123456');
  await page.getByRole('button', { name: 'Entrar na Plataforma' }).click();
  await expect(page).toHaveURL(/\/entregas/);
}

test.describe('Painel de notificações', () => {
  for (const viewport of [
    { width: 390, height: 844 },
    { width: 768, height: 1024 },
    { width: 1280, height: 800 },
  ]) {
    test(`não cobre a navegação em ${viewport.width}px e fecha com Esc ou clique fora`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await login(page);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width);
      const logout = (await page.getByRole('button', { name: 'Sair' }).boundingBox())!;
      expect(logout.x + logout.width).toBeLessThanOrEqual(viewport.width);
      const bell = page.getByRole('button', { name: 'Notificações' });
      const panel = page.getByRole('region', { name: 'Painel de notificações' });

      await bell.click();
      await expect(panel).toBeVisible();
      const header = (await page.locator('header').boundingBox())!;
      const box = (await panel.boundingBox())!;
      expect(box.y).toBeGreaterThanOrEqual(header.y + header.height - 1);
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);

      await page.keyboard.press('Escape');
      await expect(panel).toHaveCount(0);
      await expect(bell).toBeFocused();

      await bell.click();
      await page.locator('footer').click();
      await expect(panel).toHaveCount(0);

      await bell.click();
      await page.locator('header a[href="/orders"]:visible').click();
      await expect(page).toHaveURL(/\/orders/);
      await expect(panel).toHaveCount(0);
    });
  }
});

test.describe('Mapa do endereço no perfil', () => {
  test('mostra o mapa, avisa quando falta dado e quando a busca falha', async ({ page }) => {
    await login(page);
    await page.route('https://www.openstreetmap.org/**', (route) =>
      route.fulfill({ contentType: 'text/html', body: '<p>mapa</p>' })
    );
    await page.goto('/profile');
    const button = page.getByRole('button', { name: 'Ver no mapa' });
    const map = page.getByTestId('address-map');
    const cep = page.locator('input[formcontrolname="cep"]').first();
    await expect(cep).toHaveValue(/\d/);

    await button.click();
    await expect(map).toHaveAttribute('src', /openstreetmap\.org\/export\/embed\.html\?bbox=.*marker=-23\.564886%2C-46\.651918/);

    await expect(page.getByRole('link', { name: 'Google Maps' }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'OpenStreetMap' })).toHaveCount(0);

    await cep.fill('');
    await button.click();
    await expect(page.getByRole('alert')).toContainText('Preencha o CEP e o número');
    await expect(map).toHaveCount(0);

    // CEP novo no modo "só CEP" não pode levar junto a rua do endereço antigo
    await cep.fill('13400-183');
    const previewed = page.waitForRequest('**/api/v1/addresses/geocode');
    await button.click();
    expect((await previewed).postDataJSON()).toEqual({ cep: '13400-183', number: '1000', complement: 'Apto 101' });
    await expect(map).toBeVisible();
    const saved = page.waitForRequest((request) => request.method() === 'PATCH');
    await page.getByRole('button', { name: 'Salvar Dados do Perfil' }).click();
    expect((await saved).postDataJSON().address).toEqual({ cep: '13400-183', number: '1000', complement: 'Apto 101' });

    await cep.fill('00000-000');
    await page.route('**/api/v1/addresses/geocode', (route) =>
      route.fulfill({ status: 422, contentType: 'application/json', body: '{"detail":"CEP não encontrado."}' })
    );
    await button.click();
    await expect(page.getByRole('alert')).toContainText('CEP não encontrado.');
  });
});

test.describe('Menu por perfil', () => {
  for (const email of ['cliente', 'restaurante', 'entregador', 'admin']) {
    test(`${email}: nada cortado em tablet e desktop, e o avatar abre o perfil`, async ({ page }) => {
      await setupApiMocks(page);
      await page.goto('/login');
      await page.fill('#email', `${email}@foodrush.com`);
      await page.fill('#password', '123456');
      await page.getByRole('button', { name: 'Entrar na Plataforma' }).click();
      await expect(page).not.toHaveURL(/\/login/);
      if (email === 'cliente') {
        await page.goto('/restaurants/rest-001');
        const dish = page.locator('[hlmCard]').filter({ hasText: 'Batata Rústica com Alecrim' }).first();
        await dish.getByRole('button', { name: 'Adicionar' }).click();
        await page.getByRole('button', { name: /Confirmar e Adicionar à Sacola/i }).click();
        await expect(page.locator('header a[href="/restaurants/rest-001"]')).toBeVisible();
      }
      for (const width of [768, 1024, 1280]) {
        await page.setViewportSize({ width, height: 800 });
        const nav = (await page.locator('header nav').boundingBox())!;
        const bell = (await page.getByRole('button', { name: 'Notificações' }).boundingBox())!;
        const logout = (await page.getByRole('button', { name: 'Sair' }).boundingBox())!;
        expect(nav.x + nav.width).toBeLessThanOrEqual(bell.x);
        expect(logout.x + logout.width).toBeLessThanOrEqual(width - 16);
      }
      await page.getByRole('link', { name: /Meu Perfil/ }).click();
      await expect(page).toHaveURL(/\/profile/);
    });
  }
});

test('login mostra a tela de carregamento até a conta chegar, sem piscar o menu de outro perfil', async ({ page }) => {
  await setupApiMocks(page);
  let release!: () => void;
  const released = new Promise<void>((resolve) => (release = resolve));
  await page.route('**/api/v1/users/me', async (route) => {
    await released;
    await route.fallback();
  });
  await page.goto('/login');
  await page.fill('#email', 'restaurante@foodrush.com');
  await page.fill('#password', '123456');
  await page.getByRole('button', { name: 'Entrar na Plataforma' }).click();

  const menu = page.locator('header nav a');
  await expect(page.getByRole('button', { name: 'Sair' })).toBeVisible();
  await expect(menu).toHaveText(['Restaurantes']);
  const loading = page.getByTestId('login-loading');
  await expect(loading).toContainText('Entrando na sua conta...');
  expect(await loading.boundingBox()).toEqual({ x: 0, y: 0, ...page.viewportSize()! });
  release();
  await expect(loading).toHaveCount(0);
  await expect(page).toHaveURL(/\/restaurants/);
  await expect(page.locator('header')).not.toContainText('RESTAURANT');
  await expect(menu).toHaveText(['Painel KDS', 'Restaurantes']);
});

test('a tela de carregamento some quando a senha está errada ou a conta não carrega', async ({ page }) => {
  await setupApiMocks(page);
  await page.goto('/login');
  await page.fill('#email', 'entregador@foodrush.com');
  await page.fill('#password', 'senha-errada');
  await page.getByRole('button', { name: 'Entrar na Plataforma' }).click();
  await expect(page.getByRole('button', { name: 'Entrar na Plataforma' })).toBeEnabled();
  await expect(page.getByTestId('login-loading')).toHaveCount(0);

  await page.route('**/api/v1/users/me', (route) => route.abort());
  await page.fill('#password', '123456');
  await page.getByRole('button', { name: 'Entrar na Plataforma' }).click();
  await expect(page).not.toHaveURL(/\/login/);
  await expect(page.getByTestId('login-loading')).toHaveCount(0);

  await page.goto('/profile');
  await expect(page.getByText('Entregador', { exact: true })).toBeVisible();
  await expect(page.getByText('COURIER')).toHaveCount(0);
});
