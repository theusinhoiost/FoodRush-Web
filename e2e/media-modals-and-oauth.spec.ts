import { test, expect } from '@playwright/test';
import { setupApiMocks } from './helpers/api-mock';

test.describe('Modais de Pré-visualização/Exclusão de Mídia e Callback OAuth Mercado Pago', () => {
  test('deve abrir modal de pré-visualização, permitir cancelar, confirmar upload e confirmar exclusão do avatar em /profile', async ({
    page,
  }) => {
    await setupApiMocks(page);

    await page.goto('/login');
    await page.getByRole('button', { name: /cliente@foodrush.com/i }).click();
    await expect(page).toHaveURL(/\/restaurants/);

    await page.locator('header').getByRole('link', { name: /Meu Perfil/i }).click();
    await expect(page).toHaveURL(/\/profile/);

    // 1. Selecionar imagem e CANCELAR no modal de pré-visualização
    await page.locator('#avatar-image-input').setInputFiles('public/favicon-32x32.png');
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText('Pré-visualização')).toBeVisible();
    await dialog.getByRole('button', { name: 'Cancelar' }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page.getByText('Foto de perfil atualizada com sucesso!')).toHaveCount(0);

    // 2. Selecionar imagem novamente e CONFIRMAR envio
    await page.locator('#avatar-image-input').setInputFiles('public/favicon-32x32.png');
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: /Confirmar e Enviar/i }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page.getByText('Foto de perfil atualizada com sucesso!')).toBeVisible();
    await expect(page.locator('header img[alt="Matheus Cliente"]')).toBeVisible();

    // 3. Abrir modal de confirmação de exclusão do avatar e confirmar
    await page.getByRole('button', { name: 'Remover', exact: true }).first().click();
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: /Confirmar Exclusão/i }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page.getByText(/Foto de perfil removida/i)).toBeVisible();
  });

  test('deve usar modal de pré-visualização e exclusão para logo e banner do restaurante em /restaurants/:id', async ({
    page,
  }) => {
    await setupApiMocks(page);

    await page.goto('/login');
    await page.getByRole('button', { name: /restaurante@foodrush.com/i }).click();
    await expect(page).toHaveURL(/\/restaurants/);

    await page.getByRole('link', { name: 'Burger Rush Artesanal' }).click();
    await expect(page.getByRole('heading', { name: 'Burger Rush Artesanal' })).toBeVisible();

    const dialog = page.getByRole('dialog');

    // Upload Logo via modal
    await page.locator('#restaurant-image-input').setInputFiles('public/favicon-32x32.png');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText('Pré-visualizar Logo da Loja')).toBeVisible();
    await dialog.getByRole('button', { name: /Confirmar e Enviar/i }).click();
    await expect(page.getByText('Foto do restaurante atualizada com sucesso!')).toBeVisible();

    // Upload Banner via modal
    await page.locator('#restaurant-banner-input').setInputFiles('public/favicon-32x32.png');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText('Pré-visualizar Banner da Loja')).toBeVisible();
    await dialog.getByRole('button', { name: /Confirmar e Enviar/i }).click();
    await expect(page.getByText('Banner do restaurante atualizado com sucesso!')).toBeVisible();
    await expect(page.locator('img[alt="Banner de Burger Rush Artesanal"]')).toBeVisible();

    // Remover Banner via modal de confirmação
    await page.getByTitle('Remover banner da loja').click();
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText('Remover Banner da Loja?')).toBeVisible();
    await dialog.getByRole('button', { name: /Confirmar Exclusão/i }).click();
    await expect(page.getByText('Banner do restaurante removido.')).toBeVisible();
    await expect(page.locator('img[alt="Banner de Burger Rush Artesanal"]')).toHaveCount(0);
  });

  test('deve processar callback OAuth do Mercado Pago em /profile?code=...&state=... e limpar a URL', async ({
    page,
  }) => {
    await setupApiMocks(page);

    // Autenticar como Restaurante primeiro
    await page.goto('/login');
    await page.getByRole('button', { name: /restaurante@foodrush.com/i }).click();
    await expect(page).toHaveURL(/\/restaurants/);

    // Simular redirecionamento de retorno do OAuth do Mercado Pago
    await page.goto('/profile?code=TG-mock-oauth-code-123&state=random-state');

    // Deve exibir feedback de sucesso com o collectorId retornado pelo backend
    await expect(
      page.getByText(/Conta Mercado Pago \(MP-COLLECTOR-999888\) conectada com sucesso/i)
    ).toBeVisible({ timeout: 10000 });

    // Query params devem ser limpos da URL
    await expect(page).toHaveURL(/\/profile$/);
  });

  test('devolve ao app a conexão que começou nele, mesmo sem login no navegador', async ({ page }) => {
    await setupApiMocks(page);
    await page.goto('/profile?code=TG-mock-oauth-code-123&state=app.random-state');

    await expect(page).toHaveURL(/\/app\/mercado-pago/);
    await expect(page.getByRole('link', { name: 'Abrir o app' })).toHaveAttribute(
      'href',
      'foodrush://mercado-pago?code=TG-mock-oauth-code-123&state=app.random-state'
    );
  });
});
