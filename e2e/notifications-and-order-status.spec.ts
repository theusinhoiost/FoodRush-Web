import { test, expect } from '@playwright/test';
import { createInitialMockState, setupApiMocks } from './helpers/api-mock';

test.describe('Notificações em Tempo Real (SSE) e Remoção do Simulador RabbitMQ', () => {
  test('deve exibir toast e sino de notificação ao Cliente e ocultar o Simulador RabbitMQ em /orders/:id', async ({
    page,
  }) => {
    const state = createInitialMockState();
    state.sseNotifications = [
      {
        id: 'notif-client-1',
        type: 'ORDER_STATUS_CHANGED',
        audience: 'CLIENT',
        orderId: 'ord-10000001',
        restaurantId: 'rest-001',
        customerId: '11111111-1111-1111-1111-111111111111',
        previousStatus: 'PAID',
        newStatus: 'PREPARING',
        title: 'Seu pedido está sendo preparado',
        message: 'A cozinha já está preparando o pedido #ord-1000.',
        occurredAt: new Date().toISOString(),
      },
    ];
    await setupApiMocks(page, state);

    await page.goto('/login');
    await page.getByRole('button', { name: /cliente@foodrush.com/i }).click();
    await expect(page).toHaveURL(/\/restaurants/);

    // Toast em tempo real deve aparecer na tela
    const toast = page.getByRole('status').filter({ hasText: 'Seu pedido está sendo preparado' });
    await expect(toast).toBeVisible();

    // Sino na navbar deve exibir contador "1" e abrir o dropdown com a notificação
    const bellButton = page.getByRole('button', { name: 'Notificações' });
    await expect(bellButton).toContainText('1');
    await bellButton.click();
    await expect(page.getByText('A cozinha já está preparando o pedido #ord-1000.').first()).toBeVisible();

    // Marcar como lidas zera o badge
    await page.getByRole('button', { name: 'Marcar lidas' }).click();
    await expect(bellButton).not.toContainText('1');

    // Abrir detalhes do pedido como Cliente -> NÃO deve ver Simulador RabbitMQ nem botões de avançar status
    await page.goto('/orders/ord-10000001');
    await expect(page.getByRole('heading', { name: 'Burger Rush Artesanal' })).toBeVisible();
    await expect(page.getByText(/Simulador RabbitMQ/i)).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Preparando', exact: true })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Entregue', exact: true })).toHaveCount(0);
  });

  test('deve notificar Restaurante sobre novo pedido pago com atalho para o KDS e manter controles operacionais em /orders/:id', async ({
    page,
  }) => {
    const state = createInitialMockState();
    state.sseNotifications = [
      {
        id: 'notif-rest-1',
        type: 'NEW_PAID_ORDER',
        audience: 'RESTAURANT',
        orderId: 'ord-10000001',
        restaurantId: 'rest-001',
        customerId: '11111111-1111-1111-1111-111111111111',
        previousStatus: 'CREATED',
        newStatus: 'PAID',
        title: 'Novo pedido pago (#ord-1000)',
        message: 'Novo pedido confirmado em Burger Rush Artesanal. Pronto para iniciar o preparo no KDS!',
        occurredAt: new Date().toISOString(),
      },
    ];
    await setupApiMocks(page, state);

    await page.goto('/login');
    await page.getByRole('button', { name: /restaurante@foodrush.com/i }).click();
    await expect(page).toHaveURL(/\/restaurants/);

    // Toast do restaurante com link direto para o KDS
    const toast = page.getByRole('status').filter({ hasText: 'Novo pedido pago (#ord-1000)' });
    await expect(toast).toBeVisible();
    await toast.getByRole('link', { name: /Abrir Painel KDS/i }).click();
    await expect(page).toHaveURL(/\/kds/);

    // Em /orders/:id, Restaurante ainda pode avançar status operacional, mas sem o texto "Simulador RabbitMQ"
    await page.goto('/orders/ord-10000001');
    await expect(page.getByText(/Simulador RabbitMQ/i)).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Preparando', exact: true })).toBeVisible();
  });

  test('deve tratar pedido CONFIRMED como pago para o Cliente em /orders/:id', async ({ page }) => {
    const state = createInitialMockState();
    state.orders[0].status = 'CONFIRMED';
    await setupApiMocks(page, state);

    await page.goto('/login');
    await page.fill('#email', 'cliente@foodrush.com');
    await page.fill('#password', '123456');
    await page.getByRole('button', { name: 'Entrar na Plataforma' }).click();
    await expect(page).toHaveURL(/\/restaurants/);

    await page.goto('/orders/ord-10000001');
    await expect(page.getByText('Pedido Confirmado', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: /^Cancelar \(/ })).toBeVisible();
  });
});
