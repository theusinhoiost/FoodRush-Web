import { test, expect } from '@playwright/test';
import { setupApiMocks } from './helpers/api-mock';

test.describe('Múltiplos Endereços Salvos & Endereço Padrão', () => {
  test('cliente cadastra segundo endereço (Trabalho) em /profile, define como padrão e seleciona no checkout', async ({
    page,
  }) => {
    await setupApiMocks(page);

    await page.goto('/login');
    await page.fill('#email', 'cliente@foodrush.com');
    await page.fill('#password', '123456');
    await page.getByRole('button', { name: 'Entrar na Plataforma' }).click();
    await expect(page).toHaveURL(/\/restaurants/);

    // Abrir /profile e ver card de Meus Endereços Salvos
    await page.goto('/profile');
    const card = page.getByTestId('saved-addresses-card');
    await expect(card).toBeVisible();
    await expect(card.getByText('Casa', { exact: true })).toBeVisible();
    await expect(card.getByText('Padrão', { exact: true })).toBeVisible();

    // Adicionar novo endereço "Trabalho" sem CEP
    await card.getByRole('button', { name: 'Novo Endereço' }).click();
    await page.fill('#new-addr-label', 'Trabalho');
    await page.fill('#new-addr-number', '500');
    await page.fill('#new-addr-street', 'Rua Augusta');
    await page.fill('#new-addr-neighborhood', 'Consolação');
    await page.fill('#new-addr-city', 'São Paulo');
    await page.fill('#new-addr-state', 'SP');
    await card.getByRole('button', { name: 'Salvar Endereço' }).click();

    await expect(card.getByText('Trabalho', { exact: true })).toBeVisible();

    // Definir "Trabalho" como padrão
    await card.getByRole('button', { name: 'Definir como padrão' }).click();
    await expect(card.getByText('Endereço padrão atualizado!')).toBeVisible();

    // Ir ao checkout do restaurante e verificar seletor rápido de endereços
    await page.goto('/restaurants/rest-001');
    const batataCard = page
      .locator('[hlmCard]')
      .filter({ hasText: 'Batata Rústica com Alecrim' })
      .first();
    await batataCard.getByRole('button', { name: 'Adicionar' }).click();
    await page.getByRole('button', { name: /Confirmar e Adicionar à Sacola/i }).click();

    const selector = page.getByTestId('checkout-saved-addresses');
    await expect(selector).toBeVisible();
    await expect(selector.getByRole('button', { name: /Trabalho/i })).toBeVisible();
    await expect(selector.getByRole('button', { name: /Casa/i })).toBeVisible();
  });

  test('salva nome e celular em /profile e mostra o motivo quando a API recusa', async ({ page }) => {
    const state = await setupApiMocks(page);

    await page.goto('/login');
    await page.fill('#email', 'cliente@foodrush.com');
    await page.fill('#password', '123456');
    await page.getByRole('button', { name: 'Entrar na Plataforma' }).click();
    await expect(page).toHaveURL(/\/restaurants/);
    await page.goto('/profile');

    await expect(page.locator('#profile-email')).not.toBeEditable();
    await page.fill('#profile-phone', '11955554444');
    await page.getByRole('button', { name: 'Salvar Dados do Perfil' }).click();
    await expect(page.getByText('Perfil atualizado com sucesso!')).toBeVisible();

    const otherPhone = state.users.find((user) => user.role === 'ADMIN')!.phone;
    await page.fill('#profile-phone', otherPhone);
    await page.getByRole('button', { name: 'Salvar Dados do Perfil' }).click();
    await expect(page.getByRole('alert')).toContainText('Já existe outro usuário');
  });
});
