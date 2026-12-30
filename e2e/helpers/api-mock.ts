import { Page } from '@playwright/test';

export interface MockState {
  users: any[];
  restaurants: any[];
  menuByRestaurant: Record<string, any[]>;
  orders: any[];
  sseNotifications?: any[];
  scheduleByRestaurant?: Record<string, any>;
  couriers?: any[];
  /** Sessão simulada; lojas começam sem entregadores, como na API. */
  courierInviteToken?: string;
  courierOnline?: boolean;
  /** Conta demo: a API recusa alterações e devolve dados de exemplo. */
  demoCourier?: boolean;
  /** Clientes sumidos por restaurante para testes E2E. */
  inactiveCustomersByRestaurant?: Record<string, any[]>;
  /** Cupons por restaurante para testes E2E. */
  couponsByRestaurant?: Record<string, any[]>;
  /** Conta demo de restaurante: bloqueia POST de contato com 403 demo-mode. */
  demoRestaurant?: boolean;
}

export function createInitialMockState(): MockState {
  const defaultAddress = {
    id: 'a0000000-0000-0000-0000-000000000001',
    cep: '01310100',
    street: 'Avenida Paulista',
    number: '1000',
    complement: 'Apto 101',
    neighborhood: 'Bela Vista',
    city: 'São Paulo',
    state: 'SP',
    latitude: -23.564886,
    longitude: -46.651918,
  };

  const users = [
    {
      id: '11111111-1111-1111-1111-111111111111',
      name: 'Matheus Cliente',
      email: 'cliente@foodrush.com',
      phone: '11991112222',
      cpf: '52998224725',
      role: 'CLIENT',
      active: true,
      address: defaultAddress,
    },
    {
      id: '22222222-2222-2222-2222-222222222222',
      name: 'Carlos Proprietário',
      email: 'restaurante@foodrush.com',
      phone: '11993334444',
      cpf: '11144477735',
      role: 'RESTAURANT',
      active: true,
      address: defaultAddress,
    },
    {
      id: '33333333-3333-3333-3333-333333333333',
      name: 'Lucas Entregador',
      email: 'entregador@foodrush.com',
      phone: '11995556666',
      cpf: '12345678909',
      role: 'COURIER',
      active: true,
      address: defaultAddress,
    },
    {
      id: '44444444-4444-4444-4444-444444444444',
      name: 'Admin FoodRush',
      email: 'admin@foodrush.com',
      phone: '11997778888',
      cpf: '98765432100',
      role: 'ADMIN',
      active: true,
      address: defaultAddress,
    },
  ];

  const restaurants = [
    {
      id: 'rest-001',
      tradeName: 'Burger Rush Artesanal',
      cnpj: '48555407000133',
      phone: '11988881111',
      isOpen: true,
      baseDeliveryFee: 6.9,
      latitude: -23.561684,
      longitude: -46.655981,
      ownerId: '22222222-2222-2222-2222-222222222222',
      address: defaultAddress,
    },
    {
      id: 'rest-002',
      tradeName: 'Pizzaria Napoli Express',
      cnpj: '12345678000199',
      phone: '11977772222',
      isOpen: false,
      baseDeliveryFee: 8.5,
      ownerId: '22222222-2222-2222-2222-222222222222',
      address: defaultAddress,
    },
  ];

  const menuByRestaurant: Record<string, any[]> = {
    'rest-001': [
      {
        id: 'dish-001',
        restaurantId: 'rest-001',
        name: 'Smash Classic Burger',
        description: 'Pão brioche selado na manteiga, 2x carnes 90g e queijo cheddar inglês',
        basePrice: 32.9,
        available: true,
        sizes: [
          {
            id: 'size-001',
            name: 'Tradicional 180g',
            price: 32.9,
            stockQuantity: 25,
            initialStock: 25,
            lowStockAlertPercent: 20,
            stockPercent: 100,
            lowStock: false,
            available: true,
          },
          {
            id: 'size-002',
            name: 'Monstro Triplo 270g',
            price: 41.9,
            stockQuantity: 2,
            initialStock: 20,
            lowStockAlertPercent: 20,
            stockPercent: 10,
            lowStock: true,
            available: true,
          },
        ],
        complementGroups: [
          {
            id: 'group-001',
            name: 'Adicionais Extras',
            required: false,
            minQuantity: 0,
            maxQuantity: 3,
            items: [
              { id: 'comp-001', name: 'Bacon Crocante', price: 5.0, available: true },
              { id: 'comp-002', name: 'Cheddar Extra', price: 4.5, available: true },
            ],
          },
        ],
      },
      {
        id: 'dish-002',
        restaurantId: 'rest-001',
        name: 'Batata Rústica com Alecrim',
        description: 'Porção individual crocante acompanhada de maionese defumada',
        basePrice: 18.5,
        available: true,
        sizes: [
          {
            id: 'size-003',
            name: 'Porção 250g',
            price: 18.5,
            stockQuantity: 40,
            initialStock: 40,
            lowStockAlertPercent: 20,
            stockPercent: 100,
            lowStock: false,
            available: true,
          },
        ],
        complementGroups: [],
      },
    ],
    'rest-002': [],
  };

  const orders = [
    {
      id: 'ord-10000001',
      customerId: '11111111-1111-1111-1111-111111111111',
      customerName: 'Matheus Cliente',
      restaurantId: 'rest-001',
      restaurantName: 'Burger Rush Artesanal',
      status: 'PAID',
      deliveryAddress: 'Avenida Paulista, 1000 - Bela Vista, São Paulo/SP',
      subtotal: 32.9,
      deliveryFee: 6.9,
      total: 39.8,
      createdAt: new Date().toISOString(),
      items: [
        {
          id: 'ord-item-1',
          menuItemId: 'dish-001',
          menuItemName: 'Smash Classic Burger',
          sizeName: 'Tradicional 180g',
          quantity: 1,
          unitPrice: 32.9,
          totalPrice: 32.9,
          complements: [],
        },
      ],
    },
  ];

  return { users, restaurants, menuByRestaurant, orders };
}

export async function setupApiMocks(page: Page, customState?: MockState): Promise<MockState> {
  const state = customState ?? createInitialMockState();
  let lastAuthenticatedUserId: string | null = null;

  // Strip SSR TransferState cache on HTML pages so Angular always uses browser HttpClient mocked routes
  await page.route('**/*', async (route, request) => {
    if (request.resourceType() === 'document') {
      const response = await route.fetch();
      let body = await response.text();
      body = body.replace(/<script id="ng-state"[^>]*>[\s\S]*?<\/script>/gi, '');
      await route.fulfill({
        response,
        body,
      });
      return;
    }
    await route.fallback();
  });

  await page.route('**/api/v1/**', async (route, request) => {
    const url = new URL(request.url());
    const path = url.pathname.replace(/^\/api\/v1/, '');
    const method = request.method();

    // 1. AUTH: POST /auth/login
    if (path === '/auth/login' && method === 'POST') {
      const body = request.postDataJSON();
      const user = state.users.find(
        (u) => u.email.toLowerCase() === (body?.email || '').toLowerCase()
      );
      if (!user || body?.password === 'senha-errada') {
        await route.fulfill({
          status: 401,
          contentType: 'application/problem+json',
          body: JSON.stringify({
            title: 'Credenciais Inválidas',
            status: 401,
            detail: 'E-mail ou senha incorretos.',
          }),
        });
        return;
      }
      lastAuthenticatedUserId = user.id;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          accessToken: `mock-jwt-token-${user.role.toLowerCase()}`,
          refreshToken: `mock-refresh-token-${user.id}`,
          expiresIn: 3600,
        }),
      });
      return;
    }

    // 2. AUTH: POST /auth/register
    if (path === '/auth/register' && method === 'POST') {
      const body = request.postDataJSON();
      const newUser = {
        id: `user-${Date.now()}`,
        name: body.name,
        email: body.email,
        phone: body.phone,
        cpf: body.cpf || '52998224725',
        role: body.role || 'CLIENT',
        active: true,
        address: body.address
          ? {
              id: `addr-${Date.now()}`,
              cep: body.address.cep,
              street: 'Avenida Paulista',
              number: body.address.number || '1000',
              complement: body.address.complement || '',
              neighborhood: 'Bela Vista',
              city: 'São Paulo',
              state: 'SP',
              latitude: -23.564886,
              longitude: -46.651918,
            }
          : undefined,
      };
      state.users.push(newUser);
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify(newUser),
      });
      return;
    }

    // 3. USERS: GET /users & GET /users/me & PATCH/DELETE /users/me/image
    if (path === '/users' && method === 'GET') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(state.users),
      });
      return;
    }

    const resolveAuthUser = () => {
      if (lastAuthenticatedUserId) {
        const byId = state.users.find((u) => u.id === lastAuthenticatedUserId);
        if (byId) return byId;
      }
      const authHeader = request.headers()['authorization'] || '';
      const roleMatch = authHeader.match(/mock-jwt-token-([a-z]+)/i);
      const role = roleMatch?.[1]?.toUpperCase();
      return state.users.find((u) => u.role === role) || state.users[0];
    };

    if (path === '/users/me' && method === 'GET') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(resolveAuthUser()),
      });
      return;
    }

    if (path === '/users/me' && method === 'PATCH') {
      const user = resolveAuthUser();
      const { name, phone } = request.postDataJSON();
      if (phone && state.users.some((u) => u.id !== user.id && u.phone === phone)) {
        await route.fulfill({
          status: 422,
          contentType: 'application/problem+json',
          body: JSON.stringify({ status: 422, detail: 'Já existe outro usuário cadastrado com este telefone.' }),
        });
        return;
      }
      Object.assign(user, { ...(name && { name }), ...(phone && { phone }) });
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(user) });
      return;
    }

    if (path === '/users/me/image' && method === 'PATCH') {
      const user = resolveAuthUser();
      user.imageUrl = '/favicon-32x32.png';
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(user),
      });
      return;
    }

    if (path === '/users/me/image' && method === 'DELETE') {
      const user = resolveAuthUser();
      user.imageUrl = null;
      await route.fulfill({
        status: 204,
        body: '',
      });
      return;
    }

    // 4. ADDRESSES: POST /addresses/geocode & POST /addresses & GET /addresses
    if ((path === '/addresses/geocode' || path === '/addresses') && method === 'POST') {
      const body = request.postDataJSON();
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: `addr-${Date.now()}`,
          cep: body?.cep || null,
          street: body?.street || 'Avenida Paulista',
          number: body?.number || '1000',
          complement: body?.complement || '',
          neighborhood: body?.neighborhood || 'Bela Vista',
          city: body?.city || 'São Paulo',
          state: body?.state || 'SP',
          latitude: -23.564886,
          longitude: -46.651918,
        }),
      });
      return;
    }

    // 5. RESTAURANTS: GET /restaurants or /restaurants/nearby
    if ((path === '/restaurants' || path === '/restaurants/nearby') && method === 'GET') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(state.restaurants),
      });
      return;
    }

    // 6. RESTAURANTS: POST /restaurants
    if (path === '/restaurants' && method === 'POST') {
      const body = request.postDataJSON();
      const created = {
        id: `rest-${Date.now()}`,
        tradeName: body.tradeName,
        cnpj: body.cnpj,
        phone: body.phone,
        baseDeliveryFee: Number(body.baseDeliveryFee ?? 6.9),
        isOpen: true,
        ownerId: body.ownerId || '22222222-2222-2222-2222-222222222222',
        address: {
          id: `addr-${Date.now()}`,
          cep: body.address?.cep || '01310100',
          street: 'Avenida Paulista',
          number: body.address?.number || '100',
          complement: body.address?.complement || '',
          neighborhood: 'Bela Vista',
          city: 'São Paulo',
          state: 'SP',
          latitude: -23.564886,
          longitude: -46.651918,
        },
      };
      state.restaurants.push(created);
      state.menuByRestaurant[created.id] = [];
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify(created),
      });
      return;
    }

    // 7. RESTAURANTS: PATCH /restaurants/:id/toggle-open & Media (image/banner)
    const toggleRestMatch = path.match(/^\/restaurants\/([^/]+)\/toggle-(?:open|status)$/);
    if (toggleRestMatch && method === 'PATCH') {
      const id = toggleRestMatch[1];
      const rest = state.restaurants.find((r) => r.id === id);
      if (rest) {
        rest.isOpen = !rest.isOpen;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(rest),
      });
      return;
    }

    const restImageMatch = path.match(/^\/restaurants\/([^/]+)\/image$/);
    if (restImageMatch && method === 'PATCH') {
      const rest = state.restaurants.find((r) => r.id === restImageMatch[1]);
      if (rest) rest.imageUrl = '/favicon-32x32.png';
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(rest),
      });
      return;
    }
    if (restImageMatch && method === 'DELETE') {
      const rest = state.restaurants.find((r) => r.id === restImageMatch[1]);
      if (rest) rest.imageUrl = null;
      await route.fulfill({ status: 204, body: '' });
      return;
    }

    const restBannerMatch = path.match(/^\/restaurants\/([^/]+)\/banner$/);
    if (restBannerMatch && method === 'PATCH') {
      const rest = state.restaurants.find((r) => r.id === restBannerMatch[1]);
      if (rest) rest.bannerUrl = '/favicon-32x32.png';
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(rest),
      });
      return;
    }
    if (restBannerMatch && method === 'DELETE') {
      const rest = state.restaurants.find((r) => r.id === restBannerMatch[1]);
      if (rest) rest.bannerUrl = null;
      await route.fulfill({ status: 204, body: '' });
      return;
    }

    // 8b. RESTAURANTS: Schedule & Closures
    const getOrInitSchedule = (restId: string) => {
      if (!state.scheduleByRestaurant) state.scheduleByRestaurant = {};
      if (!state.scheduleByRestaurant[restId]) {
        state.scheduleByRestaurant[restId] = {
          restaurantId: restId,
          autoScheduleEnabled: false,
          effectivelyOpen: true,
          closedReason: null,
          hours: [
            { dayOfWeek: 'MONDAY', enabled: true, openTime: '11:00', closeTime: '23:00' },
            { dayOfWeek: 'TUESDAY', enabled: true, openTime: '11:00', closeTime: '23:00' },
            { dayOfWeek: 'WEDNESDAY', enabled: true, openTime: '11:00', closeTime: '23:00' },
            { dayOfWeek: 'THURSDAY', enabled: true, openTime: '11:00', closeTime: '23:00' },
            { dayOfWeek: 'FRIDAY', enabled: true, openTime: '11:00', closeTime: '23:00' },
            { dayOfWeek: 'SATURDAY', enabled: true, openTime: '11:00', closeTime: '23:00' },
            { dayOfWeek: 'SUNDAY', enabled: true, openTime: '11:00', closeTime: '23:00' },
          ],
          closures: [],
        };
      }
      return state.scheduleByRestaurant[restId];
    };

    const scheduleMatch = path.match(/^\/restaurants\/([^/]+)\/schedule$/);
    if (scheduleMatch && method === 'GET') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(getOrInitSchedule(scheduleMatch[1])),
      });
      return;
    }
    if (scheduleMatch && method === 'PUT') {
      const restId = scheduleMatch[1];
      const body = request.postDataJSON();
      const sched = getOrInitSchedule(restId);
      sched.autoScheduleEnabled = Boolean(body.autoScheduleEnabled);
      if (Array.isArray(body.hours)) {
        sched.hours = body.hours;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(sched),
      });
      return;
    }

    const addClosureMatch = path.match(/^\/restaurants\/([^/]+)\/closures$/);
    if (addClosureMatch && method === 'POST') {
      const restId = addClosureMatch[1];
      const body = request.postDataJSON();
      const sched = getOrInitSchedule(restId);
      const created = {
        id: `clos-${Date.now()}`,
        startDate: body.startDate,
        endDate: body.endDate,
        reason: body.reason || null,
      };
      sched.closures.push(created);
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify(created),
      });
      return;
    }

    const delClosureMatch = path.match(/^\/restaurants\/([^/]+)\/closures\/([^/]+)$/);
    if (delClosureMatch && method === 'DELETE') {
      const restId = delClosureMatch[1];
      const closureId = delClosureMatch[2];
      const sched = getOrInitSchedule(restId);
      sched.closures = sched.closures.filter((c: any) => c.id !== closureId);
      await route.fulfill({ status: 204, body: '' });
      return;
    }

    // 8. RESTAURANTS: GET /restaurants/:id/delivery-estimate
    const estimateMatch = path.match(/^\/restaurants\/([^/]+)\/delivery-estimate$/);
    if (estimateMatch && method === 'GET') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          restaurantId: estimateMatch[1],
          distanceKm: 2.4,
          baseDeliveryFee: 6.9,
          totalDeliveryFee: 9.5,
          estimatedMinutes: 28,
        }),
      });
      return;
    }

    // 9. MENU: GET /restaurants/:id/menu
    const getMenuMatch = path.match(/^\/restaurants\/([^/]+)\/menu$/);
    if (getMenuMatch && method === 'GET') {
      const restId = getMenuMatch[1];
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify((state.menuByRestaurant[restId] || []).filter((item) => item.available)),
      });
      return;
    }

    // 9b. MENU: GET /restaurants/:id/menu-items (management, paused dishes included)
    const managedMenuMatch = path.match(/^\/restaurants\/([^/]+)\/menu-items$/);
    if (managedMenuMatch && method === 'GET') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(state.menuByRestaurant[managedMenuMatch[1]] || []),
      });
      return;
    }

    // 10. MENU: POST /restaurants/:id/menu-items (Add Dish)
    const createDishMatch = path.match(/^\/restaurants\/([^/]+)\/menu-items$/);
    if (createDishMatch && method === 'POST') {
      const restId = createDishMatch[1];
      const body = request.postDataJSON();
      const newDish = {
        id: `dish-${Date.now()}`,
        restaurantId: restId,
        name: body.name,
        description: body.description || '',
        basePrice: Number(body.basePrice),
        available: body.available ?? true,
        sizes: (body.sizes || []).map((s: any, idx: number) => {
          const stockQty = Number(s.stockQuantity ?? 20);
          const initialStock = Number(s.initialStock ?? stockQty);
          const alertPct = Number(s.lowStockAlertPercent ?? 20);
          const stockPct = initialStock > 0 ? Math.round((stockQty / initialStock) * 100) : 0;
          return {
            id: `size-${Date.now()}-${idx}`,
            name: s.name,
            price: Number(s.price),
            stockQuantity: stockQty,
            initialStock,
            lowStockAlertPercent: alertPct,
            stockPercent: stockPct,
            lowStock: stockPct <= alertPct,
            available: true,
          };
        }),
        complementGroups: body.complementGroups || [],
      };
      if (!state.menuByRestaurant[restId]) {
        state.menuByRestaurant[restId] = [];
      }
      state.menuByRestaurant[restId].push(newDish);
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify(newDish),
      });
      return;
    }

    // 11. MENU: PUT /menu-items/:id (Edit Dish)
    const updateDishMatch = path.match(/^\/menu-items\/([^/]+)$/);
    if (updateDishMatch && method === 'PUT') {
      const dishId = updateDishMatch[1];
      const body = request.postDataJSON();
      let updatedDish: any = null;

      for (const restId of Object.keys(state.menuByRestaurant)) {
        const list = state.menuByRestaurant[restId];
        const idx = list.findIndex((i) => i.id === dishId);
        if (idx !== -1) {
          updatedDish = {
            ...list[idx],
            name: body.name,
            description: body.description ?? list[idx].description,
            basePrice: Number(body.basePrice),
            sizes:
              body.sizes && body.sizes.length > 0
                ? body.sizes.map((s: any, sIdx: number) => ({
                    id: list[idx].sizes?.[sIdx]?.id || `size-${Date.now()}-${sIdx}`,
                    name: s.name,
                    price: Number(s.price),
                    stockQuantity: Number(s.stockQuantity ?? 20),
                    available: true,
                  }))
                : list[idx].sizes,
          };
          list[idx] = updatedDish;
          break;
        }
      }

      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(updatedDish),
      });
      return;
    }

    // 12. MENU: PATCH /menu-items/:id/toggle-available (Pause / Activate Dish)
    const toggleDishMatch = path.match(/^\/menu-items\/([^/]+)\/toggle-available$/);
    if (toggleDishMatch && method === 'PATCH') {
      const dishId = toggleDishMatch[1];
      let toggledDish: any = null;
      for (const restId of Object.keys(state.menuByRestaurant)) {
        const item = state.menuByRestaurant[restId].find((i) => i.id === dishId);
        if (item) {
          item.available = !item.available;
          toggledDish = item;
          break;
        }
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(toggledDish),
      });
      return;
    }

    // 13. MENU: DELETE /menu-items/:id (Remove Dish)
    const deleteDishMatch = path.match(/^\/menu-items\/([^/]+)$/);
    if (deleteDishMatch && method === 'DELETE') {
      const dishId = deleteDishMatch[1];
      for (const restId of Object.keys(state.menuByRestaurant)) {
        state.menuByRestaurant[restId] = state.menuByRestaurant[restId].filter(
          (i) => i.id !== dishId
        );
      }
      await route.fulfill({
        status: 204,
        body: '',
      });
      return;
    }

    // 13b. MENU: PATCH /menu-items/sizes/:sizeId/stock
    const updateSizeStockMatch = path.match(/^\/menu-items\/sizes\/([^/]+)\/stock$/);
    if (updateSizeStockMatch && method === 'PATCH') {
      const sizeId = updateSizeStockMatch[1];
      const body = request.postDataJSON();
      let updatedSize: any = null;
      for (const restId of Object.keys(state.menuByRestaurant)) {
        for (const item of state.menuByRestaurant[restId]) {
          const size = (item.sizes || []).find((s: any) => s.id === sizeId);
          if (size) {
            size.stockQuantity = Number(body.stockQuantity ?? size.stockQuantity);
            size.initialStock = Number(body.initialStock ?? size.initialStock ?? size.stockQuantity);
            size.lowStockAlertPercent = Number(body.lowStockAlertPercent ?? size.lowStockAlertPercent ?? 20);
            size.stockPercent =
              size.initialStock > 0 ? Math.round((size.stockQuantity / size.initialStock) * 100) : 0;
            size.lowStock = size.stockPercent <= size.lowStockAlertPercent;
            updatedSize = size;
            break;
          }
        }
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(updatedSize),
      });
      return;
    }

    // 13c. MENU: PATCH/DELETE /menu-items/:id/image
    const dishImageMatch = path.match(/^\/menu-items\/([^/]+)\/image$/);
    if (dishImageMatch && method === 'PATCH') {
      const dishId = dishImageMatch[1];
      let updatedDish: any = null;
      for (const restId of Object.keys(state.menuByRestaurant)) {
        const item = state.menuByRestaurant[restId].find((i) => i.id === dishId);
        if (item) {
          item.imageUrl = '/favicon-32x32.png';
          updatedDish = item;
          break;
        }
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(updatedDish),
      });
      return;
    }
    if (dishImageMatch && method === 'DELETE') {
      const dishId = dishImageMatch[1];
      for (const restId of Object.keys(state.menuByRestaurant)) {
        const item = state.menuByRestaurant[restId].find((i) => i.id === dishId);
        if (item) {
          item.imageUrl = null;
          break;
        }
      }
      await route.fulfill({ status: 204, body: '' });
      return;
    }

    // 14. RESTAURANTS: GET /restaurants/:id
    const getRestMatch = path.match(/^\/restaurants\/([^/]+)$/);
    if (getRestMatch && method === 'GET') {
      const restId = getRestMatch[1];
      const rest = state.restaurants.find((r) => r.id === restId) || state.restaurants[0];
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(rest),
      });
      return;
    }

    // 15. ORDERS: POST /orders
    if (path === '/orders' && method === 'POST') {
      const body = request.postDataJSON();
      const rest = state.restaurants.find((r) => r.id === body.restaurantId) || state.restaurants[0];
      const paymentMethod = body.paymentMethod || 'ONLINE';
      const newOrder = {
        id: `ord-${Date.now()}`,
        customerId: body.customerId,
        customerName: 'Matheus Cliente',
        restaurantId: rest.id,
        restaurantName: rest.tradeName,
        status: paymentMethod === 'ONLINE' ? 'CREATED' : 'PAID',
        paymentMethod,
        changeFor: body.changeFor ?? null,
        deliveryAddress: body.deliveryAddress,
        subtotal: 32.9,
        deliveryFee: rest.baseDeliveryFee,
        total: 32.9 + rest.baseDeliveryFee,
        createdAt: new Date().toISOString(),
        items: (body.items || []).map((it: any, idx: number) => ({
          id: `item-${idx}`,
          menuItemId: it.menuItemId,
          menuItemName: 'Smash Classic Burger',
          sizeName: 'Tradicional 180g',
          quantity: it.quantity,
          unitPrice: 32.9,
          totalPrice: 32.9 * it.quantity,
          complements: [],
        })),
      };
      state.orders.unshift(newOrder);
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify(newOrder),
      });
      return;
    }

    // 16. ORDERS: GET /orders/customer/:customerId
    if (path.startsWith('/orders/customer/') && method === 'GET') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(state.orders),
      });
      return;
    }

    // 17. ORDERS: GET /orders/restaurant/:restaurantId
    if (path.startsWith('/orders/restaurant/') && method === 'GET') {
      const statusFilter = url.searchParams.get('status');
      const filtered = statusFilter
        ? state.orders.filter((o) => o.status === statusFilter)
        : state.orders;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(filtered),
      });
      return;
    }

    // 18. ORDERS: PATCH /orders/:id/status
    const updateOrderStatusMatch = path.match(/^\/orders\/([^/]+)\/status$/);
    if (updateOrderStatusMatch && method === 'PATCH') {
      const ordId = updateOrderStatusMatch[1];
      const body = request.postDataJSON();
      const order = state.orders.find((o) => o.id === ordId) || state.orders[0];
      if (order) {
        order.status = body.status;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(order),
      });
      return;
    }

    // 18b. ORDERS: POST /orders/:id/cancel
    const cancelOrderMatch = path.match(/^\/orders\/([^/]+)\/cancel$/);
    if (cancelOrderMatch && method === 'POST') {
      const ordId = cancelOrderMatch[1];
      const body = request.postDataJSON();
      const authHeader = request.headers()['authorization'] || '';
      const roleMatch = authHeader.match(/mock-jwt-token-([a-z]+)/i);
      const role = (roleMatch?.[1] || 'CLIENT').toUpperCase();
      const order = state.orders.find((o) => o.id === ordId) || state.orders[0];
      if (order) {
        order.wasPaid = order.status === 'PAID' || order.status === 'PREPARING';
        order.status = 'CANCELED';
        order.cancelledBy = role;
        order.cancellationReason = body?.reason || (role === 'CLIENT' ? 'Cancelado pelo cliente' : 'Cancelado pela loja');
        order.cancelledAt = new Date().toISOString();
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(order),
      });
      return;
    }

    // 18c. COURIERS: equipe, convite e entregas
    const json = (status: number, body?: unknown) =>
      route.fulfill({
        status,
        contentType: status >= 400 ? 'application/problem+json' : 'application/json',
        body: body === undefined ? '' : JSON.stringify(body),
      });
    state.couriers ??= [];

    const teamMatch = path.match(/^\/couriers\/restaurant\/([^/]+)(?:\/([^/]+))?$/);
    if (teamMatch) {
      if (method === 'GET') return json(200, state.couriers);
      if (method === 'POST') {
        state.courierInviteToken = 'convite-e2e';
        return json(201, {
          token: state.courierInviteToken,
          restaurantName: state.restaurants[0].tradeName,
          expiresAt: new Date(Date.now() + 7 * 86400000).toISOString(),
        });
      }
      state.couriers = state.couriers.filter((c) => c.id !== teamMatch[2]);
      return json(204);
    }

    const inviteMatch = path.match(/^\/courier-invites\/([^/]+)(?:\/(register|accept))?$/);
    if (inviteMatch) {
      if (inviteMatch[1] !== state.courierInviteToken) {
        return json(422, { detail: 'Convite inválido, expirado ou já utilizado. Peça um novo link ao restaurante.' });
      }
      if (method === 'GET') {
        return json(200, {
          token: null,
          restaurantName: state.restaurants[0].tradeName,
          expiresAt: new Date(Date.now() + 7 * 86400000).toISOString(),
        });
      }
      let member = resolveAuthUser();
      if (inviteMatch[2] === 'register') {
        member = { ...request.postDataJSON(), id: `courier-${Date.now()}`, active: true };
        state.users.push(member);
      }
      member.role = 'COURIER';
      state.couriers.push({ id: member.id, name: member.name, phone: member.phone });
      state.courierInviteToken = undefined;
      return json(inviteMatch[2] === 'register' ? 201 : 204);
    }

    const toDelivery = (o: any, assigned: boolean) => ({
      orderId: o.id,
      status: o.status,
      restaurantName: o.restaurantName,
      restaurantAddress: 'Rua da Loja, 10',
      neighborhood: 'Bela Vista',
      distanceKm: 2.4,
      deliveryFee: o.deliveryFee,
      total: o.total,
      paymentMethod: o.paymentMethod ?? 'ONLINE',
      changeFor: o.changeFor ?? null,
      createdAt: o.createdAt,
      deliveryAddress: assigned ? o.deliveryAddress : null,
      customerName: assigned ? o.customerName : null,
      customerPhone: assigned ? '11991112222' : null,
      items: assigned ? o.items.map((i: any) => `${i.quantity}x ${i.menuItemName}`) : null,
      demo: !!state.demoCourier,
    });
    state.courierOnline ??= true;
    if (state.demoCourier && path.startsWith('/deliveries/') && method !== 'GET') {
      return json(403, {
        type: 'https://api.foodrush.com/errors/demo-mode',
        detail: 'Esta ação está desativada no modo demonstração. Nenhuma alteração foi salva.',
      });
    }
    if (path === '/deliveries/availability') {
      if (method === 'PUT') state.courierOnline = request.postDataJSON().online;
      return json(200, { online: state.courierOnline });
    }
    const delivered = state.orders.filter(
      (o) => o.status === 'DELIVERED' && o.courierId && o.courierId === resolveAuthUser()?.id
    );
    if (path === '/deliveries/earnings') {
      const total = {
        deliveries: delivered.length,
        fees: delivered.reduce((sum, o) => sum + o.deliveryFee, 0),
      };
      return json(200, { today: total, week: total, month: total, demo: !!state.demoCourier });
    }
    if (path === '/deliveries/history') {
      return json(200, {
        content: delivered.map((o) => ({
          orderId: o.id,
          deliveredAt: new Date().toISOString(),
          restaurantName: o.restaurantName,
          neighborhood: 'Bela Vista',
          deliveryFee: o.deliveryFee,
          demo: !!state.demoCourier,
        })),
        page: 0,
        size: 20,
        totalElements: delivered.length,
        totalPages: 1,
        first: true,
        last: true,
      });
    }
    if (path === '/deliveries/available') {
      return json(
        200,
        state.orders
          .filter((o) => state.courierOnline && o.status === 'READY' && !o.courierId && !o.deliveryIssue)
          .map((o) => toDelivery(o, false))
      );
    }
    if (path === '/deliveries/mine') {
      const me = resolveAuthUser();
      return json(
        200,
        state.orders
          .filter((o) => o.courierId === me?.id && !['DELIVERED', 'CANCELED'].includes(o.status))
          .map((o) => toDelivery(o, true))
      );
    }
    const deliveryMatch = path.match(/^\/deliveries\/([^/]+)\/(claim|start|complete|return|courier)$/);
    if (deliveryMatch) {
      const order = state.orders.find((o) => o.id === deliveryMatch[1]);
      const body = request.postDataJSON();
      switch (deliveryMatch[2]) {
        case 'claim': {
          const me = resolveAuthUser();
          order.courierId = me.id;
          order.courierName = me.name;
          return json(200, toDelivery(order, true));
        }
        case 'start':
          order.status = 'IN_ROUTE';
          return json(200, toDelivery(order, true));
        case 'complete':
          if (body.code !== order.deliveryCode) {
            return json(422, { detail: 'Código incorreto. Confira com o cliente.' });
          }
          order.status = 'DELIVERED';
          return json(204);
        case 'return':
          if (order.status === 'IN_ROUTE') {
            order.status = 'READY';
            order.deliveryIssue = body.reason;
          }
          order.courierId = null;
          order.courierName = null;
          return json(204);
        default:
          order.courierId = body.courierId;
          order.courierName = state.couriers.find((c) => c.id === body.courierId)?.name ?? null;
          order.deliveryIssue = null;
          return json(200, order);
      }
    }

    // 19. ORDERS: GET /orders/:id
    const getOrderMatch = path.match(/^\/orders\/([^/]+)$/);
    if (getOrderMatch && method === 'GET') {
      const ordId = getOrderMatch[1];
      const order = state.orders.find((o) => o.id === ordId) || state.orders[0];
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(order),
      });
      return;
    }

    // 20. PAYMENTS: Config, Connect OAuth, Orders
    if (path === '/payments/config' && method === 'GET') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          publicKey: 'TEST-public-key',
          allowQuickConnect: true,
        }),
      });
      return;
    }

    if (path === '/payments/connect/callback' && method === 'POST') {
      const body = request.postDataJSON();
      if (!body?.state || !body?.code) {
        await route.fulfill({ status: 400, contentType: 'application/problem+json', body: '{}' });
        return;
      }
      const rest = state.restaurants[0];
      if (rest) {
        rest.mpCollectorId = 'MP-COLLECTOR-999888';
        rest.mpConnected = true;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(rest),
      });
      return;
    }

    const quickConnectMatch = path.match(/^\/payments\/connect\/quick-connect\/([^/]+)$/);
    if (quickConnectMatch && method === 'POST') {
      const rest = state.restaurants.find((r) => r.id === quickConnectMatch[1]) || state.restaurants[0];
      if (rest) {
        rest.mpCollectorId = 'MP-QUICK-123456';
        rest.mpConnected = true;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(rest),
      });
      return;
    }

    const disconnectMatch = path.match(/^\/payments\/connect\/disconnect\/([^/]+)$/);
    if (disconnectMatch && method === 'DELETE') {
      const rest = state.restaurants.find((r) => r.id === disconnectMatch[1]) || state.restaurants[0];
      if (rest) {
        rest.mpCollectorId = null;
        rest.mpConnected = false;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(rest),
      });
      return;
    }

    if (path.startsWith('/payments/orders/') && (method === 'GET' || method === 'POST')) {
      const ordIdMatch = path.match(/^\/payments\/orders\/([^/]+)/);
      const order = state.orders.find((o) => o.id === ordIdMatch?.[1]);
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 'pay-001',
          orderId: order?.id || 'ord-10000001',
          paymentMethod: 'PIX',
          status: order?.status === 'CANCELED' && order?.wasPaid ? 'REFUNDED' : 'PENDING',
          amount: order?.total || 39.8,
          qrCode: '00020126580014br.gov.bcb.pix0136foodrush-pix-key-test5204000053039865802BR',
        }),
      });
      return;
    }

    // 20b. ADMIN & RESTAURANT BILLING / 30-DAY TRIAL / MONTHLY PIX
    const initBillingFields = (r: any, idx: number) => {
      if (r.billingModel === undefined) {
        r.billingModel = idx === 0 ? 'COMMISSION' : 'SUBSCRIPTION';
        r.planType = idx === 0 ? 'COMMISSION' : 'PRO';
        r.commissionRate = r.commissionRate ?? 10;
        r.monthlyFee = idx === 0 ? 99.9 : 129.9;
        r.subscriptionStatus = idx === 0 ? 'TRIAL' : 'ACTIVE';
        r.inActiveTrial = idx === 0;
        r.trialDaysRemaining = idx === 0 ? 22 : 0;
        r.subscriptionExpiresAt = new Date(Date.now() + (idx === 0 ? 22 : 30) * 86400000).toISOString();
      }
      return r;
    };

    if (path === '/admin/restaurants' && method === 'GET') {
      const list = state.restaurants.map((r, idx) => {
        initBillingFields(r, idx);
        return {
          id: r.id,
          tradeName: r.tradeName,
          cnpj: r.cnpj,
          phone: r.phone,
          ownerId: r.ownerId,
          ownerName: 'Carlos Proprietário',
          ownerEmail: 'restaurante@foodrush.com',
          commissionRate: r.commissionRate,
          billingModel: r.billingModel,
          planType: r.planType,
          monthlyFee: r.monthlyFee,
          subscriptionStatus: r.subscriptionStatus,
          subscriptionExpiresAt: r.subscriptionExpiresAt,
          inActiveTrial: r.inActiveTrial,
          trialDaysRemaining: r.trialDaysRemaining,
          mpConnected: Boolean(r.mpConnected),
          mpCollectorId: r.mpCollectorId || null,
          mpConnectedAt: null,
          isOpen: Boolean(r.isOpen),
          baseDeliveryFee: r.baseDeliveryFee,
        };
      });
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(list) });
      return;
    }

    if (path === '/admin/users' && method === 'GET') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(state.users),
      });
      return;
    }

    if (path === '/admin/referrals' && method === 'GET') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([]),
      });
      return;
    }

    if (path === '/admin/metrics' && method === 'GET') {
      state.restaurants.forEach((r, idx) => initBillingFields(r, idx));
      const trialRestaurants = state.restaurants.filter((r) => r.inActiveTrial).length;
      const subscriptionRestaurants = state.restaurants.filter(
        (r) => r.billingModel === 'SUBSCRIPTION' && !r.inActiveTrial
      ).length;
      const estimatedMonthlyRecurringRevenue = state.restaurants
        .filter((r) => r.billingModel === 'SUBSCRIPTION' && r.subscriptionStatus === 'ACTIVE')
        .reduce((sum, r) => sum + Number(r.monthlyFee || 0), 0);
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          totalRestaurants: state.restaurants.length,
          connectedRestaurants: state.restaurants.filter((r) => r.mpConnected).length,
          trialRestaurants,
          subscriptionRestaurants,
          totalUsers: state.users.length,
          totalOrders: state.orders.length,
          totalGrossVolume: 1250.5,
          totalPlatformFees: 125.05,
          estimatedMonthlyRecurringRevenue,
        }),
      });
      return;
    }

    const adminBillingMatch = path.match(/^\/admin\/restaurants\/([^/]+)\/billing$/);
    if (adminBillingMatch && method === 'PATCH') {
      const rest = state.restaurants.find((r) => r.id === adminBillingMatch[1]);
      if (rest) {
        initBillingFields(rest, 0);
        const body = request.postDataJSON();
        rest.billingModel = body.billingModel ?? rest.billingModel;
        rest.planType = body.planType ?? rest.planType;
        if (body.commissionRate !== undefined) rest.commissionRate = Number(body.commissionRate);
        if (body.monthlyFee !== undefined) rest.monthlyFee = Number(body.monthlyFee);
        if (body.subscriptionStatus) rest.subscriptionStatus = body.subscriptionStatus;
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            id: rest.id,
            tradeName: rest.tradeName,
            cnpj: rest.cnpj,
            phone: rest.phone,
            ownerId: rest.ownerId,
            ownerName: 'Carlos Proprietário',
            ownerEmail: 'restaurante@foodrush.com',
            commissionRate: rest.commissionRate,
            billingModel: rest.billingModel,
            planType: rest.planType,
            monthlyFee: rest.monthlyFee,
            subscriptionStatus: rest.subscriptionStatus,
            subscriptionExpiresAt: rest.subscriptionExpiresAt,
            inActiveTrial: rest.inActiveTrial,
            trialDaysRemaining: rest.trialDaysRemaining,
            mpConnected: Boolean(rest.mpConnected),
            mpCollectorId: rest.mpCollectorId || null,
            mpConnectedAt: null,
            isOpen: Boolean(rest.isOpen),
            baseDeliveryFee: rest.baseDeliveryFee,
          }),
        });
        return;
      }
    }

    const adminExtendTrialMatch = path.match(/^\/admin\/restaurants\/([^/]+)\/extend-trial$/);
    if (adminExtendTrialMatch && method === 'POST') {
      const rest = state.restaurants.find((r) => r.id === adminExtendTrialMatch[1]);
      if (rest) {
        initBillingFields(rest, 0);
        const extraDays = Number(new URL(request.url()).searchParams.get('days') || '7');
        rest.subscriptionStatus = 'TRIAL';
        rest.inActiveTrial = true;
        rest.trialDaysRemaining = (rest.trialDaysRemaining || 0) + extraDays;
        rest.subscriptionExpiresAt = new Date(
          Date.now() + rest.trialDaysRemaining * 86400000
        ).toISOString();
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            id: rest.id,
            tradeName: rest.tradeName,
            cnpj: rest.cnpj,
            phone: rest.phone,
            ownerId: rest.ownerId,
            ownerName: 'Carlos Proprietário',
            ownerEmail: 'restaurante@foodrush.com',
            commissionRate: rest.commissionRate,
            billingModel: rest.billingModel,
            planType: rest.planType,
            monthlyFee: rest.monthlyFee,
            subscriptionStatus: rest.subscriptionStatus,
            subscriptionExpiresAt: rest.subscriptionExpiresAt,
            inActiveTrial: rest.inActiveTrial,
            trialDaysRemaining: rest.trialDaysRemaining,
            mpConnected: Boolean(rest.mpConnected),
            mpCollectorId: rest.mpCollectorId || null,
            mpConnectedAt: null,
            isOpen: Boolean(rest.isOpen),
            baseDeliveryFee: rest.baseDeliveryFee,
          }),
        });
        return;
      }
    }

    const restBillingMatch = path.match(/^\/restaurants\/([^/]+)\/billing$/);
    if (restBillingMatch && method === 'GET') {
      const idx = state.restaurants.findIndex((r) => r.id === restBillingMatch[1]);
      const rest = state.restaurants[idx >= 0 ? idx : 0];
      initBillingFields(rest, idx >= 0 ? idx : 0);
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          restaurantId: rest.id,
          tradeName: rest.tradeName,
          billingModel: rest.billingModel,
          planType: rest.planType,
          commissionRate: rest.commissionRate,
          monthlyFee: rest.monthlyFee,
          subscriptionStatus: rest.subscriptionStatus,
          subscriptionExpiresAt: rest.subscriptionExpiresAt,
          inActiveTrial: rest.inActiveTrial,
          trialDaysRemaining: rest.trialDaysRemaining,
          commissionFree: rest.inActiveTrial || rest.billingModel === 'SUBSCRIPTION',
          invoices: [],
        }),
      });
      return;
    }

    const restPixInvoiceMatch = path.match(/^\/restaurants\/([^/]+)\/billing\/pix-invoice$/);
    if (restPixInvoiceMatch && method === 'POST') {
      const rest = state.restaurants.find((r) => r.id === restPixInvoiceMatch[1]) || state.restaurants[0];
      initBillingFields(rest, 0);
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 'inv-001',
          referenceMonth: '2026-12',
          amount: rest.monthlyFee,
          status: 'PENDING',
          mpPaymentId: 'mp-sub-001',
          qrCode: '00020126580014br.gov.bcb.pix0136foodrush-mensalidade-inv-001',
          dueDate: new Date(Date.now() + 3 * 86400000).toISOString(),
          paidAt: null,
          createdAt: new Date().toISOString(),
        }),
      });
      return;
    }

    // 20c. USER SAVED ADDRESSES: /users/me/addresses
    const initUserAddresses = () => {
      if (!state.userAddresses) {
        state.userAddresses = [
          {
            id: 'ua-001',
            label: 'Casa',
            cep: '01310100',
            street: 'Avenida Paulista',
            number: '1000',
            complement: 'Apto 101',
            neighborhood: 'Bela Vista',
            city: 'São Paulo',
            state: 'SP',
            latitude: -23.564886,
            longitude: -46.651918,
            isDefault: true,
          },
        ];
      }
      return state.userAddresses;
    };

    if (path === '/users/me/addresses' && method === 'GET') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(initUserAddresses()),
      });
      return;
    }

    if (path === '/users/me/addresses' && method === 'POST') {
      const list = initUserAddresses();
      const body = request.postDataJSON();
      const makeDefault = Boolean(body.isDefault) || list.length === 0;
      if (makeDefault) {
        list.forEach((a: any) => (a.isDefault = false));
      }
      const created = {
        id: `ua-${Date.now()}`,
        label: body.label || 'Casa',
        cep: body.cep || null,
        street: body.street || 'Rua das Flores',
        number: body.number || '100',
        complement: body.complement || null,
        neighborhood: body.neighborhood || 'Centro',
        city: body.city || 'São Paulo',
        state: body.state || 'SP',
        latitude: -23.55,
        longitude: -46.63,
        isDefault: makeDefault,
      };
      list.push(created);
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify(created),
      });
      return;
    }

    const setDefAddrMatch = path.match(/^\/users\/me\/addresses\/([^/]+)\/default$/);
    if (setDefAddrMatch && method === 'PATCH') {
      const list = initUserAddresses();
      let target: any = null;
      list.forEach((a: any) => {
        a.isDefault = a.id === setDefAddrMatch[1];
        if (a.isDefault) target = a;
      });
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(target || list[0]),
      });
      return;
    }

    const delUserAddrMatch = path.match(/^\/users\/me\/addresses\/([^/]+)$/);
    if (delUserAddrMatch && method === 'DELETE') {
      const list = initUserAddresses();
      const idx = list.findIndex((a: any) => a.id === delUserAddrMatch[1]);
      if (idx >= 0) list.splice(idx, 1);
      if (list.length > 0 && !list.some((a: any) => a.isDefault)) {
        list[0].isDefault = true;
      }
      await route.fulfill({ status: 204, body: '' });
      return;
    }

    // 21. NOTIFICATIONS: GET /notifications/stream (SSE) & Web Push + WhatsApp OTP Reset
    if (path === '/auth/forgot-password' && method === 'POST') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          message:
            'Se existir uma conta vinculada a este e-mail ou celular, enviaremos um código de 6 dígitos no WhatsApp cadastrado.',
        }),
      });
      return;
    }

    if (path === '/auth/reset-password' && method === 'POST') {
      const body = request.postDataJSON();
      if (body?.code !== '123456') {
        await route.fulfill({
          status: 422,
          contentType: 'application/problem+json',
          body: JSON.stringify({
            title: 'Regra de negócio',
            status: 422,
            detail: 'Código inválido. Verifique os 6 dígitos recebidos no WhatsApp.',
          }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          message: 'Senha redefinida com sucesso! Você já pode fazer login.',
        }),
      });
      return;
    }

    if (path === '/notifications/push/vapid-public-key' && method === 'GET') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          enabled: true,
          publicKey:
            'BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U',
        }),
      });
      return;
    }

    if (path === '/notifications/push/subscribe' && method === 'POST') {
      await route.fulfill({ status: 204, body: '' });
      return;
    }

    if (path === '/notifications/push/unsubscribe' && method === 'DELETE') {
      await route.fulfill({ status: 204, body: '' });
      return;
    }

    if (path === '/notifications/stream' && method === 'GET') {
      const queued = state.sseNotifications ?? [];
      let sseBody = `event: connected\ndata: ${JSON.stringify({ status: 'connected' })}\n\n`;
      for (const notif of queued) {
        sseBody += `id: ${notif.id}\nevent: notification\ndata: ${JSON.stringify(notif)}\n\n`;
      }
      // Drain once delivered so reconnects don't duplicate
      state.sseNotifications = [];
      await route.fulfill({
        status: 200,
        headers: {
          'Content-Type': 'text/event-stream; charset=utf-8',
          'Cache-Control': 'no-cache',
        },
        body: sseBody,
      });
      return;
    }

    // 22. INACTIVE CUSTOMERS (CLIENTES SUMIDOS) & RESTAURANT COUPONS
    const restCouponsMatch = path.match(/^\/coupons\/restaurant\/([^/]+)$/);
    if (restCouponsMatch && method === 'GET') {
      const restId = restCouponsMatch[1];
      const coupons = state.couponsByRestaurant?.[restId] ?? [];
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(coupons),
      });
      return;
    }

    const inactiveSummaryMatch = path.match(/^\/restaurants\/([^/]+)\/customers\/inactive\/summary$/);
    if (inactiveSummaryMatch && method === 'GET') {
      const restId = inactiveSummaryMatch[1];
      const list = state.inactiveCustomersByRestaurant?.[restId] ?? [];
      const sum = (minDays: number) =>
        list.filter((c: any) => c.daysSinceLastOrder >= minDays);
      const rev = (items: any[]) =>
        Number(items.reduce((acc: number, c: any) => acc + (c.totalSpent || 0), 0).toFixed(2));
      const c15 = sum(15);
      const c30 = sum(30);
      const c60 = sum(60);
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          inactive15DaysCount: c15.length,
          inactive15DaysRevenue: rev(c15),
          inactive30DaysCount: c30.length,
          inactive30DaysRevenue: rev(c30),
          inactive60DaysCount: c60.length,
          inactive60DaysRevenue: rev(c60),
          hasCompletedOrders: list.length > 0 || state.orders.some((o: any) => o.restaurantId === restId && o.status === 'DELIVERED'),
          demo: Boolean(state.demoRestaurant),
        }),
      });
      return;
    }

    const inactiveListMatch = path.match(/^\/restaurants\/([^/]+)\/customers\/inactive$/);
    if (inactiveListMatch && method === 'GET') {
      const restId = inactiveListMatch[1];
      const days = Number(url.searchParams.get('days') || '30');
      const hideRecent = url.searchParams.get('hideRecentlyContacted') === 'true';
      const pageNum = Number(url.searchParams.get('page') || '0');
      const sizeNum = Number(url.searchParams.get('size') || '20');
      const recentCutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;
      const filtered = (state.inactiveCustomersByRestaurant?.[restId] ?? [])
        .filter((c: any) => c.daysSinceLastOrder >= days)
        .filter((c: any) => {
          if (!hideRecent || !c.lastContactedAt) return true;
          return new Date(c.lastContactedAt).getTime() < recentCutoff;
        })
        .sort((a: any, b: any) => a.daysSinceLastOrder - b.daysSinceLastOrder);
      const from = pageNum * sizeNum;
      const content = filtered.slice(from, from + sizeNum);
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          content,
          page: pageNum,
          size: sizeNum,
          totalElements: filtered.length,
          totalPages: Math.max(1, Math.ceil(filtered.length / sizeNum)),
          first: pageNum === 0,
          last: from + sizeNum >= filtered.length,
        }),
      });
      return;
    }

    const markContactedMatch = path.match(/^\/restaurants\/([^/]+)\/customers\/([^/]+)\/contacted$/);
    if (markContactedMatch && method === 'POST') {
      if (state.demoRestaurant) {
        await route.fulfill({
          status: 403,
          contentType: 'application/problem+json',
          body: JSON.stringify({
            type: 'https://api.foodrush.com/errors/demo-mode',
            title: 'Modo Demonstração',
            status: 403,
            detail: 'Esta ação está desativada no modo demonstração. Nenhuma alteração foi salva.',
          }),
        });
        return;
      }
      const [, restId, customerId] = markContactedMatch;
      const nowIso = new Date().toISOString();
      const target = (state.inactiveCustomersByRestaurant?.[restId] ?? []).find(
        (c: any) => c.customerId === customerId
      );
      if (target) {
        target.lastContactedAt = nowIso;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          restaurantId: restId,
          customerId,
          lastContactedAt: nowIso,
        }),
      });
      return;
    }

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({}),
    });
  });

  return state;
}
