import { expect, Page, test } from '@playwright/test';
import { setupApiMocks } from './helpers/api-mock';

/** Abre a página pré-renderizada segurando o JavaScript, como numa internet lenta. */
async function openBeforeScripts(page: Page, url: string): Promise<() => void> {
  await setupApiMocks(page);
  let release!: () => void;
  const released = new Promise<void>((resolve) => (release = resolve));
  await page.route(
    (u) => u.pathname.endsWith('.js'),
    async (route) => {
      await released;
      await route.continue();
    }
  );
  await page.goto(url, { waitUntil: 'commit' });
  return release;
}

test.describe('Internet lenta: o que foi digitado antes de a página carregar continua lá', () => {
  test('login', async ({ page }) => {
    const release = await openBeforeScripts(page, '/login');
    await page.fill('#email', 'entregador@foodrush.com');
    await page.fill('#password', '123456');
    const submit = page.getByRole('button', { name: 'Entrar na Plataforma' });
    await expect(submit).toBeDisabled();
    release();

    await expect(submit).toBeEnabled();
    await expect(page.locator('#email')).toHaveValue('entregador@foodrush.com');
    await submit.click();
    await expect(page).toHaveURL(/\/entregas/);
  });

  test('recuperar senha', async ({ page }) => {
    const release = await openBeforeScripts(page, '/forgot-password');
    await page.fill('#identifier', 'ana@exemplo.com');
    release();
    await expect(page.getByRole('button', { name: 'Enviar código por e-mail' })).toBeEnabled();
    await expect(page.locator('#identifier')).toHaveValue('ana@exemplo.com');
  });

  for (const url of ['/register/client', '/register/restaurant']) {
    test(`cadastro ${url}`, async ({ page }) => {
      const release = await openBeforeScripts(page, url);
      const fields = page.locator('form input[formcontrolname]:not([type=checkbox])');
      await expect(fields.first()).toBeVisible();
      const typed: string[] = [];
      for (const [i, input] of (await fields.all()).entries()) {
        typed.push(`${i + 1}`);
        await input.fill(typed[i]);
      }
      const terms = page.locator('form input[type=checkbox][formcontrolname]');
      const hasTerms = (await terms.count()) > 0;
      if (hasTerms) await terms.check();
      release();

      await expect(page.locator('form.ng-dirty')).toBeVisible();
      for (const [i, value] of typed.entries()) await expect(fields.nth(i)).toHaveValue(value);
      if (hasTerms) await expect(terms).toBeChecked();
    });
  }
});
