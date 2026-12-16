import { test, expect } from '@playwright/test';
import { setupApiMocks } from './helpers/api-mock';
import { generateUniquePhone, generateValidCpf } from './helpers/generators';

test.describe('Endereço Híbrido (CEP ou Endereço por Extenso)', () => {
  test('deve permitir cadastrar Cliente informando endereço por extenso (sem CEP) com preview no mapa', async ({
    page,
  }) => {
    await setupApiMocks(page);

    await page.goto('/register/client');
    await expect(page.getByRole('heading', { name: 'Criar Nova Conta' })).toBeVisible();

    await page.locator('#name').fill('Ana Endereço Extenso');
    await page.locator('#email').fill(`ana.endereco.${Date.now()}@foodrush.com`);
    await page.locator('#phone').fill(generateUniquePhone());
    await page.locator('#cpf').fill(generateValidCpf());
    await page.locator('#password').fill('FoodRush@2026');

    // Alternar para modo de endereço por extenso (sem CEP)
    await page.getByRole('button', { name: /Não sei meu CEP \/ Endereço completo/i }).click();

    await page.locator('#street').fill('Rua das Flores');
    await page.locator('#number').fill('250');
    await page.locator('#neighborhood').fill('Centro');
    await page.locator('#city').fill('Campinas');
    await page.locator('#state').fill('SP');

    // Simular no mapa sem informar CEP
    await page.getByRole('button', { name: /Simular \/ Ver no Mapa/i }).click();
    await expect(page.getByText(/Preview do Endereço Resolvido/i)).toBeVisible();
    await expect(page.getByText(/Rua das Flores, 250, Centro, Campinas - SP/i)).toBeVisible();

    // Aceitar termos e finalizar cadastro
    await page.locator('#accept-terms-checkbox').check();
    await page.getByRole('button', { name: /Cadastrar como Cliente/i }).click();

    await expect(page).toHaveURL(/\/restaurants/, { timeout: 10000 });
    await expect(page.locator('header')).toContainText('Ana Endereço Extenso');
  });
});
