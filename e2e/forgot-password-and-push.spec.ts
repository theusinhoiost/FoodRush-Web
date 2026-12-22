import { test, expect } from '@playwright/test';
import { setupApiMocks } from './helpers/api-mock';

test.describe('Recuperação de Senha via WhatsApp OTP & Web Push na Navbar', () => {
  test('usuário navega de /login para /forgot-password, valida erro de OTP inválido e conclui redefinição', async ({
    page,
  }) => {
    await setupApiMocks(page);

    await page.goto('/login');
    await expect(page.getByRole('link', { name: 'Esqueci minha senha' })).toBeVisible();
    await page.getByRole('link', { name: 'Esqueci minha senha' }).click();

    await expect(page).toHaveURL(/\/forgot-password/);
    await expect(page.getByRole('heading', { name: 'Recuperar Senha' })).toBeVisible();
    await expect(page.getByRole('button', { name: /WhatsApp/i })).toBeDisabled();

    // Etapa 1: Solicitar código
    await page.fill('#identifier', 'cliente@foodrush.com');
    await page.getByRole('button', { name: 'Enviar código por e-mail' }).click();

    // Etapa 2: Validar código inválido (retorna ProblemDetail 422)
    await expect(page.locator('#otp-code')).toBeVisible();
    await page.fill('#otp-code', '000000');
    await page.fill('#new-password', 'NovaSenha@2026');
    await page.fill('#confirm-password', 'NovaSenha@2026');
    await page.getByRole('button', { name: 'Redefinir Senha' }).click();

    await expect(page.getByText(/Código inválido/i)).toBeVisible();

    // Etapa 2: Validar código válido (123456)
    await page.fill('#otp-code', '123456');
    await page.getByRole('button', { name: 'Redefinir Senha' }).click();

    await expect(page.getByText(/Senha redefinida com sucesso/i)).toBeVisible();
    await expect(page.getByRole('link', { name: 'Ir para o Login' })).toBeVisible();
  });

  test('usuário autenticado visualiza controle de Web Push dentro do dropdown de notificações', async ({
    page,
  }) => {
    await setupApiMocks(page);

    await page.goto('/login');
    await page.fill('#email', 'cliente@foodrush.com');
    await page.fill('#password', 'FoodRush@2026');
    await page.getByRole('button', { name: 'Entrar na Plataforma' }).click();
    await expect(page).toHaveURL(/\/restaurants/);

    // Abrir sino de notificações
    await page.getByRole('button', { name: 'Notificações' }).click();
    const webPushSection = page.getByTestId('web-push-section');
    await expect(webPushSection).toBeVisible();
    await expect(webPushSection.getByText('Alertas no dispositivo')).toBeVisible();
    await expect(webPushSection.getByRole('button', { name: 'Ativar Web Push' })).toBeVisible();
  });
});
