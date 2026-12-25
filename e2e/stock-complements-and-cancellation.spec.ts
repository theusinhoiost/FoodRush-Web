import { test, expect } from '@playwright/test';
import { createInitialMockState, setupApiMocks } from './helpers/api-mock';

test.describe('Builder de Tamanhos/Complementos, Alertas de Estoque e Cancelamento de Pedidos', () => {
  test('deve criar prato com múltiplos tamanhos e grupo de complementos obrigatório no builder dinâmico', async ({
    page,
  }) => {
    await setupApiMocks(page);

    await page.goto('/login');
    await page.getByRole('button', { name: /restaurante@foodrush.com/i }).click();
    await page.getByRole('link', { name: 'Burger Rush Artesanal' }).click();
    await expect(page.getByRole('heading', { name: 'Burger Rush Artesanal' })).toBeVisible();

    await page.getByRole('button', { name: /Adicionar Prato ao Cardápio/i }).click();
    await expect(
      page.getByRole('heading', { name: 'Cadastrar Novo Prato no Cardápio' })
    ).toBeVisible();

    // Preencher dados básicos do prato
    await page.getByPlaceholder('Ex: Smash Bacon Duplo').fill('Combo Artesanal Builder');
    await page.locator('input[formControlName="basePrice"]').fill('34.90');
    await page
      .getByPlaceholder('Pão brioche, 2x carnes 90g, queijo cheddar e bacon crocante')
      .fill('Hambúrguer artesanal com escolha de tamanho e molho obrigatório');

    // Adicionar segundo tamanho no builder dinâmico
    await page.getByRole('button', { name: /Adicionar Tamanho/i }).click();
    const sizeNameInputs = page.getByPlaceholder('Ex: Tradicional 180g');
    await expect(sizeNameInputs).toHaveCount(2);
    await sizeNameInputs.nth(0).fill('Simples 150g');
    await sizeNameInputs.nth(1).fill('Duplo 300g');

    // Adicionar grupo de complementos obrigatório com 2 opções
    await page.getByRole('button', { name: /Adicionar Grupo/i }).click();
    await page.getByPlaceholder('Ex: Escolha seu Molho').fill('Escolha seu Molho');
    await page.locator('#group-required-0').check();

    const optionNameInputs = page.getByPlaceholder('Ex: Bacon Crocante');
    await optionNameInputs.nth(0).fill('Maionese Defumada');
    await page.getByRole('button', { name: /Adicionar Opção/i }).click();
    await expect(optionNameInputs).toHaveCount(2);
    await optionNameInputs.nth(1).fill('Barbecue Artesanal');

    // Salvar prato
    await page.getByRole('button', { name: /Salvar Prato no Cardápio/i }).click();

    // Verificar card criado com 2 tamanhos e 1 grupo de adicionais
    const createdCard = page
      .locator('[hlmCard]')
      .filter({ hasText: 'Combo Artesanal Builder' })
      .first();
    await expect(createdCard).toBeVisible();
    await expect(createdCard.getByText('2 opção(ões) de tamanho')).toBeVisible();
    await expect(createdCard.getByText('1 grupo(s) de adicionais')).toBeVisible();
  });

  test('deve exibir alerta de estoque baixo e permitir ajustar estoque e limite pelo modal', async ({
    page,
  }) => {
    await setupApiMocks(page);

    await page.goto('/login');
    await page.getByRole('button', { name: /restaurante@foodrush.com/i }).click();
    await page.getByRole('link', { name: 'Burger Rush Artesanal' }).click();

    // No estado inicial mockado, "Smash Classic Burger (Monstro Triplo 270g)" tem 2/20 (10%) <= 20%
    await expect(page.getByText(/Alerta de Estoque Baixo \(1 variação\)/i)).toBeVisible();
    await expect(page.getByText(/Monstro Triplo 270g/i)).toBeVisible();

    // Clicar no alerta para abrir o modal de ajuste de estoque
    await page.getByRole('button', { name: /Monstro Triplo 270g.*Ajustar/i }).click();
    await expect(page.getByRole('heading', { name: 'Configurar Estoque e Alerta' })).toBeVisible();

    // Repor estoque para 18 unidades (90% de 20)
    const modal = page.locator('.fixed.inset-0');
    await modal.locator('input[type="number"]').nth(0).fill('18');
    await modal.getByRole('button', { name: /Salvar Estoque/i }).click();

    // Modal deve fechar e alerta de estoque baixo deve desaparecer
    await expect(page.getByRole('heading', { name: 'Configurar Estoque e Alerta' })).toHaveCount(0);
    await expect(page.getByText(/Alerta de Estoque Baixo/i)).toHaveCount(0);
  });

  test('deve permitir ao Cliente cancelar pedido pago dentro do prazo de 5 minutos com aviso de estorno', async ({
    page,
  }) => {
    await setupApiMocks(page);

    await page.goto('/login');
    await page.getByRole('button', { name: /cliente@foodrush.com/i }).click();
    await expect(page).toHaveURL(/\/restaurants/);

    // Abrir pedido mockado (status PAID, criado agora -> dentro do prazo de 5 min)
    await page.goto('/orders/ord-10000001');
    await expect(page.getByRole('heading', { name: 'Burger Rush Artesanal' })).toBeVisible();

    // Botão de cancelar com contagem regressiva (MM:SS)
    const cancelBtn = page.getByRole('button', { name: /Cancelar \(\d{2}:\d{2}\)/i });
    await expect(cancelBtn).toBeVisible();
    await cancelBtn.click();

    // Modal de confirmação do cliente
    await expect(
      page.getByRole('heading', { name: 'Confirmar Cancelamento do Pedido' })
    ).toBeVisible();
    await expect(page.getByText(/dentro do prazo de 5 minutos/i)).toBeVisible();

    await page.getByPlaceholder('Ex: Pedi o item errado').fill('Pedi o tamanho errado');
    await page.getByRole('button', { name: /Confirmar Cancelamento/i }).click();

    // Banner de cancelamento + motivo + estorno automático
    await expect(page.getByText('Pedido Cancelado pelo Cliente')).toBeVisible();
    await expect(page.getByText('Pedi o tamanho errado')).toBeVisible();
    await expect(
      page.getByText('Estorno automático solicitado no Mercado Pago com sucesso.')
    ).toBeVisible();
  });

  test('deve exigir motivo obrigatório (ou motivo rápido) quando o Restaurante cancela um pedido', async ({
    page,
  }) => {
    await setupApiMocks(page);

    await page.goto('/login');
    await page.getByRole('button', { name: /restaurante@foodrush.com/i }).click();
    await expect(page).toHaveURL(/\/restaurants/);

    await page.goto('/orders/ord-10000001');
    await expect(page.getByRole('heading', { name: 'Burger Rush Artesanal' })).toBeVisible();

    await page.getByRole('button', { name: 'Cancelar Pedido' }).click();
    await expect(
      page.getByRole('heading', { name: 'Confirmar Cancelamento do Pedido' })
    ).toBeVisible();

    // Sem motivo, botão de confirmar deve estar desabilitado para Restaurante
    const confirmCancelBtn = page.getByRole('button', { name: /Confirmar Cancelamento/i });
    await expect(confirmCancelBtn).toBeDisabled();

    // Selecionar motivo rápido
    await page.getByRole('button', { name: 'Ingrediente principal esgotado' }).click();
    await expect(confirmCancelBtn).toBeEnabled();
    await confirmCancelBtn.click();

    await expect(page.getByText('Pedido Cancelado pelo Restaurante')).toBeVisible();
    await expect(page.getByText('Ingrediente principal esgotado')).toBeVisible();
  });

  test('deve desabilitar item completamente esgotado e tamanho sem estoque para o Cliente', async ({
    page,
  }) => {
    const state = createInitialMockState();
    // Zerar estoque de um tamanho do Smash Classic Burger
    state.menuByRestaurant['rest-001'][0].sizes[1].stockQuantity = 0;
    // Adicionar um prato completamente esgotado
    state.menuByRestaurant['rest-001'].push({
      id: 'dish-soldout',
      restaurantId: 'rest-001',
      name: 'Milkshake Especial Esgotado',
      description: 'Edição limitada esgotada hoje',
      basePrice: 22.0,
      available: true,
      sizes: [
        {
          id: 'size-soldout-1',
          name: 'Copo 400ml',
          price: 22.0,
          stockQuantity: 0,
          initialStock: 10,
          lowStockAlertPercent: 20,
          stockPercent: 0,
          lowStock: true,
          available: true,
        },
      ],
      complementGroups: [],
    });

    await setupApiMocks(page, state);

    await page.goto('/restaurants/rest-001');
    await expect(page.getByRole('heading', { name: 'Burger Rush Artesanal' })).toBeVisible();

    // 1. Prato completamente esgotado deve exibir badge "Esgotado" e botão desabilitado
    const soldOutCard = page
      .locator('[hlmCard]')
      .filter({ hasText: 'Milkshake Especial Esgotado' })
      .first();
    await expect(soldOutCard).toBeVisible();
    const soldOutBtn = soldOutCard.getByRole('button', { name: 'Esgotado' });
    await expect(soldOutBtn).toBeDisabled();

    // 2. Prato com um tamanho esgotado e outro disponível deve desabilitar apenas o tamanho esgotado
    const smashCard = page
      .locator('[hlmCard]')
      .filter({ hasText: 'Smash Classic Burger' })
      .first();
    await smashCard.getByRole('button', { name: 'Adicionar' }).click();

    const outOfStockSizeRadio = smashCard
      .locator('label')
      .filter({ hasText: 'Monstro Triplo 270g' })
      .locator('input[type="radio"]');
    await expect(outOfStockSizeRadio).toBeDisabled();
    await expect(
      smashCard.locator('label').filter({ hasText: 'Monstro Triplo 270g' }).getByText('Esgotado')
    ).toBeVisible();
  });

  test('prato pausado continua visível para a loja depois de recarregar e pode ser reativado', async ({ page }) => {
    await setupApiMocks(page);
    await page.goto('/login');
    await page.fill('#email', 'restaurante@foodrush.com');
    await page.fill('#password', '123456');
    await page.getByRole('button', { name: 'Entrar na Plataforma' }).click();
    await expect(page).not.toHaveURL(/login/);

    await page.goto('/restaurants/rest-001');
    const card = page.locator('[hlmCard]').filter({ hasText: 'Batata Rústica com Alecrim' }).first();
    await card.getByRole('button', { name: 'Pausar' }).click();
    await expect(card.getByRole('button', { name: 'Ativar' })).toBeVisible();

    await page.reload();
    await card.getByRole('button', { name: 'Ativar' }).click();
    await expect(card.getByRole('button', { name: 'Pausar' })).toBeVisible();
  });
});
