import { test, expect, Page } from '@playwright/test';
import { createInitialMockState, setupApiMocks } from './helpers/api-mock';

async function loginAs(page: Page, email: string) {
  await page.goto('/login');
  await page.fill('#email', email);
  await page.fill('#password', '123456');
  await page.getByRole('button', { name: 'Entrar na Plataforma' }).click();
  await expect(page).toHaveURL(/\/restaurants/);
}

test.describe('Clientes sumidos (recompra assistida pelo WhatsApp)', () => {
  test('exibe resumo, filtra por 15/30/60 dias, monta mensagem com cupom e registra contato', async ({
    page,
  }) => {
    const state = createInitialMockState();
    const now = Date.now();
    state.inactiveCustomersByRestaurant = {
      'rest-001': [
        {
          customerId: 'cust-18',
          name: 'Fernanda Oliveira',
          phone: '5519999991111',
          lastOrderAt: new Date(now - 18 * 86400_000).toISOString(),
          daysSinceLastOrder: 18,
          totalOrders: 3,
          totalSpent: 150.0,
          averageTicket: 50.0,
          favoriteDish: 'Batata Rústica',
          lastContactedAt: null,
          demo: false,
        },
        {
          customerId: 'cust-35',
          name: 'Juliana Costa',
          phone: '5519999992222',
          lastOrderAt: new Date(now - 35 * 86400_000).toISOString(),
          daysSinceLastOrder: 35,
          totalOrders: 5,
          totalSpent: 325.0,
          averageTicket: 65.0,
          favoriteDish: 'Smash Classic Burger',
          lastContactedAt: null,
          demo: false,
        },
        {
          customerId: 'cust-70',
          name: 'Bruno Ferreira',
          phone: '5519999993333',
          lastOrderAt: new Date(now - 70 * 86400_000).toISOString(),
          daysSinceLastOrder: 70,
          totalOrders: 2,
          totalSpent: 110.0,
          averageTicket: 55.0,
          favoriteDish: 'Smash Classic Burger',
          lastContactedAt: new Date(now - 2 * 86400_000).toISOString(),
          demo: false,
        },
      ],
    };
    state.couponsByRestaurant = {
      'rest-001': [
        {
          id: 'coup-1',
          code: 'VOLTE10',
          description: '10% OFF para retorno',
          scope: 'RESTAURANT',
          restaurantId: 'rest-001',
          restaurantName: 'Burger Rush Artesanal',
          discountType: 'PERCENTAGE',
          discountValue: 10,
          minOrderValue: 30,
          currentUses: 1,
          maxUses: 100,
          maxUsesPerUser: 1,
          active: true,
          createdAt: new Date().toISOString(),
        },
      ],
    };

    await setupApiMocks(page, state);
    await loginAs(page, 'restaurante@foodrush.com');

    await page.locator('header').getByRole('link', { name: 'Clientes sumidos' }).click();
    await expect(page).toHaveURL(/\/clientes-sumidos/);

    // Cards de resumo (15d=3, 30d=2, 60d=1)
    await expect(page.getByTestId('summary-card-15')).toContainText('3');
    await expect(page.getByTestId('summary-card-30')).toContainText('2');
    await expect(page.getByTestId('summary-card-60')).toContainText('1');
    await expect(page.getByTestId('summary-card-revenue')).toContainText('435,00');

    // Filtro padrão = 30 dias -> Juliana e Bruno aparecem; Fernanda (18d) não
    await expect(page.getByTestId('customer-row-cust-35')).toBeVisible();
    await expect(page.getByTestId('customer-row-cust-70')).toBeVisible();
    await expect(page.getByTestId('customer-row-cust-18')).toHaveCount(0);

    // Toggle "ocultar contatados nos últimos 7 dias" oculta Bruno (contatado há 2 dias)
    await page.getByTestId('hide-recent-toggle').check();
    await expect(page.getByTestId('customer-row-cust-70')).toHaveCount(0);
    await expect(page.getByTestId('customer-row-cust-35')).toBeVisible();
    await page.getByTestId('hide-recent-toggle').uncheck();

    // Captura chamada de window.open para validar URL wa.me sem abrir popup externo
    await page.evaluate(() => {
      (window as any).__openedUrls = [];
      window.open = ((url?: string | URL) => {
        (window as any).__openedUrls.push(String(url));
        return null;
      }) as typeof window.open;
    });

    // Abrir modal para Juliana, incluir cupom e disparar WhatsApp
    await page.getByTestId('customer-row-cust-35').getByTestId('whatsapp-action-btn').click();
    await expect(page.getByTestId('whatsapp-modal')).toBeVisible();

    const textarea = page.getByTestId('whatsapp-message-textarea');
    await expect(textarea).toHaveValue(/Oi Juliana!.*Burger Rush Artesanal.*Smash Classic Burger/);

    await page.getByTestId('include-coupon-checkbox').check();
    await expect(textarea).toHaveValue(/VOLTE10/);

    await page.getByTestId('confirm-open-whatsapp-btn').click();
    await expect(page.getByTestId('whatsapp-modal')).toHaveCount(0);
    await expect(page.getByTestId('contact-feedback')).toContainText('Contato registrado para Juliana Costa');
    await expect(page.getByTestId('customer-row-cust-35')).toContainText('Contatado hoje');

    const openedUrls: string[] = await page.evaluate(() => (window as any).__openedUrls);
    expect(openedUrls).toHaveLength(1);
    expect(openedUrls[0]).toContain('https://wa.me/5519999992222?text=');
    expect(decodeURIComponent(openedUrls[0])).toContain('VOLTE10');

    // Trocar filtro para 15 dias exibe Fernanda (18d)
    await page.getByTestId('filter-days-15').click();
    await expect(page.getByTestId('customer-row-cust-18')).toBeVisible();
  });

  test('exibe aviso de Modo Demonstração ao tentar registrar contato em conta demo', async ({
    page,
  }) => {
    const state = createInitialMockState();
    state.demoRestaurant = true;
    state.inactiveCustomersByRestaurant = {
      'rest-001': [
        {
          customerId: 'demo-1',
          name: 'Fernanda Exemplo',
          phone: '5511900000001',
          lastOrderAt: new Date(Date.now() - 40 * 86400_000).toISOString(),
          daysSinceLastOrder: 40,
          totalOrders: 4,
          totalSpent: 200.0,
          averageTicket: 50.0,
          favoriteDish: 'Smash Classic Burger',
          lastContactedAt: null,
          demo: true,
        },
      ],
    };

    await setupApiMocks(page, state);
    await loginAs(page, 'restaurante@foodrush.com');

    await page.goto('/clientes-sumidos');
    await expect(page.getByTestId('demo-preview-banner')).toBeVisible();

    await page.evaluate(() => {
      window.open = (() => null) as typeof window.open;
    });

    await page.getByTestId('customer-row-demo-1').getByTestId('whatsapp-action-btn').click();
    await page.getByTestId('confirm-open-whatsapp-btn').click();

    await expect(page.getByText('Modo Demonstração', { exact: true })).toBeVisible();
    await expect(page.getByTestId('whatsapp-modal')).toHaveCount(0);
    await expect(page.getByTestId('customer-row-demo-1').getByTestId('recent-contact-badge')).toHaveCount(0);
  });

  test('cliente não vê link nem acessa /clientes-sumidos', async ({ page }) => {
    await setupApiMocks(page);
    await loginAs(page, 'cliente@foodrush.com');

    await expect(page.locator('header').getByText('Clientes sumidos')).toHaveCount(0);
    await page.goto('/clientes-sumidos');
    await expect(page).toHaveURL(/\/restaurants/);
  });
});
