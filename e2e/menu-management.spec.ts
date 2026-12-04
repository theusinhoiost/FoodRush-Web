import { test, expect } from '@playwright/test';
import { generateUniquePhone, generateValidCnpj } from './helpers/generators';

test.describe('Gestão de Restaurante e Cardápio (Spring Boot Localhost)', () => {
  test.describe.configure({ mode: 'serial' });

  const initialDishName = `Burger E2E Especial ${Date.now()}`;
  const editedDishName = `${initialDishName} Editado`;

  test('deve permitir ao Restaurante adicionar um novo prato ao cardápio', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: /Restaurante restaurante@foodrush.com/i }).click();
    await expect(page).toHaveURL(/\/restaurants/);

    // Abrir o cardápio do FoodRush Burger Artesanal
    await page.getByRole('link', { name: 'FoodRush Burger Artesanal' }).click();
    await expect(
      page.getByRole('heading', { name: 'FoodRush Burger Artesanal' })
    ).toBeVisible();

    // Abrir formulário de novo prato
    await page.getByRole('button', { name: /Adicionar Prato ao Cardápio/i }).click();
    await expect(
      page.getByRole('heading', { name: 'Cadastrar Novo Prato no Cardápio' })
    ).toBeVisible();

    // Preencher dados do novo prato
    await page.getByPlaceholder('Ex: Smash Bacon Duplo').fill(initialDishName);
    await page
      .getByPlaceholder('Pão brioche, 2x carnes 90g, queijo cheddar e bacon crocante')
      .fill('Pão australiano, duplo smash 100g, muito cheddar cremoso e cebola caramelizada');

    await page.locator('input[formControlName="basePrice"]').fill('38.90');
    await page.getByPlaceholder('Ex: Tradicional 180g').first().fill('Duplo 200g');

    // Fazer upload da imagem do prato (PNG válido)
    await page.locator('#dish-image-input').setInputFiles('public/favicon-32x32.png');

    // Salvar prato
    await page.getByRole('button', { name: /Salvar Prato no Cardápio/i }).click();

    // Verificar que o prato e sua imagem foram adicionados à lista
    await expect(page.getByRole('heading', { name: initialDishName })).toBeVisible();
    await expect(page.getByText(/Foto do prato .* enviada com sucesso!/i)).toBeVisible();
    const createdCard = page.locator('[hlmCard]').filter({ hasText: initialDishName }).first();
    await expect(createdCard.locator('img')).toBeVisible();
  });

  test('deve permitir ao Restaurante fazer upload da foto de capa/logo da loja', async ({
    page,
  }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: /Restaurante restaurante@foodrush.com/i }).click();
    await page.getByRole('link', { name: 'FoodRush Burger Artesanal' }).click();

    await expect(
      page.getByRole('heading', { name: 'FoodRush Burger Artesanal' })
    ).toBeVisible();

    // Enviar imagem da loja via #restaurant-image-input e confirmar no modal de pré-visualização
    await page.locator('#restaurant-image-input').setInputFiles('public/favicon-32x32.png');
    await page.getByRole('dialog').getByRole('button', { name: /Confirmar e Enviar/i }).click();

    await expect(
      page.getByText('Foto do restaurante atualizada com sucesso!')
    ).toBeVisible();
  });

  test('deve permitir ao Restaurante fazer upload do banner de capa da loja', async ({
    page,
  }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: /Restaurante restaurante@foodrush.com/i }).click();
    await page.getByRole('link', { name: 'FoodRush Burger Artesanal' }).click();

    await expect(
      page.getByRole('heading', { name: 'FoodRush Burger Artesanal' })
    ).toBeVisible();

    // Enviar banner da loja via #restaurant-banner-input e confirmar no modal de pré-visualização
    await page.locator('#restaurant-banner-input').setInputFiles('public/favicon-32x32.png');
    await page.getByRole('dialog').getByRole('button', { name: /Confirmar e Enviar/i }).click();

    await expect(
      page.getByText('Banner do restaurante atualizado com sucesso!')
    ).toBeVisible();
    await expect(
      page.locator('img[alt="Banner de FoodRush Burger Artesanal"]')
    ).toBeVisible();
  });

  test('deve permitir ao Restaurante editar o prato recém-criado no cardápio', async ({
    page,
  }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: /Restaurante restaurante@foodrush.com/i }).click();
    await page.getByRole('link', { name: 'FoodRush Burger Artesanal' }).click();

    await expect(page.getByRole('heading', { name: initialDishName })).toBeVisible();

    const dishCard = page.locator('[hlmCard]').filter({ hasText: initialDishName }).first();
    await dishCard.getByRole('button', { name: 'Editar' }).click();

    await expect(page.getByRole('heading', { name: 'Editar Prato do Cardápio' })).toBeVisible();

    // Alterar nome, descrição e preço do prato
    await page.locator('input[formControlName="name"]').fill(editedDishName);
    await page
      .locator('input[formControlName="description"]')
      .fill('Receita atualizada no teste E2E com blend angus certificado');
    await page.locator('input[formControlName="basePrice"]').fill('42.50');

    await page.getByRole('button', { name: /Salvar Alterações do Prato/i }).click();

    // Validar que o cardápio reflete as alterações
    await expect(page.getByRole('heading', { name: editedDishName })).toBeVisible();
    await expect(
      page.getByText('Receita atualizada no teste E2E com blend angus certificado')
    ).toBeVisible();
  });

  test('deve permitir ao Restaurante pausar e reativar o prato do cardápio', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: /Restaurante restaurante@foodrush.com/i }).click();
    await page.getByRole('link', { name: 'FoodRush Burger Artesanal' }).click();

    const dishCard = page.locator('[hlmCard]').filter({ hasText: editedDishName }).first();
    await expect(dishCard).toBeVisible();

    // Pausar o prato
    await dishCard.getByRole('button', { name: 'Pausar' }).click();
    await expect(dishCard.getByText('Indisponível')).toBeVisible();
    await expect(dishCard.getByRole('button', { name: 'Ativar' })).toBeVisible();

    // Reativar o prato
    await dishCard.getByRole('button', { name: 'Ativar' }).click();
    await expect(dishCard.getByText('Indisponível')).toHaveCount(0);
    await expect(dishCard.getByRole('button', { name: 'Pausar' })).toBeVisible();
  });

  test('deve permitir ao Restaurante remover (excluir) o prato do cardápio', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: /Restaurante restaurante@foodrush.com/i }).click();
    await page.getByRole('link', { name: 'FoodRush Burger Artesanal' }).click();

    const dishCard = page.locator('[hlmCard]').filter({ hasText: editedDishName }).first();
    await expect(dishCard).toBeVisible();

    // Excluir o prato e confirmar no modal de exclusão
    await dishCard.getByRole('button', { name: 'Excluir' }).click();
    const deleteDialog = page.getByRole('dialog');
    await expect(deleteDialog).toBeVisible();
    await deleteDialog.getByRole('button', { name: 'Excluir Prato' }).click();

    await expect(page.getByRole('heading', { name: editedDishName })).toHaveCount(0);
  });

  test('deve impedir que o perfil Cliente veja botões de adicionar, editar, pausar ou excluir prato (RBAC)', async ({
    page,
  }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: /Cliente cliente@foodrush.com/i }).click();
    await page.getByRole('link', { name: 'FoodRush Burger Artesanal' }).click();

    await expect(
      page.getByRole('heading', { name: 'FoodRush Burger Artesanal' })
    ).toBeVisible();
    await expect(page.getByRole('button', { name: /Adicionar Prato ao Cardápio/i })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Editar' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Pausar' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Excluir' })).toHaveCount(0);
  });

  test('deve restringir fechamento de loja e edição de cardápio apenas ao proprietário do restaurante', async ({
    page,
  }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: /Restaurante restaurante@foodrush.com/i }).click();
    await expect(page).toHaveURL(/\/restaurants/);

    // Carlos é dono da FoodRush Burger Artesanal -> vê o botão Fechar/Abrir Loja
    const burgerCard = page
      .locator('[hlmCard]')
      .filter({ hasText: 'FoodRush Burger Artesanal' })
      .first();
    await expect(burgerCard.getByRole('button', { name: /Fechar Loja|Abrir Loja/i })).toBeVisible();

    // Pizzaria Bella Napoli pertence a outro proprietário -> NÃO vê o botão Fechar/Abrir Loja
    const pizzaCard = page
      .locator('[hlmCard]')
      .filter({ hasText: 'Pizzaria Bella Napoli' })
      .first();
    await expect(pizzaCard.getByRole('button', { name: /Fechar Loja|Abrir Loja/i })).toHaveCount(0);

    // Ao entrar na Pizzaria Bella Napoli, também não vê ações de gestão do cardápio
    await page.getByRole('link', { name: 'Pizzaria Bella Napoli' }).click();
    await expect(page.getByRole('heading', { name: 'Pizzaria Bella Napoli' })).toBeVisible();
    await expect(page.getByRole('button', { name: /Adicionar Prato ao Cardápio/i })).toHaveCount(0);
  });

  test('deve permitir ao Admin abrir/fechar loja e cadastrar um novo restaurante parceiro', async ({
    page,
  }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: /Admin admin@foodrush.com/i }).click();
    await expect(page).toHaveURL(/\/restaurants/);

    // Alternar status de Aberto para Fechado e depois reabrir para manter o estado limpo
    const pizzaCard = page
      .locator('[hlmCard]')
      .filter({ hasText: 'Pizzaria Bella Napoli' })
      .first();
    await expect(pizzaCard.getByRole('button', { name: 'Fechar Loja' })).toBeVisible();
    await pizzaCard.getByRole('button', { name: 'Fechar Loja' }).click();
    await expect(pizzaCard.getByRole('button', { name: 'Abrir Loja' })).toBeVisible();

    // Reabrir a loja
    await pizzaCard.getByRole('button', { name: 'Abrir Loja' }).click();
    await expect(pizzaCard.getByRole('button', { name: 'Fechar Loja' })).toBeVisible();

    // Navegar para cadastro de restaurante pelo banner "Tem um restaurante? Cadastrar"
    await page.getByRole('link', { name: 'Cadastrar' }).click();
    await expect(
      page.getByRole('heading', { name: 'Cadastrar Restaurante Parceiro' })
    ).toBeVisible();

    await page.locator('#tradeName').fill(`Sushi Tokyo E2E ${Date.now()}`);
    await page.locator('#cnpj').fill(generateValidCnpj());
    await page.locator('#phone').fill(generateUniquePhone());
    await page.locator('#baseDeliveryFee').fill('7.50');
    await page.locator('#cep').fill('01310-100');
    await page.locator('#number').fill('500');

    await page.getByRole('button', { name: /Cadastrar Restaurante/i }).click();
    await expect(page.getByText(/cadastrado com sucesso/i)).toBeVisible({ timeout: 10000 });
  });
});
