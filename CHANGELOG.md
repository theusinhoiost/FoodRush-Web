# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- **Clientes sumidos (`/clientes-sumidos`, `features/customers/inactive-customers`, `core/services/inactive-customer.service.ts`):**
  - Nova tela no menu de restaurantes e administradores com cards de resumo (sumidos há 15/30/60 dias + receita histórica parada), filtro por período e toggle "ocultar contatados nos últimos 7 dias".
  - Lista responsiva (tabela no desktop, cards no celular) com último pedido, dias sem pedir, total de pedidos, ticket médio, prato favorito e badge de contato recente.
  - Modal de envio assistido pelo WhatsApp (`https://wa.me/<telefone>?text=<mensagem>`) com mensagem editável, modelo personalizável por loja (`{nome}`, `{pratoFavorito}`, `{restaurante}`, `{linkCardapio}`), checkbox opcional para incluir cupom ativo existente e registro do contato via `POST /restaurants/{id}/customers/{customerId}/contacted` (bloqueado com aviso amigável em contas demo).
  - Adicionados testes unitários (`inactive-customer.service.spec.ts`, `inactive-customers.component.spec.ts`) e E2E (`e2e/inactive-customers.spec.ts`).

### Fixed
- **Conexão com o Mercado Pago (`payment.service`):** envia à API o `state` aleatório e de uso único, no lugar do ID da loja. Exige a versão da API com `V42`.
- **Pratos pausados (`restaurant-detail`):** continuam visíveis para quem gerencia a loja, que pode reativá-los. Antes sumiam ao recarregar a página.
- **Edição de pratos (`menu.service`, `restaurant-detail`):** usa `PUT /menu-items/{id}`, que mantém o ID, a foto e os pedidos antigos. Antes o site criava outro prato e apagava o original, o que perdia a foto e duplicava pratos já pedidos. Editar também não reativa mais um prato pausado nem sobrescreve o estoque que não foi alterado, e uma falha ao salvar agora aparece na tela.
- **Edição do perfil (`features/profile`):** salvar nome e celular volta a funcionar, agora em `PATCH /users/me`. A rota anterior não existia na API e a falha não aparecia na tela. O e-mail passou a ser só leitura.
- **Contratos da API (`core/models`):** `AddressResponse` ganhou `openStreetMapUrl`, que o backend já enviava.
- **Testes E2E:** seletores e dados desatualizados corrigidos, e seis specs com API mockada passaram a rodar no CI.
- **Carrinho do menu (`layout/navbar`):** o clique agora leva até a sacola. Antes não fazia nada na página do próprio restaurante, abria no topo vindo de outra tela e não trocava de loja vindo de outro restaurante.

### Added
- **Mercado Pago no app (`app-return`, `mp-app-return.guard`):** quando a conexão começa no app, o retorno do Mercado Pago é entregue a ele pelo link `foodrush://mercado-pago`.
- **Barra da sacola no celular (`restaurant-detail`):** com itens na sacola, uma barra fixa no rodapé do cardápio mostra a quantidade e o total e leva ao checkout, sem rolar a página inteira.

### Changed
- **Menu por perfil (`layout/navbar`):** menos abas e a tela de trabalho primeiro. Entregador: Entregas, Restaurantes e Meus Pedidos. Cliente: Restaurantes, Meus Pedidos e Indique. Restaurante: KDS e Restaurantes. Admin: Superadmin, KDS e Restaurantes. O perfil abre pelo avatar, e o menu não é mais cortado em tablets.
- **Formato brasileiro (`app.config.ts`):** valores e distâncias usam vírgula (R$ 39,80). Coordenadas mantêm o ponto.

### Fixed
- **Formulários em internet lenta (`core/utils/typed-values`):** login, cadastros e recuperação de senha não apagam mais o que foi digitado antes de a página terminar de carregar.
- **Login:** uma tela de carregamento cobre a página até a conta abrir. O código do perfil (`COURIER`, `CLIENT`) saiu do menu e aparece traduzido em `/profile`.
- **Menu no login:** as abas de cada perfil esperam a conta carregar, em vez de mostrar por um instante as do cliente.
- **Pedidos e KDS:** erro de rede mostra aviso com "Tentar novamente", em vez de "Nenhum pedido encontrado", e não apaga os pedidos já exibidos.

### Added
- **Área do entregador (`features/courier`):** botão online/offline, aba **Ganhos e histórico** (hoje, semana e mês) e rota no Waze além do Google Maps. A conta demo vê entregas, ganhos e histórico de exemplo identificados. O KDS indica entregadores offline.
- **Mapa do endereço em `/profile` (`shared/address-map`):** o botão "Preview Mapa" virou **Ver no mapa** e mostra o OpenStreetMap na própria tela, com aviso para endereço incompleto ou não encontrado.
- **Skeletons (`shared/skeleton`):** entregas, pedidos e endereços carregam com cards no formato do conteúdo final.

### Removed
- **Botões "OpenStreetMap":** os links externos de endereço agora abrem só o Google Maps. O OpenStreetMap segue no mapa incorporado do perfil.

### Fixed
- **Home:** os totais de restaurantes e de lojas abertas mostram spinner durante a busca, em vez de "0". Erro de rede não aparece mais como lista vazia.
- **Notificações (`layout/navbar`):** o painel fecha com Esc ou clique fora, devolve o foco ao sino e não cobre mais a navegação no celular.
- **Endereço do perfil:** trocar o CEP no modo "só CEP" não envia mais a rua e a cidade do endereço anterior.

### Changed
- **Perfil do restaurante em duas colunas:** em telas grandes, a conta fica à esquerda e a loja à direita (horário, entregadores, plano e Mercado Pago). Celular, tablet, cliente e entregador seguem em uma coluna.
- **Spinner padrão (`shared/spinner/spinner.component.ts`):** anel na cor primária com a chama do logo, usado em KDS, Meus Pedidos, detalhe do pedido, restaurantes, cardápio, perfil, entregas, convite e admin.

### Fixed
- **Avisos falsos durante o carregamento:** o KDS não mostra mais "Nenhum restaurante vinculado" e o perfil não mostra mais "Mercado Pago Não Conectado" antes de a loja carregar. Se a busca falhar, aparece um aviso de erro. Teste em `e2e/loading-states.spec.ts`.
- **Perfil:** espaço que faltava entre **Meus Entregadores** e o horário de funcionamento.

### Added
- **Entregadores por convite (`features/courier`, `core/services/courier.service.ts`):**
  - Card **Meus Entregadores** em `/profile` para convidar por link (cópia ou WhatsApp) e remover. O uso é opcional.
  - Tela **Entregas** (`/entregas`) com pedidos disponíveis e em andamento, rota no Maps, ligação, conclusão com o código do cliente e devolução com motivo.
  - Escolha do entregador e aviso de entrega devolvida no KDS; código de entrega em `/orders/:id` para o cliente.
  - Adicionados testes unitários (`courier.service.spec.ts`, `deliveries.component.spec.ts`) e E2E (`e2e/courier-deliveries.spec.ts`).

### Security
- **Entregador fora do cadastro público:** `/register/client` oferece somente Cliente e Restaurante.
- **Proteção de rotas (`app.routes.ts`):** os guards de `/kds` e `/admin` eram importados, mas não executados, e a tela abria para qualquer perfil. A API já recusava os dados.

### Fixed
- **Pedido duplicado ao tentar de novo (`core/services/checkout-attempt.service.ts`):** a chave de idempotência agora é um UUID mantido enquanto o mesmo pedido é reenviado, inclusive após recarregar a página, e trocado quando o conteúdo do pedido muda ou ele é concluído. Adicionados testes em `checkout-attempt.service.spec.ts` e `e2e/checkout-delivery-fee.spec.ts`.
- **Frete por distância no checkout (`features/restaurants/restaurant-detail`):**
  - O frete do endereço salvo selecionado é calculado automaticamente, e o pedido envia `deliveryAddressId` ou `deliveryDestination` para a API cobrar o mesmo valor exibido.
  - O pedido é bloqueado quando o endereço foi alterado sem recalcular o frete, está fora do raio de entrega ou a sacola é de outro restaurante. O texto digitado após o endereço calculado segue como complemento.
  - Adicionados testes unitários (`restaurant-detail.component.spec.ts`) e E2E (`e2e/checkout-delivery-fee.spec.ts`).
- **Painel KDS (`features/orders/order-list`):** deixou de consultar a fila de um restaurante padrão antes de identificar os restaurantes do usuário.

### Added
- **Política de Senha Forte + Checklist Visual ao Vivo (`core/validators/password.validator.ts`, `register-client`, `forgot-password`, `login`):**
  - Validação obrigatória de mínimo 8 caracteres, pelo menos 1 letra maiúscula e 1 caractere especial no cadastro e na recuperação de senha, com checklist interativo em tempo real.
  - Atualizada senha padrão das contas demo/seed para `FoodRush@2026`.
  - Adicionados testes unitários (`password.validator.spec.ts`) e E2E (`e2e/strong-password.spec.ts`).
- **Múltiplos Endereços Salvos & Endereço Padrão (`core/services/address.service.ts`, `features/profile`, `features/restaurants/restaurant-detail`):**
  - Card **Meus Endereços Salvos** em `/profile` para cadastrar múltiplos endereços (com ou sem CEP), definir endereço padrão e excluir endereços.
  - Seletor rápido de endereços salvos no checkout (`/restaurants/:id`), pré-selecionando automaticamente o endereço padrão.
  - Adicionados testes unitários (`address.service.spec.ts`) e E2E (`e2e/user-addresses.spec.ts`) + `ROADMAP.md`.
- **Suporte a Paginação (`PageResponse<T>` / `Pageable`) (`core/models/admin.models.ts`, `core/services/admin.service.ts`, `core/services/order.service.ts`, `core/services/restaurant.service.ts`):**
  - Adicionados métodos paginados (`getRestaurantsPaged`, `getUsersPaged`, `getOrdersByCustomerPaged`, `getOrdersByRestaurantPaged` e `findAllPaged`) e testes unitários em `pagination.service.spec.ts`.
- **Pagamento na Entrega (Dinheiro com Troco & Maquininha) (`features/restaurants/restaurant-detail`, `features/orders/order-detail`, `features/orders/order-list`):**
  - Adicionadas opções **Dinheiro na Entrega** (com campo opcional de troco e cálculo automático do valor a levar) e **Maquininha na Entrega** no checkout do restaurante.
  - Exibição de banner dedicado de pagamento na entrega em `/orders/:id` e nos cards do KDS (`/kds`).
- **Impressão de Comanda Térmica 80mm no KDS (`core/services/thermal-receipt.service.ts`, `features/orders/order-list`, `features/orders/order-detail`):**
  - Criado `ThermalReceiptService` gerando layout otimizado de comanda de cozinha 80mm (itens, tamanhos, complementos, endereço, totais, forma de pagamento e troco) com acionamento nativo via `window.print()`.
  - Adicionado botão **Imprimir Comanda** nos cards do Painel KDS e nos detalhes do pedido para perfis `RESTAURANT` e `ADMIN`.
- **Planos Híbridos (Comissão vs. Mensalidade Pix) & Gestão de Trial 7 dias (`features/admin/admin-dashboard`, `features/profile`):**
  - Painel `/admin` com métricas de Trials e MRR estimado, filtro **Em Trial**, contador de dias restantes, seletor Comissão/Mensalidade e botão **+7 dias grátis**.
  - Card **Plano & Assinatura FoodRush** em `/profile` exibindo dias grátis restantes e geração de Pix Copia e Cola para renovação mensal.
- **Web Push (Service Worker) & Recuperação de Senha via OTP no WhatsApp (`public/sw.js`, `core/services/web-push.service.ts`, `features/auth/forgot-password`):**
  - Controle de ativação/desativação de Web Push no dropdown de notificações da Navbar e fluxo `/forgot-password` em 2 etapas com código de 6 dígitos.
- **Horários de Funcionamento, Recessos Programados e Endereço Híbrido (com ou sem CEP)**.

### Fixed
- **Mandatory Dish Complements & Options Validation (`features/restaurants/restaurant-detail`):**
  - Added strict client-side validation for required complement groups (e.g. sauce selection in burgers), preventing items with missing mandatory choices from being added to the cart.
  - Added dynamic indicators showing fulfilled vs unfulfilled mandatory complement status.
  - Disabled "Confirmar e Adicionar à Sacola" button until all required groups satisfy minimum option thresholds.
  - Enforced `maxQuantity` ceilings, preventing excessive add-ons.
- **Cart Clearing on Logout (`core/services/auth.service`):**
  - Automatically resets cart state and clears persisted cart data in `localStorage` upon user logout.
- **Admin Navigation & KDS Workflow Hardening (`layout/navbar`, `features/orders/order-list`):**
  - Hidden irrelevant client links ("Meus Pedidos", "Seja Parceiro", cart button) for users with role `ADMIN`.
  - Replaced manual tab toggle in order list for admins with direct access to the KDS Kitchen Display System.
  - Added quick restaurant selector dropdown in the KDS panel allowing Admins to easily switch between all restaurants and monitor or advance order lifecycles.

### Added
- **Seamless Pix QR Code Auto-Generation & Dynamic Installments Selector (`features/orders/order-detail`, `features/restaurants/restaurant-detail`):**
  - Added automatic Pix QR Code generation upon navigating to order details with `method=PIX` or when switching payment tabs, eliminating manual button clicks.
  - Added loading indicator spinner during Mercado Pago Pix generation with immediate fallback error display.
  - Implemented dynamic 1x to 12x installment calculation and selector dropdown in the cart drawer on `/restaurants/:id` when "Cartão de Crédito" is selected.
  - Replaced static card installment options on `/orders/:id` with dynamic 1x-12x zero-interest calculations based on actual order total, preserving the pre-selected option from the cart.

### Added
- **Mercado Pago Connect Relocated to Merchant Profile (`features/profile`, `features/restaurants/restaurant-detail`):**
  - Moved the Mercado Pago Split Payment management card from `/restaurants/:id` to `/profile`.
  - Added restaurant detection for logged-in `RESTAURANT` and `ADMIN` users to manage split connections, view commission rates, and execute 1-click test connect or OAuth flows directly from their profile.
- **Role-Based Order & Cart Restrictions (`layout/navbar`, `features/restaurants/restaurant-detail`):**
  - Restricted users with role `RESTAURANT` from placing delivery orders: hidden "Meus Pedidos" navigation links, quick cart button, "+ Adicionar à Sacola" buttons, and cart drawer on `/restaurants/:id`.
  - Expanded menu catalog to full width for restaurant owners viewing their dishes.
- **KDS Kitchen Display System Exclusivity & Scoping (`core/guards/kds.guard`, `features/orders/order-list`, `layout/navbar`):**
  - Restricted KDS access exclusively to `RESTAURANT` and `ADMIN` roles, adding `kdsGuard` route protection.
  - Automatically filters KDS view to orders for the logged-in restaurant owner's restaurant ID.
  - Hidden client order tabs from the KDS screen for restaurant owners.
- **Human-Friendly Client Registration Submit Button (`features/auth/register-client`):**
  - Replaced internal enum text `"Finalizar Cadastro como CLIENT"` with user-friendly `"Cadastrar como Cliente / Restaurante / Entregador"`.

### Added
- **Restaurant Mercado Pago Split Management Card (`features/restaurants/restaurant-detail`):**
  - Added dedicated Split Payment management card visible to restaurant owners and admins on `/restaurants/:id`.
  - Added real-time connection status display (Active vs Pending) and FoodRush commission percentage rate.
  - Added **"Ativar Modo Teste (1 Clique)"** button allowing instant attachment of test collector accounts in sandbox without leaving the platform.
  - Added official OAuth Connect and Disconnect buttons with responsive feedback toasts.
  - Updated `RestaurantResponse` model with `commissionRate`, `mpConnected`, and `mpCollectorId`.

### Added
- **Superadmin Management Dashboard (`features/admin/admin-dashboard`, `core/guards/admin.guard`, `core/services/admin.service`):**
  - Added dedicated `/admin` route protected by `adminGuard` for users with role `ADMIN`.
  - Added real-time financial metrics dashboard: Gross Merchandise Value (GMV), FoodRush Split Platform Fees retained, restaurant count, and customer metrics.
  - Added Restaurant & Split Management tab with live commission percentage editing (default 10.00%) and Mercado Pago Connect status indicators.
  - Added Customer & User Management tab with role filtering, search, and instant activation/blocking toggles.
  - Added prominent Superadmin navigation pills in `NavbarComponent` (desktop and mobile) and quick shortcut in `ProfileComponent`.
- **Mercado Pago Connect OAuth Integration (`core/services/payment.service`):**
  - Added OAuth helper methods for restaurant partner account authorization, connection callback, and disconnection.

### Added
- **Interactive Payment Method Selector in Shopping Cart Drawer (`features/restaurants/restaurant-detail`, `features/orders/order-detail`):**
  - Added interactive payment method toggle in the cart drawer allowing customers to choose between Pix and Credit Card before order confirmation.
  - Automatically forwards the customer's selection via query parameter (`?method=CREDIT_CARD` or `?method=PIX`) to `/orders/:id`, pre-opening the chosen checkout tab.

### Added
- **Mercado Pago Checkout Transparente (Credit Card & Pix Dual Tabs):**
  - Integrated Mercado Pago JS SDK v2 for client-side card tokenization (`createCardToken`).
  - Added Credit Card payment form with cardholder, expiration, CVV, CPF, and installments selection (1x to 6x).
  - Added tab selector in `OrderDetailComponent` to switch seamlessly between Pix and Credit Card payments.
  - Added `createCardPayment` and `getPaymentConfig` in `PaymentService`.
- **Mercado Pago Checkout Transparente (Pix) Integration:**
  - Added `PaymentService` (`core/services/payment.service.ts`) with `createPixPayment` and `getPaymentByOrderId` methods.
  - Added `PaymentResponse`, `PaymentMethod`, and `PaymentStatus` contracts in `core/models/payment.models.ts`.
  - Added Pix payment card in `OrderDetailComponent` (`/orders/:id`) with:
    - Base64 QR Code visualization.
    - One-click "Pix Copia e Cola" clipboard copy with feedback toast.
    - Real-time polling check while status is `CREATED` to automatically detect webhook confirmation.
    - Visual indicators for Pix payment approval (`PAID` status badge).
  - Added Pix payment method indicator in the shopping cart checkout drawer (`RestaurantDetailComponent`).
  - Registered `lucideQrCode` and `lucideCopy` icons in `app.config.ts`.
- Dedicated `/kds` route for the Kitchen Display System (KDS) and delivery queue management.
- Automatic `ownerId` resolution from the authenticated user session when registering a partner restaurant.
- Automatic customer order loading in `/orders` using the authenticated user's ID without requiring manual UUID input.
- Direct KDS shortcut banner on the restaurant listing page when logged in with a `RESTAURANT` account.

### Changed
- Separated **Meus Pedidos** (`/orders`) and **Painel KDS** (`/kds`) in the navigation bar (desktop and mobile) and page views.
- Restricted dish management actions (**Adicionar Prato ao Cardápio**, **Pausar/Ativar**, and **Excluir**) in `RestaurantDetailComponent` to `RESTAURANT` and `ADMIN` roles only, hiding them from `CLIENT` and `COURIER`.
- Restricted store open/close toggle (**Abrir Loja / Fechar Loja**) in `RestaurantListComponent` to `RESTAURANT` and `ADMIN` roles.
- Restricted the registered users list (**Usuários Cadastrados**) and standalone geocoding/address management tabs in `/profile` strictly to `ADMIN` users, centering the personal profile card for regular users.
- Hidden the **Seja Parceiro** navigation link and registration call-to-action banner for users already authenticated with the `RESTAURANT` role.
- Restricted order status advancement buttons to KDS mode so customers viewing their order history cannot trigger kitchen/delivery transitions.

### Removed
- Visible `ID do Proprietário (UUID)` input field for regular users on `/register/restaurant` (kept available only for `ADMIN`).
- Visible `ID do Cliente` search input bar for regular customers on `/orders` (kept available only as an admin filter).

## [0.2.0] - 2026-11-05

### Added
- `AddressService` integration with standardized `/api/v1/addresses` and `/api/v1/addresses/geocode` endpoints.
- Address formatting utilities (`getFormattedAddress`) and external map links for **Google Maps** (`getGoogleMapsUrl`) and **OpenStreetMap** (`getOpenStreetMapUrl`).
- Live CEP + number geocoding preview across restaurant registration, proximity search, and user profile forms.

### Changed
- Updated proximity search (**Perto de Mim**) on the restaurant catalog to resolve CEP coordinates before querying nearby stores.

## [0.1.0] - 2026-11-03

### Added
- Initial Angular 22 application setup with Server-Side Rendering (SSR), Tailwind CSS v4, Spartan UI (Helm/Brain), and Lucide icons.
- JWT authentication flow (`/login`, `/register/client`) with `authInterceptor`, token refresh support, and seed fallback profiles.
- Restaurant catalog (`/restaurants`), restaurant menu detail & shopping cart (`/restaurants/:id`), order tracking (`/orders`, `/orders/:id`), partner restaurant registration (`/register/restaurant`), and user profile (`/profile`).

