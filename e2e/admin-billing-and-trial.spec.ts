import { test, expect } from '@playwright/test';
import { setupApiMocks } from './helpers/api-mock';

test.describe('Planos Híbridos (Comissão vs Mensalidade), Trial 30 dias & Admin', () => {
  test('admin visualiza restaurantes em trial, filtra por trial, acrescenta +30 dias grátis e altera plano para mensalidade', async ({
    page,
  }) => {
    await setupApiMocks(page);

    await page.goto('/login');
    await page.fill('#email', 'admin@foodrush.com');
    await page.fill('#password', '123456');
    await page.getByRole('button', { name: 'Entrar na Plataforma' }).click();
    await expect(page).toHaveURL(/\/restaurants/);

    await page.goto('/admin');
    await expect(page.getByText('Trial: 22 dias restantes')).toBeVisible();

    // Filtrar apenas restaurantes em Trial
    await page.getByRole('button', { name: /Em Trial \(1\)/i }).click();
    await expect(page.getByText('Burger Rush Artesanal')).toBeVisible();
    await expect(page.getByText('Pizzaria Napoli Express')).toHaveCount(0);

    // Acrescentar +30 dias grátis
    await page.getByRole('button', { name: '+30 dias grátis' }).click();
    await expect(page.getByText('Trial: 52 dias restantes')).toBeVisible();
    await expect(page.getByText(/\+30 dias grátis concedidos/i)).toBeVisible();

    // Alterar plano para Mensalidade (R$) e salvar
    await page.locator('select').first().selectOption('SUBSCRIPTION');
    await page.getByRole('button', { name: 'Salvar Plano' }).click();
    await expect(page.getByText(/Plano Mensal .* salvo para/i)).toBeVisible();
  });

  test('restaurante visualiza card de Plano & Trial no perfil e gera Pix da mensalidade', async ({
    page,
  }) => {
    await setupApiMocks(page);

    await page.goto('/login');
    await page.fill('#email', 'restaurante@foodrush.com');
    await page.fill('#password', '123456');
    await page.getByRole('button', { name: 'Entrar na Plataforma' }).click();
    await expect(page).toHaveURL(/\/restaurants/);

    await page.goto('/profile');
    const billingCard = page.getByTestId('restaurant-billing-card');
    await expect(billingCard).toBeVisible();
    await expect(billingCard.getByText('Trial: 22 dias restantes')).toBeVisible();

    await billingCard.getByRole('button', { name: /Pagar \/ Renovar Mensalidade via Pix/i }).click();
    await expect(billingCard.getByText(/Pix Copia e Cola/i)).toBeVisible();
    await expect(billingCard.locator('input[readonly]')).toHaveValue(/foodrush-mensalidade-inv-001/);
  });
});
