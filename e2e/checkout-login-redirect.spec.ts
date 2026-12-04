import { test, expect } from '@playwright/test';
import { setupApiMocks } from './helpers/api-mock';
import { generateUniquePhone, generateValidCpf } from './helpers/generators';

test.describe('Retorno ao Checkout após Login ou Cadastro', () => {
  test('deve retornar ao checkout do restaurante com a sacola preservada após fazer login', async ({
    page,
  }) => {
    await setupApiMocks(page);

    // Visitante não autenticado abre o restaurante e adiciona um prato à sacola
    await page.goto('/restaurants/rest-001');
    await expect(page.getByRole('heading', { name: 'Burger Rush Artesanal' })).toBeVisible();

    const batataCard = page
      .locator('[hlmCard]')
      .filter({ hasText: 'Batata Rústica com Alecrim' })
      .first();
    await batataCard.getByRole('button', { name: 'Adicionar' }).click();
    await page.getByRole('button', { name: /Confirmar e Adicionar à Sacola/i }).click();

    await expect(page.getByText('1x Batata Rústica com Alecrim')).toBeVisible();

    // Clicar em "Entre para Finalizar o Pedido" -> deve enviar returnUrl na query
    await page.getByRole('link', { name: /Entre para Finalizar o Pedido/i }).click();
    await expect(page).toHaveURL(/\/login\?returnUrl=%2Frestaurants%2Frest-001%23checkout/);

    // Autenticar como Cliente
    await page.getByRole('button', { name: /Cliente cliente@foodrush.com/i }).click();

    // Deve retornar diretamente ao checkout do restaurante com a sacola preservada
    await expect(page).toHaveURL(/\/restaurants\/rest-001#checkout/);
    await expect(page.getByText('1x Batata Rústica com Alecrim')).toBeVisible();
    await expect(page.getByRole('button', { name: /Confirmar Pedido/i })).toBeVisible();
  });

  test('deve preservar returnUrl ao ir para o cadastro a partir do login e voltar ao checkout após criar conta', async ({
    page,
  }) => {
    await setupApiMocks(page);

    await page.goto('/restaurants/rest-001');
    const batataCard = page
      .locator('[hlmCard]')
      .filter({ hasText: 'Batata Rústica com Alecrim' })
      .first();
    await batataCard.getByRole('button', { name: 'Adicionar' }).click();
    await page.getByRole('button', { name: /Confirmar e Adicionar à Sacola/i }).click();

    // Ir para login a partir do checkout e depois para criar conta grátis
    await page.getByRole('link', { name: /Entre para Finalizar o Pedido/i }).click();
    await page.getByRole('link', { name: /Criar conta grátis/i }).click();
    await expect(page).toHaveURL(/\/register\/client\?returnUrl=%2Frestaurants%2Frest-001%23checkout/);

    await page.locator('#name').fill('Lucas Checkout E2E');
    await page.locator('#email').fill(`lucas.checkout.${Date.now()}@foodrush.com`);
    await page.locator('#phone').fill(generateUniquePhone());
    await page.locator('#cpf').fill(generateValidCpf());
    await page.locator('#password').fill('123456');
    await page.locator('#accept-terms-checkbox').check();

    await page.getByRole('button', { name: /Cadastrar como Cliente/i }).click();

    // Após cadastro + login automático, deve voltar ao checkout com a sacola intacta
    await expect(page).toHaveURL(/\/restaurants\/rest-001#checkout/, { timeout: 10000 });
    await expect(page.getByText('1x Batata Rústica com Alecrim')).toBeVisible();
    await expect(page.getByRole('button', { name: /Confirmar Pedido/i })).toBeVisible();
  });
});
