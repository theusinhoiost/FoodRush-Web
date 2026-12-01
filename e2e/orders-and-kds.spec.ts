import { test, expect } from '@playwright/test';

test.describe('Fluxo de Compra (Sacola, Customização e Checkout) e Painel KDS (Spring Boot Localhost)', () => {
  test('deve permitir ao Cliente customizar prato, adicionar à sacola e finalizar pedido via Pix', async ({
    page,
  }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: /Cliente cliente@foodrush.com/i }).click();
    await expect(page).toHaveURL(/\/restaurants/);

    // Abrir cardápio do restaurante FoodRush Burger Artesanal
    await page.getByRole('link', { name: 'FoodRush Burger Artesanal' }).click();
    await expect(page.getByRole('heading', { name: 'Batata Frita Rústica' })).toBeVisible();

    // Clicar em "Adicionar" na Batata Frita Rústica para abrir gaveta de customização
    const batataCard = page
      .locator('[hlmCard]')
      .filter({ hasText: 'Batata Frita Rústica' })
      .first();
    await batataCard.getByRole('button', { name: 'Adicionar' }).click();

    await expect(page.getByText('Escolha o Tamanho')).toBeVisible();

    // Confirmar e adicionar à sacola
    await page.getByRole('button', { name: /Confirmar e Adicionar à Sacola/i }).click();

    // Verificar item na sacola
    await expect(page.getByText('1x Batata Frita Rústica')).toBeVisible();
    await expect(page.getByRole('button', { name: /Confirmar Pedido/i })).toBeVisible();

    // Confirmar pedido no backend real
    await page.getByRole('button', { name: /Confirmar Pedido/i }).click();

    // Deve redirecionar para a tela de detalhes do pedido (/orders/:uuid)
    await expect(page).toHaveURL(/\/orders\/[0-9a-f-]{36}/, { timeout: 10000 });
    await expect(page.getByText('Batata Frita Rústica')).toBeVisible();
  });

  test('deve permitir ao Restaurante consultar e operar o Painel KDS', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: /Restaurante restaurante@foodrush.com/i }).click();
    await expect(page).toHaveURL(/\/restaurants/);

    // Acessar Painel KDS na Navbar
    await page.locator('header').getByRole('link', { name: /Painel KDS/i }).click();
    await expect(page).toHaveURL(/\/kds/);
    await expect(
      page.getByRole('heading', { name: /Painel KDS \(Cozinha & Entregas\)/i })
    ).toBeVisible();

    // Selecionar o restaurante FoodRush Burger Artesanal no KDS
    await page.locator('select').selectOption({ label: 'FoodRush Burger Artesanal' });

    // Verificar filtros de status do KDS
    await expect(page.getByRole('button', { name: 'Pago', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Preparando', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Pronto', exact: true })).toBeVisible();

    // Clicar em "Criado" para visualizar o pedido recém-criado pelo cliente
    await page.getByRole('button', { name: 'Criado', exact: true }).click();
    await expect(page.getByText('Matheus Cliente').first()).toBeVisible();
  });
});
