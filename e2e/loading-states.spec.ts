import { test, expect, Page } from '@playwright/test';
import { setupApiMocks } from './helpers/api-mock';

const RESTAURANTS_URL = /\/api\/v1\/restaurants(\?.*)?$/;

async function login(page: Page): Promise<void> {
  await page.goto('/login');
  await page.fill('#email', 'restaurante@foodrush.com');
  await page.fill('#password', '123456');
  await page.getByRole('button', { name: 'Entrar na Plataforma' }).click();
  await expect(page).not.toHaveURL(/\/login/);
}

/** Segura a lista de restaurantes até o teste liberar a resposta. */
async function holdRestaurants(page: Page): Promise<() => void> {
  let release!: () => void;
  const released = new Promise<void>((resolve) => (release = resolve));
  await page.route(RESTAURANTS_URL, async (route) => {
    await released;
    await route.fallback();
  });
  return release;
}

test.describe('Carregamento sem avisos falsos', () => {
  test('KDS mostra o spinner em vez de "Nenhum restaurante vinculado"', async ({ page }) => {
    await setupApiMocks(page);
    await login(page);
    const release = await holdRestaurants(page);
    await page.goto('/kds');

    await expect(page.getByRole('status').filter({ hasText: 'Carregando pedidos...' })).toBeVisible();
    await expect(page.getByText('Nenhum restaurante vinculado à sua conta.')).toHaveCount(0);
    await expect(page.getByText('Nenhum pedido encontrado')).toHaveCount(0);

    release();
    await expect(page.locator('select').first()).toContainText('Burger Rush Artesanal');
    await expect(page.getByText('Carregando pedidos...')).toHaveCount(0);
  });

  test('perfil só mostra o Mercado Pago depois de carregar a loja e separa os cards', async ({ page }) => {
    await setupApiMocks(page);
    await login(page);
    const release = await holdRestaurants(page);
    await page.goto('/profile');

    await expect(page.getByText('Carregando sua loja...')).toBeVisible();
    await expect(page.getByText('Mercado Pago Não Conectado')).toHaveCount(0);

    release();
    const team = page.locator('app-courier-team-card');
    await expect(team.getByText('Nenhum entregador na equipe.')).toBeVisible();
    await expect(page.getByText('Carregando sua loja...')).toHaveCount(0);
    const gap = await team.evaluate(
      (el) => el.nextElementSibling!.getBoundingClientRect().top - el.getBoundingClientRect().bottom
    );
    expect(gap).toBeGreaterThanOrEqual(16);
  });

  test('perfil avisa quando a loja não carrega e permite tentar de novo', async ({ page }) => {
    await setupApiMocks(page);
    await login(page);
    await page.route(RESTAURANTS_URL, (route) => route.fulfill({ status: 500, body: '{}' }));
    await page.goto('/profile');

    await expect(page.getByText('Não foi possível carregar os dados da sua loja.')).toBeVisible();
    await expect(page.getByText('Mercado Pago Não Conectado')).toHaveCount(0);

    await page.unroute(RESTAURANTS_URL);
    await page.getByRole('button', { name: 'Tentar novamente' }).click();
    await expect(page.getByTestId('courier-team')).toBeVisible();
  });

  test('perfil do restaurante usa duas colunas só em telas grandes', async ({ page }) => {
    await setupApiMocks(page);
    await login(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/profile');
    await expect(page.getByTestId('courier-team')).toBeVisible();

    const boxes = async () => ({
      account: (await page.getByTestId('profile-account').boundingBox())!,
      store: (await page.getByTestId('profile-store').boundingBox())!,
    });
    const wide = await boxes();
    expect(wide.store.x).toBeGreaterThanOrEqual(wide.account.x + wide.account.width);
    expect(wide.store.y).toBe(wide.account.y);

    await page.setViewportSize({ width: 390, height: 844 });
    const narrow = await boxes();
    expect(narrow.store.x).toBe(narrow.account.x);
    expect(narrow.store.y).toBeGreaterThan(narrow.account.y + narrow.account.height);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  });

  test('home mostra spinner nos totais, nunca "0", e separa erro de lista vazia', async ({ page }) => {
    await setupApiMocks(page);
    const release = await holdRestaurants(page);
    await page.goto('/restaurants');

    await expect(page.getByText('Buscando restaurantes...')).toBeVisible();
    await expect(page.getByTestId('open-count').locator('.animate-spin')).toBeVisible();
    await expect(page.getByTestId('open-count')).not.toContainText('0');
    await expect(page.getByText('estabelecimento(s)')).toHaveCount(0);
    release();
    await expect(page.getByTestId('open-count')).toContainText(/[1-9]\d*\s+Abertos/);
    await expect(page.getByText('estabelecimento(s)')).toBeVisible();

    await page.unroute(RESTAURANTS_URL);
    await page.route(RESTAURANTS_URL, (route) => route.abort());
    await page.reload();
    await expect(page.getByRole('alert')).toContainText('Não foi possível conectar');
    await expect(page.getByText('Nenhum restaurante encontrado')).toHaveCount(0);

    await page.unroute(RESTAURANTS_URL);
    await page.getByRole('button', { name: 'Tentar novamente' }).click();
    await expect(page.getByTestId('open-count')).toContainText(/[1-9]\d*\s+Abertos/);
  });

  test('Meus Pedidos separa erro de rede de lista vazia', async ({ page }) => {
    await setupApiMocks(page);
    await page.goto('/login');
    await page.fill('#email', 'cliente@foodrush.com');
    await page.fill('#password', '123456');
    await page.getByRole('button', { name: 'Entrar na Plataforma' }).click();
    await expect(page).not.toHaveURL(/\/login/);
    await page.route('**/api/v1/orders/customer/**', (route) => route.abort());
    await page.goto('/orders');

    await expect(page.getByRole('alert')).toContainText('Não foi possível carregar os pedidos');
    await expect(page.getByText('Nenhum pedido encontrado')).toHaveCount(0);
    await expect(page.getByText('Total:')).toHaveCount(0);

    await page.unroute('**/api/v1/orders/customer/**');
    await page.getByRole('button', { name: 'Tentar novamente' }).click();
    await expect(page.getByText(/Total: \d+ pedido/)).toBeVisible();
    await expect(page.getByRole('alert')).toHaveCount(0);
    await expect(page.getByText(/R\$\s?\d+,\d{2}/).first()).toBeVisible();
  });
});
