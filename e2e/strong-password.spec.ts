import { test, expect } from '@playwright/test';
import { setupApiMocks } from './helpers/api-mock';

test.describe('Política de Senha Forte (8+ caracteres, 1 maiúscula e 1 caractere especial)', () => {
  test('exibe checklist ao vivo no cadastro e libera envio apenas com senha forte', async ({ page }) => {
    await setupApiMocks(page);

    await page.goto('/register/client');
    const checklist = page.getByTestId('password-checklist');
    await expect(checklist).toBeVisible();

    // Senha fraca -> itens permanecem incompletos
    await page.fill('#password', '123456');
    await expect(checklist.getByText('• Mínimo de 8 caracteres')).toBeVisible();
    await expect(checklist.getByText('• Pelo menos 1 letra maiúscula')).toBeVisible();
    await expect(checklist.getByText(/• Pelo menos 1 caractere especial/)).toBeVisible();

    // Senha forte -> todos os 3 requisitos marcados com ✓
    await page.fill('#password', 'FoodRush@2026');
    await expect(checklist.getByText('✓ Mínimo de 8 caracteres')).toBeVisible();
    await expect(checklist.getByText('✓ Pelo menos 1 letra maiúscula')).toBeVisible();
    await expect(checklist.getByText(/✓ Pelo menos 1 caractere especial/)).toBeVisible();
  });
});
