import { test, expect, Page } from '@playwright/test';
import { setupApiMocks } from './helpers/api-mock';

async function openCheckoutAsClient(page: Page): Promise<void> {
  await page.goto('/login');
  await page.fill('#email', 'cliente@foodrush.com');
  await page.fill('#password', '123456');
  await page.getByRole('button', { name: 'Entrar na Plataforma' }).click();
  await expect(page).toHaveURL(/\/restaurants/);

  await page.goto('/restaurants/rest-001');
  const card = page.locator('[hlmCard]').filter({ hasText: 'Batata Rústica com Alecrim' }).first();
  await card.getByRole('button', { name: 'Adicionar' }).click();
  await page.getByRole('button', { name: /Confirmar e Adicionar à Sacola/i }).click();
}

test.describe('Frete por distância no checkout', () => {
  test('cobra o frete calculado do endereço salvo e envia o endereço com complemento', async ({
    page,
  }) => {
    await setupApiMocks(page);
    await openCheckoutAsClient(page);

    // 18,50 (prato) + 9,50 (frete por distância, não a taxa base de 6,90)
    const confirm = page.getByRole('button', { name: /Confirmar Pedido/i });
    await expect(confirm).toContainText(/28[.,]00/);

    const address = page.getByPlaceholder('Rua, Número, Bairro - Cidade/UF');
    await address.fill(`${await address.inputValue()} - Portão azul`);

    const orderRequest = page.waitForRequest(
      (r) => r.method() === 'POST' && new URL(r.url()).pathname.endsWith('/orders')
    );
    await confirm.click();
    const payload = (await orderRequest).postDataJSON();
    expect(payload.deliveryAddressId).toBe('ua-001');
    expect(payload.deliveryComplement).toBe('Portão azul');
  });

  test('bloqueia endereço digitado sem frete calculado', async ({ page }) => {
    await setupApiMocks(page);
    await openCheckoutAsClient(page);

    await page.getByPlaceholder('Rua, Número, Bairro - Cidade/UF').fill('Rua Distante, 999 - Outra Cidade');
    await page.getByRole('button', { name: /Confirmar Pedido/i }).click();

    await expect(page.getByText(/calcule o frete deste endereço/i)).toBeVisible();
    await expect(page).toHaveURL(/\/restaurants\/rest-001/);
  });

  test('mostra o motivo quando o endereço está fora do raio de entrega', async ({ page }) => {
    await setupApiMocks(page);
    await page.route('**/restaurants/*/delivery-estimate*', (route) =>
      route.fulfill({
        status: 422,
        contentType: 'application/problem+json',
        body: JSON.stringify({ detail: 'O endereço excede o raio máximo de entrega.' }),
      })
    );
    await openCheckoutAsClient(page);

    await page.getByRole('button', { name: /Confirmar Pedido/i }).click();

    await expect(page.getByText('O endereço excede o raio máximo de entrega.').first()).toBeVisible();
    await expect(page).toHaveURL(/\/restaurants\/rest-001/);
  });

  test('reenvia o mesmo pedido com a mesma chave de idempotência após uma falha', async ({ page }) => {
    await setupApiMocks(page);
    const keys: string[] = [];
    await page.route('**/api/v1/orders', async (route) => {
      if (route.request().method() !== 'POST') return route.fallback();
      keys.push(route.request().postDataJSON().idempotencyKey);
      return keys.length === 1 ? route.abort('connectionreset') : route.fallback();
    });
    await openCheckoutAsClient(page);

    const confirm = page.getByRole('button', { name: /Confirmar Pedido/i });
    await confirm.click();
    await expect(page.getByText(/Não foi possível finalizar o pedido/i)).toBeVisible();
    await confirm.click();
    await expect(page).toHaveURL(/\/orders\/ord-/);

    expect(keys).toHaveLength(2);
    expect(keys[1]).toBe(keys[0]);
  });
});
