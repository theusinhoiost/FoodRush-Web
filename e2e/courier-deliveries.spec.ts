import { test, expect, Page } from '@playwright/test';
import { MockState, createInitialMockState, setupApiMocks } from './helpers/api-mock';

const COURIER = { id: '33333333-3333-3333-3333-333333333333', name: 'Lucas Entregador', phone: '11995556666' };

async function login(page: Page, email: string): Promise<void> {
  await page.goto('/login');
  await page.fill('#email', email);
  await page.fill('#password', '123456');
  await page.getByRole('button', { name: 'Entrar na Plataforma' }).click();
  await expect(page).not.toHaveURL(/\/login/);
}

function readyOrder(): MockState {
  const state = createInitialMockState();
  state.couriers = [COURIER];
  Object.assign(state.orders[0], { status: 'READY', deliveryCode: '4821', paymentMethod: 'CASH_ON_DELIVERY', changeFor: 50 });
  return state;
}

test.describe('Entregador por convite', () => {
  test('restaurante convida, entregador cria a conta pelo link e o convite não vale duas vezes', async ({ page }) => {
    const state = await setupApiMocks(page);
    await login(page, 'restaurante@foodrush.com');
    await page.goto('/profile');

    const team = page.getByTestId('courier-team');
    await expect(team).toContainText('Nenhum entregador na equipe');
    await team.getByRole('button', { name: 'Convidar entregador' }).click();
    const link = await team.locator('#courier-invite-link').inputValue();
    expect(link).toContain('/entregador/convite/convite-e2e');

    await page.evaluate(() => localStorage.clear());
    await page.goto(link);
    await expect(page.getByText(/convidou você para fazer entregas/)).toBeVisible();
    await page.fill('#name', 'Pedro Motoboy');
    await page.fill('#email', 'pedro@foodrush.com');
    await page.fill('#phone', '11981234567');
    await page.fill('#cpf', '15350946056');
    await page.fill('#password', 'FoodRush@2026');
    await page.check('#accept-terms');
    await page.getByRole('button', { name: 'Criar conta e entrar na equipe' }).click();
    await expect(page).toHaveURL(/\/entregas/);
    expect(state.couriers).toHaveLength(1);

    await page.goto(link);
    await expect(page.getByRole('alert')).toContainText('Convite inválido, expirado ou já utilizado');
  });

  test('entregador aceita, sai para entrega e conclui com o código do cliente', async ({ page }) => {
    const state = await setupApiMocks(page, readyOrder());
    await login(page, 'entregador@foodrush.com');
    await expect(page).toHaveURL(/\/entregas/);

    const available = page.getByTestId('available-deliveries');
    await expect(available).toContainText('Bela Vista');
    await expect(page.getByTestId('demo-deliveries')).toHaveCount(0);
    await expect(available).not.toContainText('Avenida Paulista');
    await expect(available).not.toContainText('Matheus Cliente');
    await available.getByRole('button', { name: 'Aceitar entrega' }).click();

    const mine = page.getByTestId('my-deliveries');
    await expect(mine).toContainText('Avenida Paulista, 1000');
    await expect(mine).toContainText(/Receber R\$\s?39[.,]80 em dinheiro/);
    await expect(mine.getByRole('link', { name: 'Abrir rota no Google Maps' })).toHaveAttribute('href', /google\.com\/maps\/dir\/.*Avenida%20Paulista/);
    await expect(mine.getByRole('link', { name: 'Abrir rota no Waze' })).toHaveAttribute('href', /waze\.com\/ul\?q=Avenida%20Paulista/);
    await expect(mine.getByRole('link', { name: 'Ligar' })).toHaveAttribute('href', 'tel:11991112222');
    await mine.getByRole('button', { name: 'Saí para entrega' }).click();

    await mine.getByLabel('Código informado pelo cliente').fill('0000');
    await mine.getByRole('button', { name: 'Entreguei' }).click();
    await expect(page.getByRole('alert')).toContainText('Código incorreto');
    await mine.getByLabel('Código informado pelo cliente').fill('4821');
    await mine.getByRole('button', { name: 'Entreguei' }).click();
    await expect(mine).toContainText('Nenhuma entrega com você agora');
    expect(state.orders[0].status).toBe('DELIVERED');

    await page.getByRole('button', { name: 'Ganhos e histórico' }).click();
    await expect(page.getByTestId('courier-earnings')).toContainText(/Hoje\s*R\$\s?6[.,]90\s*1 entrega/);
    await expect(page.getByTestId('courier-history')).toContainText('Bela Vista');
    await expect(page.getByTestId('demo-data')).toHaveCount(0);
  });

  test('entregador fica offline, deixa de ver entregas e volta', async ({ page }) => {
    await setupApiMocks(page, readyOrder());
    await login(page, 'entregador@foodrush.com');
    await page.goto('/entregas');
    const available = page.getByTestId('available-deliveries');
    const online = page.getByRole('switch', { name: 'Disponível para entregas' });
    await expect(available.getByRole('button', { name: 'Aceitar entrega' })).toBeVisible();

    await online.click();
    await expect(online).not.toBeChecked();
    await expect(available).toContainText('Fique online para ver as entregas disponíveis');
    await page.reload();
    await expect(online).not.toBeChecked();

    await online.click();
    await expect(available.getByRole('button', { name: 'Aceitar entrega' })).toBeVisible();
  });

  test('novo pedido aparece sem clicar em Atualizar', async ({ page }) => {
    const state = readyOrder();
    state.orders[0].status = 'PREPARING';
    await page.clock.install();
    await setupApiMocks(page, state);
    await login(page, 'entregador@foodrush.com');
    await expect(page.getByTestId('available-deliveries')).toContainText('Nenhum pedido pronto');
    state.orders[0].status = 'READY';
    await page.clock.runFor(21_000);
    await expect(page.getByTestId('available-deliveries')).toContainText('Bela Vista');
  });

  test('conta demo vê exemplos identificados e não altera nada', async ({ page }) => {
    const state = readyOrder();
    state.demoCourier = true;
    await setupApiMocks(page, state);
    await login(page, 'entregador@foodrush.com');
    await expect(page.getByTestId('demo-deliveries')).toContainText('Entregas de exemplo');
    await page.getByRole('switch').click();
    await expect(page.getByText(/desativada no modo demonstração/).first()).toBeVisible();
    await expect(page.getByRole('switch')).toBeChecked();
    await page.getByRole('button', { name: 'Aceitar entrega' }).click();
    await expect(page.getByTestId('my-deliveries')).toContainText('Nenhuma entrega com você agora');
    expect(state.orders[0].status).toBe('READY');

    await page.getByRole('button', { name: 'Ganhos e histórico' }).click();
    await expect(page.getByTestId('demo-data')).toContainText('Dados de demonstração');
  });

  test('entrega não concluída volta ao restaurante, que escolhe outro entregador no KDS', async ({ page }) => {
    const state = readyOrder();
    Object.assign(state.orders[0], { status: 'IN_ROUTE', courierId: COURIER.id, courierName: COURIER.name });
    await setupApiMocks(page, state);
    await login(page, 'entregador@foodrush.com');
    await page.getByRole('button', { name: 'Não consegui entregar' }).click();
    await page.getByRole('button', { name: 'Cliente ausente' }).click();
    await expect(page.getByTestId('available-deliveries')).toContainText('Nenhum pedido pronto');

    await page.evaluate(() => localStorage.clear());
    await login(page, 'restaurante@foodrush.com');
    await page.goto('/kds');
    await page.getByRole('button', { name: 'Pronto', exact: true }).click();
    await expect(page.getByText('Cliente ausente. Escolha um entregador')).toBeVisible();
    await page.getByLabel('Entregador:').selectOption({ label: COURIER.name });
    await expect(page.getByText(/Entrega devolvida/)).toHaveCount(0);
    expect(state.orders[0].courierId).toBe(COURIER.id);
  });

  test('cliente vê o código de entrega somente quando há entregador', async ({ page }) => {
    const state = readyOrder();
    await setupApiMocks(page, state);
    await login(page, 'cliente@foodrush.com');
    await page.goto(`/orders/${state.orders[0].id}`);
    await expect(page.getByText('Rastreamento do Pedido')).toBeVisible();
    await expect(page.getByTestId('delivery-code')).toHaveCount(0);

    state.orders[0].courierName = 'Lucas';
    await page.getByRole('button', { name: 'Atualizar Status' }).click();
    await expect(page.getByTestId('delivery-code')).toContainText('4821');
  });

  test('loja sem entregadores usa o KDS normalmente', async ({ page }) => {
    await setupApiMocks(page);
    await login(page, 'restaurante@foodrush.com');
    await page.goto('/kds');
    await expect(page.getByRole('button', { name: /Avançar para Em Preparo/ })).toBeVisible();
    await expect(page.getByLabel('Entregador:')).toHaveCount(0);
  });

  test('cliente não acessa entregas, KDS nem admin', async ({ page }) => {
    await setupApiMocks(page);
    await login(page, 'cliente@foodrush.com');
    for (const path of ['/entregas', '/kds', '/admin']) {
      await page.goto(path);
      await expect(page).toHaveURL(/\/restaurants/);
    }
  });
});
