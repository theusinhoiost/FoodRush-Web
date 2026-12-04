import { test, expect } from '@playwright/test';
import { setupApiMocks } from './helpers/api-mock';

test.describe('Horário de Funcionamento e Fechamentos Programados do Restaurante', () => {
  test('deve permitir ao Restaurante configurar dias da semana, horários e adicionar/remover fechamento por período de datas', async ({
    page,
  }) => {
    await setupApiMocks(page);

    await page.goto('/login');
    await page.getByRole('button', { name: /Restaurante restaurante@foodrush.com/i }).click();
    await expect(page).toHaveURL(/\/restaurants/);

    await page.locator('header').getByRole('link', { name: /Meu Perfil/i }).click();
    await expect(page).toHaveURL(/\/profile/);

    await expect(
      page.getByRole('heading', { name: /Horário de Funcionamento & Recessos/i })
    ).toBeVisible();

    // 1. Ativar horário automático, desmarcar Domingo e alterar abertura de Segunda-feira
    await page.locator('#auto-schedule-toggle').check();
    await page.locator('#day-SUNDAY').uncheck();
    await expect(page.getByText('Fechado neste dia')).toBeVisible();

    await page.getByLabel('Abertura Segunda-feira').fill('10:00');
    await page.getByRole('button', { name: /Salvar Horários/i }).click();
    await expect(page.getByText('Horários de funcionamento salvos com sucesso!')).toBeVisible();

    // 2. Validar erro quando data final é anterior à data inicial
    await page.locator('#closure-start-date').fill('2026-12-26');
    await page.locator('#closure-end-date').fill('2026-12-24');
    await page.getByRole('button', { name: /Adicionar Fechamento/i }).click();
    await expect(
      page.getByText('A data final não pode ser anterior à data inicial.')
    ).toBeVisible();

    // 3. Agendar fechamento válido (de 24/12/2026 até 26/12/2026)
    await page.locator('#closure-start-date').fill('2026-12-24');
    await page.locator('#closure-end-date').fill('2026-12-26');
    await page.locator('#closure-reason').fill('Recesso de Natal');
    await page.getByRole('button', { name: /Adicionar Fechamento/i }).click();

    await expect(
      page.getByText('Período de fechamento programado adicionado com sucesso!')
    ).toBeVisible();
    await expect(page.getByText('24/12/2026 até 26/12/2026')).toBeVisible();
    await expect(page.getByText('Recesso de Natal')).toBeVisible();

    // 4. Remover fechamento programado
    await page.getByRole('button', { name: 'Remover fechamento' }).click();
    await expect(page.getByText('Período de fechamento removido.')).toBeVisible();
    await expect(page.getByText('24/12/2026 até 26/12/2026')).toHaveCount(0);
  });
});
