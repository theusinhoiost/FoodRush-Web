import { test, expect } from '@playwright/test';
import { generateUniquePhone, generateValidCpf } from './helpers/generators';

test.describe('Autenticação e Criação de Contas (Spring Boot Localhost)', () => {
  test('deve criar uma nova conta de Cliente com preview de CEP e autenticar automaticamente', async ({
    page,
  }) => {
    const uniqueEmail = `joao.e2e.${Date.now()}@foodrush.com`;
    const validCpf = generateValidCpf();
    const uniquePhone = generateUniquePhone();

    await page.goto('/register/client');

    await expect(page.getByRole('heading', { name: 'Criar Nova Conta' })).toBeVisible();

    await page.locator('#name').fill('João E2E Silva');
    await page.locator('#email').fill(uniqueEmail);
    await page.locator('#phone').fill(uniquePhone);
    await page.locator('#cpf').fill(validCpf);
    await page.locator('#password').fill('123456');

    await page.locator('#cep').fill('01310-100');
    await page.locator('#number').fill('1000');
    await page.locator('#complement').fill('Apto 12');

    // Simular / Ver no Mapa (Geocode via CEP no Spring Boot)
    await page.getByRole('button', { name: /Simular \/ Ver no Mapa/i }).click();
    await expect(page.getByText(/Preview do Endereço Resolvido/i)).toBeVisible({ timeout: 10000 });
    await expect(page.getByText(/Avenida Paulista/i)).toBeVisible();

    // Aceitar Termos de Uso e Política de Privacidade
    await page.locator('#accept-terms-checkbox').check();

    // Submeter cadastro como Cliente
    await page.getByRole('button', { name: /Cadastrar como Cliente/i }).click();

    // O sistema autentica automaticamente após o cadastro e redireciona para /restaurants
    await expect(page).toHaveURL(/\/restaurants/, { timeout: 10000 });
    await expect(page.locator('header')).toContainText('João E2E Silva');
  });

  test('deve permitir alternar perfil para Restaurante ou Entregador na criação de conta', async ({
    page,
  }) => {
    const uniqueEmail = `courier.e2e.${Date.now()}@foodrush.com`;
    const validCpf = generateValidCpf();
    const uniquePhone = generateUniquePhone();

    await page.goto('/register/client');

    // Selecionar perfil Restaurante
    await page.getByRole('button', { name: 'Restaurante' }).click();
    await expect(
      page.getByRole('button', { name: /Cadastrar como Restaurante/i })
    ).toBeVisible();

    // Selecionar perfil Entregador
    await page.getByRole('button', { name: 'Entregador' }).click();
    await expect(
      page.getByRole('button', { name: /Cadastrar como Entregador/i })
    ).toBeVisible();

    await page.locator('#name').fill('Pedro Courier E2E');
    await page.locator('#email').fill(uniqueEmail);
    await page.locator('#phone').fill(uniquePhone);
    await page.locator('#cpf').fill(validCpf);
    await page.locator('#password').fill('123456');

    await page.locator('#accept-terms-checkbox').check();
    await page.getByRole('button', { name: /Cadastrar como Entregador/i }).click();
    await expect(page).toHaveURL(/\/restaurants/, { timeout: 10000 });
    await expect(page.locator('header')).toContainText('Pedro Courier E2E');
  });

  test('deve exibir mensagem de erro ao tentar login com credenciais inválidas', async ({
    page,
  }) => {
    await page.goto('/login');

    await page.locator('#email').fill('inexistente@foodrush.com');
    await page.locator('#password').fill('senha-errada');
    await page.getByRole('button', { name: /Entrar na Plataforma/i }).click();

    await expect(page.locator('.text-destructive').first()).toBeVisible();
  });

  test('deve realizar login manual como Cliente e fazer logout', async ({ page }) => {
    await page.goto('/login');

    await page.locator('#email').fill('cliente@foodrush.com');
    await page.locator('#password').fill('123456');
    await page.getByRole('button', { name: /Entrar na Plataforma/i }).click();

    await expect(page).toHaveURL(/\/restaurants/);
    await expect(page.locator('header')).toContainText('Matheus Cliente');
    await expect(page.locator('header')).toContainText('CLIENT');

    // Cliente não deve ver "Painel KDS"
    await expect(page.locator('header').getByText('Painel KDS')).toHaveCount(0);

    // Fazer Logout
    await page.getByRole('button', { name: /Sair/i }).click();
    await expect(page.locator('header').getByRole('link', { name: /Entrar/i })).toBeVisible();
  });

  test('deve realizar login rápido (Seed) como Restaurante e exibir Painel KDS na navbar', async ({
    page,
  }) => {
    await page.goto('/login');

    await page.getByRole('button', { name: /Restaurante restaurante@foodrush.com/i }).click();

    await expect(page).toHaveURL(/\/restaurants/);
    await expect(page.locator('header')).toContainText('Carlos Proprietário');
    await expect(page.locator('header')).toContainText('RESTAURANT');
    await expect(page.locator('header').getByRole('link', { name: /Painel KDS/i })).toBeVisible();
  });

  test('deve permitir ao usuário fazer upload da foto de perfil (avatar) em /profile e sincronizar na navbar', async ({
    page,
  }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: /Cliente cliente@foodrush.com/i }).click();
    await expect(page).toHaveURL(/\/restaurants/);

    await page.locator('header').getByRole('link', { name: /Meu Perfil/i }).click();
    await expect(page).toHaveURL(/\/profile/);

    // Fazer upload do avatar do usuário e confirmar no modal de pré-visualização
    await page.locator('#avatar-image-input').setInputFiles('public/favicon-32x32.png');
    await page.getByRole('dialog').getByRole('button', { name: /Confirmar e Enviar/i }).click();

    await expect(page.getByText('Foto de perfil atualizada com sucesso!')).toBeVisible();
    // Verificar que o avatar na navbar também exibe a tag <img> com a foto atualizada
    await expect(page.locator('header img[alt="Matheus Cliente"]')).toBeVisible();
  });

  test('deve permitir ao Admin acessar /admin sem deslogar e visualizar as métricas da plataforma', async ({
    page,
  }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: /Admin admin@foodrush.com/i }).click();
    await expect(page).toHaveURL(/\/restaurants/);

    // Clicar no botão Superadmin na navbar
    await page.locator('header').getByRole('link', { name: /Superadmin/i }).click();
    await expect(page).toHaveURL(/\/admin/);

    // Verificar que continua logado como Admin e que os 4 cards de métricas aparecem
    await expect(page.locator('header')).toContainText('Admin FoodRush');
    await expect(page.getByText('Volume Transacionado (GMV)')).toBeVisible();
    await expect(page.getByText('Receita da Plataforma (Split)')).toBeVisible();
    await expect(page.getByText('Restaurantes Cadastrados')).toBeVisible();
    await expect(page.getByText('Usuários & Pedidos')).toBeVisible();
  });
});
