import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { RestaurantDetailComponent } from './restaurant-detail.component';
import { RestaurantService } from '../../../core/services/restaurant.service';
import { AddressService } from '../../../core/services/address.service';
import { MenuService } from '../../../core/services/menu.service';
import { OrderService } from '../../../core/services/order.service';
import { CouponService } from '../../../core/services/coupon.service';
import { CartService } from '../../../core/services/cart.service';
import { AuthService } from '../../../core/services/auth.service';

describe('RestaurantDetailComponent (frete no checkout)', () => {
  const savedAddress = {
    id: 'ua-1',
    label: 'Casa',
    street: 'Rua Augusta',
    number: '100',
    neighborhood: 'Consolação',
    city: 'São Paulo',
    state: 'SP',
    latitude: -23.55,
    longitude: -46.65,
    isDefault: true,
  };
  const savedAddressText = 'Rua Augusta, 100, Consolação, São Paulo - SP';

  function setup(options: { restaurant?: object; address?: object; estimate$?: unknown } = {}) {
    const estimateDelivery = vi
      .fn()
      .mockReturnValue(options.estimate$ ?? of({ totalDeliveryFee: 12.4, distanceKm: 3 }));
    const createOrder = vi.fn().mockReturnValue(of({ id: 'ord-1' }));
    const geocodePreview = vi.fn().mockReturnValue(of({ ...savedAddress, number: '200' }));
    const setDeliveryFee = vi.fn();

    TestBed.configureTestingModule({
      imports: [RestaurantDetailComponent],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: { get: () => 'rest-1' } } },
        },
        {
          provide: RestaurantService,
          useValue: {
            findById: () =>
              of({ id: 'rest-1', latitude: -23.56, longitude: -46.65, ...options.restaurant }),
            estimateDelivery,
          },
        },
        {
          provide: AddressService,
          useValue: {
            getMyAddresses: () => of([{ ...savedAddress, ...options.address }]),
            geocodePreview,
          },
        },
        { provide: MenuService, useValue: { getMenuByRestaurant: () => of([]) } },
        { provide: OrderService, useValue: { createOrder } },
        { provide: CouponService, useValue: {} },
        {
          provide: CartService,
          useValue: {
            restaurantId: signal('rest-1'),
            restaurantName: signal('Burger'),
            items: signal([{ menuItemId: 'd1', quantity: 1, complements: [] }]),
            total: signal(30),
            clearCart: vi.fn(),
            setDeliveryFee,
          },
        },
        {
          provide: AuthService,
          useValue: {
            currentUser: signal({ id: 'u1', role: 'CLIENT' }),
            isAuthenticated: () => true,
          },
        },
      ],
    });
    TestBed.overrideComponent(RestaurantDetailComponent, { set: { template: '', imports: [] } });

    const component = TestBed.createComponent(RestaurantDetailComponent).componentInstance as any;
    component.router.navigate = vi.fn();
    component.ngOnInit();
    return { component, estimateDelivery, createOrder, setDeliveryFee };
  }

  it('calcula o frete do endereço salvo e envia o id dele no pedido', () => {
    const { component, estimateDelivery, createOrder, setDeliveryFee } = setup();
    expect(estimateDelivery).toHaveBeenCalledWith('rest-1', -23.55, -46.65);
    expect(setDeliveryFee).toHaveBeenCalledWith(12.4);

    component.deliveryAddress = `${savedAddressText} - Bloco B`;
    component.placeOrder();

    expect(createOrder).toHaveBeenCalledWith(
      expect.objectContaining({ deliveryAddressId: 'ua-1', deliveryComplement: 'Bloco B' })
    );
  });

  it('envia o endereço estruturado quando o frete foi simulado', () => {
    const { component, createOrder } = setup();
    component.customerCep = '01310100';
    component.customerNumber = '200';
    component.estimateDeliveryFee();
    component.placeOrder();

    const payload = createOrder.mock.calls[0][0];
    expect(payload.deliveryAddressId).toBeUndefined();
    expect(payload.deliveryDestination).toEqual({ cep: '01310100', number: '200' });
  });

  it('bloqueia o pedido quando o endereço mudou sem recalcular o frete', () => {
    const { component, createOrder } = setup();
    component.deliveryAddress = 'Rua Distante, 999';
    component.placeOrder();

    expect(createOrder).not.toHaveBeenCalled();
    expect(component.checkoutError()).toContain('calcule o frete');
  });

  it('bloqueia o pedido fora do raio e mostra o motivo da API', () => {
    const { component, createOrder } = setup({
      estimate$: throwError(() => ({ error: { detail: 'Fora do raio' } })),
    });
    component.placeOrder();

    expect(createOrder).not.toHaveBeenCalled();
    expect(component.checkoutError()).toBe('Fora do raio');
  });

  it('trata coordenadas (0, 0) do endereço como não localizado', () => {
    const { component, estimateDelivery, createOrder } = setup({
      address: { latitude: 0, longitude: 0 },
    });
    component.placeOrder();

    expect(estimateDelivery).not.toHaveBeenCalled();
    expect(createOrder).not.toHaveBeenCalled();
  });

  it('mantém a taxa base quando o restaurante não tem localização', () => {
    const { component, estimateDelivery, createOrder } = setup({
      restaurant: { latitude: 0, longitude: 0 },
    });
    component.placeOrder();

    expect(estimateDelivery).not.toHaveBeenCalled();
    expect(createOrder).toHaveBeenCalled();
  });

  it('leva até a sacola ao tocar na barra do celular', () => {
    const { component } = setup();
    const checkout = document.createElement('div');
    checkout.id = 'checkout';
    checkout.scrollIntoView = vi.fn();
    document.body.appendChild(checkout);

    component.scrollToCheckout();

    expect(checkout.scrollIntoView).toHaveBeenCalled();
    checkout.remove();
  });
});

describe('RestaurantDetailComponent (edição de prato)', () => {
  const dish = {
    id: 'm1',
    restaurantId: 'rest-1',
    name: 'Lasanha',
    basePrice: 30,
    available: false,
    category: 'MAIN',
    sizes: [
      { id: 's1', name: 'Pequena', price: 30, stockQuantity: 7, initialStock: 20, available: false },
      { id: 's2', name: 'Grande', price: 50, stockQuantity: 5, available: true },
    ],
    complementGroups: [
      {
        id: 'g1',
        name: 'Extras',
        required: false,
        minQuantity: 0,
        maxQuantity: 1,
        items: [{ id: 'c1', name: 'Bacon', price: 4, available: true }],
      },
    ],
  };

  function setup(result$: unknown) {
    const updateMenuItem = vi.fn().mockReturnValue(result$);
    TestBed.configureTestingModule({
      imports: [RestaurantDetailComponent],
      providers: [
        provideRouter([]),
        { provide: RestaurantService, useValue: {} },
        { provide: AddressService, useValue: {} },
        { provide: MenuService, useValue: { updateMenuItem } },
        { provide: OrderService, useValue: {} },
        { provide: CouponService, useValue: {} },
        { provide: CartService, useValue: { restaurantId: signal(null), items: signal([]), total: signal(0) } },
        {
          provide: AuthService,
          useValue: { currentUser: signal({ id: 'a1', role: 'ADMIN' }), isAuthenticated: () => true },
        },
      ],
    });
    TestBed.overrideComponent(RestaurantDetailComponent, { set: { template: '', imports: [] } });
    const component = TestBed.createComponent(RestaurantDetailComponent).componentInstance as any;
    component.canManageMenu = () => true;
    component.menuItems.set([dish]);
    component.onEditMenuItem(dish);
    return { component, updateMenuItem };
  }

  it('mantém os IDs, não reativa o prato e só envia o estoque alterado', () => {
    const { component, updateMenuItem } = setup(of({ ...dish, name: 'Lasanha da casa' }));
    component.newDishForm.patchValue({ name: 'Lasanha da casa' });
    component.updateDishSize(1, 'stockQuantity', 12);
    component.addDishSize();
    component.updateDishSize(2, 'name', 'Família');
    component.onCreateMenuItem();

    const [id, payload] = updateMenuItem.mock.calls[0];
    expect(id).toBe('m1');
    expect(payload.available).toBeUndefined();
    expect(payload.sizes[0]).toMatchObject({ id: 's1', name: 'Pequena' });
    expect(payload.sizes[0].stockQuantity).toBeUndefined();
    expect(payload.sizes[0].available).toBeUndefined();
    expect(payload.sizes[1]).toMatchObject({ id: 's2', stockQuantity: 12 });
    expect(payload.sizes[2]).toMatchObject({ name: 'Família', stockQuantity: 30, available: true });
    expect(payload.sizes[2].id).toBeUndefined();
    expect(payload.complementGroups[0]).toMatchObject({ id: 'g1', items: [{ id: 'c1', name: 'Bacon' }] });
    expect(component.menuItems()[0].name).toBe('Lasanha da casa');
    expect(component.showNewItemModal()).toBe(false);
  });

  it('mostra o erro e mantém o formulário aberto quando a API recusa', () => {
    const { component } = setup(throwError(() => ({ error: { detail: 'Prato não encontrado' } })));
    component.onCreateMenuItem();
    expect(component.imageFeedback()).toBe('Prato não encontrado');
    expect(component.showNewItemModal()).toBe(true);
    expect(component.isSavingDish()).toBe(false);
  });
});
