import { expect, test } from '@playwright/test';
import { setupApiMocks } from './helpers/api-mock';

test.describe('Landing Page & Parceiros (/ e /parceiros)', () => {
  test('exibe proposta de valor, calcula economia no plano mensal e navega para cadastro de restaurante', async ({
    page,
  }) => {
    await setupApiMocks(page);

    await page.goto('/');
    await expect(page.getByRole('heading', { name: /sem taxas abusivas/i })).toBeVisible();
    await expect(page.getByText(/30 Dias Grátis para Restaurantes/i)).toBeVisible();

    // Valor inicial R$ 15.000 * 27% - R$ 99,90 = R$ 3.950,10
    await expect(page.getByTestId('monthly-savings')).toContainText(/3[.,]950[.,]10/);

    // Alterar faturamento na calculadora para R$ 20.000 -> R$ 5.300,10/mês
    const revenueInput = page.getByLabel('Valor mensal em reais');
    await revenueInput.fill('20000');
    await expect(page.getByTestId('monthly-savings')).toContainText(/5[.,]300[.,]10/);

    // CTA para começar como restaurante deve abrir o cadastro já pré-selecionado como Restaurante
    await page.getByRole('link', { name: /Começar 30 Dias Grátis/i }).click();
    await expect(page).toHaveURL(/\/register\/client\?role=RESTAURANT/);
    await expect(page.getByRole('button', { name: /Cadastrar como Restaurante/i })).toBeVisible();
  });

  test('rota /parceiros carrega a página com calculadora e botão para /restaurants', async ({
    page,
  }) => {
    await setupApiMocks(page);

    await page.goto('/parceiros');
    await expect(page.getByRole('heading', { name: /Calcule quanto seu restaurante economiza/i })).toBeVisible();

    await page.getByRole('link', { name: /Explorar Restaurantes/i }).click();
    await expect(page).toHaveURL(/\/restaurants/);
  });
});
