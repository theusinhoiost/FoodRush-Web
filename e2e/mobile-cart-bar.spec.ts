import { test, expect, Page } from '@playwright/test';
import { setupApiMocks } from './helpers/api-mock';

/** A long menu, so the cart starts well below the first screen. */
async function openWithLongMenu(page: Page): Promise<void> {
  await setupApiMocks(page);
  const menu = Array.from({ length: 12 }, (_, i) => ({
    id: `dish-${i}`,
    restaurantId: 'rest-001',
    name: i === 0 ? 'Batata Rústica com Alecrim' : `Prato ${i}`,
    description: 'Porção individual',
    basePrice: 18.5,
    available: true,
    sizes: [],
    complementGroups: [],
  }));
  await page.route('**/restaurants/rest-001/menu', (route) => route.fulfill({ json: menu }));
}

async function addBatata(page: Page): Promise<void> {
  await openWithLongMenu(page);
  await page.goto('/restaurants/rest-001');
  const card = page.locator('[hlmCard]').filter({ hasText: 'Batata Rústica com Alecrim' }).first();
  await card.getByRole('button', { name: 'Adicionar' }).click();
  await page.getByRole('button', { name: /Confirmar e Adicionar à Sacola/i }).click();
}

test.describe('Barra da sacola no celular', () => {
  test.use({ viewport: { width: 390, height: 664 } });

  test('não aparece com a sacola vazia', async ({ page }) => {
    await openWithLongMenu(page);
    await page.goto('/restaurants/rest-001');
    await expect(page.getByText('Sua sacola está vazia')).toBeVisible();
    await expect(page.getByTestId('mobile-cart-bar')).toHaveCount(0);
  });

  test('fica no rodapé da tela com o total e leva até a sacola', async ({ page }) => {
    await addBatata(page);
    const bar = page.getByTestId('mobile-cart-bar');
    await page.getByRole('heading', { name: /^Cardápio/ }).evaluate((el) => el.scrollIntoView());

    await expect(page.getByRole('heading', { name: 'Sua Sacola' })).not.toBeInViewport();
    await expect(bar).toBeInViewport({ ratio: 1 });
    await expect(bar).toContainText('1 item');
    await expect(bar).toContainText(/25,40/); // 18,50 (prato) + 6,90 (taxa base)
    const box = (await bar.boundingBox())!;
    expect(Math.round(box.y + box.height)).toBe(664);

    await bar.getByRole('button', { name: /Ver sacola/ }).click();
    await expect(page.getByRole('heading', { name: 'Sua Sacola' })).toBeInViewport({ ratio: 1 });
    await expect(bar).not.toBeInViewport();
  });

  test('o carrinho do menu abre a sacola de qualquer tela', async ({ page }) => {
    await addBatata(page);
    const cart = page.getByTestId('navbar-cart');
    const heading = page.getByRole('heading', { name: 'Sua Sacola' });

    // Na própria página do restaurante
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(heading).not.toBeInViewport();
    await cart.click();
    await expect(heading).toBeInViewport({ ratio: 1 });

    // Vindo da lista e da página de outro restaurante
    for (const path of ['/restaurants', '/restaurants/rest-002']) {
      await page.goto(path);
      await cart.click();
      await expect(page).toHaveURL(/\/restaurants\/rest-001#checkout/);
      await expect(page.getByRole('heading', { name: 'Burger Rush Artesanal' })).toBeAttached();
      await expect(heading).toBeInViewport({ ratio: 1 });
    }
  });
});

test('não mostra a barra da sacola no desktop', async ({ page }) => {
  await addBatata(page);
  await expect(page.getByText('1x Batata Rústica com Alecrim')).toBeVisible();
  await expect(page.getByTestId('mobile-cart-bar')).toBeHidden();
});
