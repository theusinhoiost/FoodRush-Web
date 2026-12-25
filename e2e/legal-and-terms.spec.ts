import { test, expect } from '@playwright/test';
import { setupApiMocks } from './helpers/api-mock';
import { generateUniquePhone, generateValidCpf } from './helpers/generators';

test.describe('Páginas Legais (Termos de Uso / LGPD) e Aceite Obrigatório no Cadastro', () => {
  test('deve renderizar Termos de Uso (/terms) e Política de Privacidade (/privacy) com navegação cruzada', async ({
    page,
  }) => {
    await setupApiMocks(page);

    await page.goto('/terms');
    await expect(page.getByRole('heading', { name: 'Termos de Uso' })).toBeVisible();
    await expect(page.getByText('Documento Legal • FoodRush')).toBeVisible();
    await expect(page.getByRole('heading', { name: /Pagamentos, Planos e Reajustes/i })).toBeVisible();

    // Navegar para Política de Privacidade
    await page.getByRole('link', { name: 'Ver Política de Privacidade' }).click();
    await expect(page).toHaveURL(/\/privacy/);
    await expect(page.getByRole('heading', { name: 'Política de Privacidade' })).toBeVisible();
    await expect(page.getByText('LGPD • Lei nº 13.709/2018')).toBeVisible();
    await expect(page.getByRole('heading', { name: /Seus Direitos \(LGPD\)/i })).toBeVisible();

    // Voltar para o cadastro de cliente
    await page.getByRole('link', { name: /Voltar ao Cadastro/i }).click();
    await expect(page).toHaveURL(/\/register\/client/);
  });

  test('deve exigir aceite obrigatório dos Termos de Uso e Privacidade ao criar conta', async ({
    page,
  }) => {
    await setupApiMocks(page);

    await page.goto('/register/client');
    await expect(page.getByRole('heading', { name: 'Criar Nova Conta' })).toBeVisible();

    await page.locator('#name').fill('Maria Termos E2E');
    await page.locator('#email').fill(`maria.termos.${Date.now()}@foodrush.com`);
    await page.locator('#phone').fill(generateUniquePhone());
    await page.locator('#cpf').fill(generateValidCpf());
    await page.locator('#password').fill('FoodRush@2026');

    const submitBtn = page.getByRole('button', { name: /Cadastrar como Cliente/i });
    const termsCheckbox = page.locator('#accept-terms-checkbox');

    // Sem marcar o checkbox, o botão de cadastro permanece desabilitado
    await expect(termsCheckbox).not.toBeChecked();
    await expect(submitBtn).toBeDisabled();

    // Marcar e desmarcar (com blur para marcar como touched) para exibir a mensagem de validação
    await termsCheckbox.check();
    await expect(submitBtn).toBeEnabled();
    await termsCheckbox.uncheck();
    await termsCheckbox.blur();
    await expect(
      page.getByText(/É necessário aceitar os Termos de Uso e a Política de Privacidade/i)
    ).toBeVisible();
    await expect(submitBtn).toBeDisabled();

    // Marcar novamente e concluir o cadastro
    await termsCheckbox.check();
    await expect(submitBtn).toBeEnabled();
    await submitBtn.click();

    await expect(page).toHaveURL(/\/restaurants/, { timeout: 10000 });
    await expect(page.locator('header')).toContainText('Maria Termos E2E');
  });
});
