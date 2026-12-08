import { test, expect } from '@playwright/test';
import { setupApiMocks } from './helpers/api-mock';

test.describe('Pagamento na Entrega (Dinheiro/Maquininha) & Impressão de Comanda 80mm no KDS', () => {
  test('cliente realiza pedido com Dinheiro na Entrega e troco, visualizando banner de pagamento na entrega', async ({
    page,
  }) => {
    await setupApiMocks(page);

    await page.goto('/login');
    await page.fill('#email', 'cliente@foodrush.com');
    await page.fill('#password', '123456');
    await page.getByRole('button', { name: 'Entrar na Plataforma' }).click();
    await expect(page).toHaveURL(/\/restaurants/);

    // Abrir restaurante e adicionar prato ao carrinho
    await page.goto('/restaurants/rest-001');
    const batataCard = page
      .locator('[hlmCard]')
      .filter({ hasText: 'Batata Rústica com Alecrim' })
      .first();
    await batataCard.getByRole('button', { name: 'Adicionar' }).click();
    await page.getByRole('button', { name: /Confirmar e Adicionar à Sacola/i }).click();

    // Selecionar Dinheiro na Entrega e preencher troco
    await page.getByRole('button', { name: /Dinheiro na Entrega/i }).click();
    await expect(page.locator('#change-for')).toBeVisible();
    await page.fill('#change-for', '100');

    // Confirmar pedido
    await page.getByRole('button', { name: /Confirmar Pedido/i }).click();
    await expect(page).toHaveURL(/\/orders\/ord-/);

    const banner = page.getByTestId('pay-on-delivery-banner');
    await expect(banner).toBeVisible();
    await expect(banner.getByText(/Pagamento na Entrega — Dinheiro/i)).toBeVisible();
    await expect(banner.getByText(/Troco solicitado para/i)).toBeVisible();
  });

  test('restaurante no KDS visualiza e aciona o botão Imprimir Comanda (80mm)', async ({
    page,
  }) => {
    await setupApiMocks(page);

    await page.goto('/login');
    await page.fill('#email', 'restaurante@foodrush.com');
    await page.fill('#password', '123456');
    await page.getByRole('button', { name: 'Entrar na Plataforma' }).click();
    await expect(page).toHaveURL(/\/restaurants/);

    await page.goto('/kds');
    const printBtn = page.getByRole('button', { name: /Imprimir Comanda/i }).first();
    await expect(printBtn).toBeVisible();

    // Stub window.print inside iframe to avoid blocking headless print dialog
    await page.addInitScript(() => {
      window.print = () => {};
    });

    await printBtn.click();
    await expect(page.locator('iframe[data-testid="thermal-receipt-iframe"]')).toBeAttached();
  });
});
