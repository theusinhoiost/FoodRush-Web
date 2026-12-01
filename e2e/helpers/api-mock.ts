import { Page } from '@playwright/test';

export interface MockState {
  users: any[];
  restaurants: any[];
  menuByRestaurant: Record<string, any[]>;
  orders: any[];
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
            available: true,
          },
          {
            id: 'size-002',
            name: 'Monstro Triplo 270g',
            price: 41.9,
            stockQuantity: 15,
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

    // 3. USERS: GET /users
    if (path === '/users' && method === 'GET') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(state.users),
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
          cep: body?.cep || '01310100',
          street: 'Avenida Paulista',
          number: body?.number || '1000',
          complement: body?.complement || '',
          neighborhood: 'Bela Vista',
          city: 'São Paulo',
          state: 'SP',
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

    // 7. RESTAURANTS: PATCH /restaurants/:id/toggle-open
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
        body: JSON.stringify(state.menuByRestaurant[restId] || []),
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
        sizes: (body.sizes || []).map((s: any, idx: number) => ({
          id: `size-${Date.now()}-${idx}`,
          name: s.name,
          price: Number(s.price),
          stockQuantity: Number(s.stockQuantity ?? 20),
          available: true,
        })),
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
      const newOrder = {
        id: `ord-${Date.now()}`,
        customerId: body.customerId,
        customerName: 'Matheus Cliente',
        restaurantId: rest.id,
        restaurantName: rest.tradeName,
        status: 'CREATED',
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

    // 20. PAYMENTS: GET /payments/orders/:id & POST /payments/orders/:id/pix
    if (path.startsWith('/payments/orders/') && (method === 'GET' || method === 'POST')) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 'pay-001',
          orderId: 'ord-10000001',
          paymentMethod: 'PIX',
          status: 'PENDING',
          amount: 39.8,
          qrCode: '00020126580014br.gov.bcb.pix0136foodrush-pix-key-test5204000053039865802BR',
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
