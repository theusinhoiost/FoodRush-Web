import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import * as lucide from '@ng-icons/lucide';
import { provideIcons } from '@ng-icons/core';
import { vi } from 'vitest';
import {
  DEFAULT_WHATSAPP_TEMPLATE,
  InactiveCustomersComponent,
} from './inactive-customers.component';
import { InactiveCustomerService } from '../../../core/services/inactive-customer.service';
import { RestaurantService } from '../../../core/services/restaurant.service';
import { CouponService } from '../../../core/services/coupon.service';
import { AuthService } from '../../../core/services/auth.service';
import {
  CouponResponse,
  InactiveCustomerResponse,
  InactiveCustomersSummaryResponse,
  RestaurantResponse,
} from '../../../core/models';

describe('InactiveCustomersComponent', () => {
  const sampleRestaurant: RestaurantResponse = {
    id: 'rest-1',
    ownerId: 'owner-1',
    tradeName: 'Burger da Praça',
    cnpj: '48555407000133',
    baseDeliveryFee: 6.9,
    isOpen: true,
  };

  const sampleCustomer: InactiveCustomerResponse = {
    customerId: 'cust-1',
    name: 'Maria Silva',
    phone: '5519999999999',
    lastOrderAt: new Date(Date.now() - 35 * 86400_000).toISOString(),
    daysSinceLastOrder: 35,
    totalOrders: 4,
    totalSpent: 240,
    averageTicket: 60,
    favoriteDish: 'Smash Burger Duplo',
    lastContactedAt: null,
    demo: false,
  };

  const sampleSummary: InactiveCustomersSummaryResponse = {
    inactive15DaysCount: 3,
    inactive15DaysRevenue: 480,
    inactive30DaysCount: 2,
    inactive30DaysRevenue: 340,
    inactive60DaysCount: 1,
    inactive60DaysRevenue: 120,
    hasCompletedOrders: true,
    demo: false,
  };

  const activeCoupon: CouponResponse = {
    id: 'coup-1',
    code: 'VOLTE10',
    description: '10% de volta',
    scope: 'RESTAURANT',
    restaurantId: 'rest-1',
    restaurantName: 'Burger da Praça',
    discountType: 'PERCENTAGE',
    discountValue: 10,
    minOrderValue: 30,
    currentUses: 2,
    maxUses: 50,
    maxUsesPerUser: 1,
    active: true,
    createdAt: new Date().toISOString(),
  };

  function setup(options?: {
    customers?: InactiveCustomerResponse[];
    summary?: InactiveCustomersSummaryResponse;
    coupons?: CouponResponse[];
    markContactedResult?: ReturnType<typeof of> | ReturnType<typeof throwError>;
  }) {
    localStorage.clear();
    const listMock = vi.fn().mockReturnValue(
      of({
        content: options?.customers ?? [sampleCustomer],
        page: 0,
        size: 20,
        totalElements: (options?.customers ?? [sampleCustomer]).length,
        totalPages: 1,
        first: true,
        last: true,
      })
    );
    const summaryMock = vi.fn().mockReturnValue(of(options?.summary ?? sampleSummary));
    const markContactedMock = vi.fn().mockReturnValue(
      options?.markContactedResult ??
        of({
          restaurantId: 'rest-1',
          customerId: 'cust-1',
          lastContactedAt: new Date().toISOString(),
        })
    );
    const couponsMock = vi.fn().mockReturnValue(of(options?.coupons ?? [activeCoupon]));

    TestBed.configureTestingModule({
      imports: [InactiveCustomersComponent],
      providers: [
        provideRouter([]),
        provideIcons(lucide as unknown as Record<string, string>),
        {
          provide: AuthService,
          useValue: {
            currentUser: signal({ id: 'owner-1', name: 'Carlos', role: 'RESTAURANT' }),
            isAuthenticated: () => true,
          },
        },
        {
          provide: RestaurantService,
          useValue: { findAll: vi.fn().mockReturnValue(of([sampleRestaurant])) },
        },
        {
          provide: InactiveCustomerService,
          useValue: {
            list: listMock,
            getSummary: summaryMock,
            markContacted: markContactedMock,
          },
        },
        {
          provide: CouponService,
          useValue: { listForRestaurant: couponsMock },
        },
      ],
    });

    const fixture = TestBed.createComponent(InactiveCustomersComponent);
    fixture.detectChanges();
    return { fixture, listMock, summaryMock, markContactedMock };
  }

  it('renderiza resumo, lista e monta mensagem padrão com variáveis + cupom opcional', () => {
    const { fixture, markContactedMock } = setup();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.textContent).toContain('Maria Silva');
    expect(el.textContent).toContain('Smash Burger Duplo');
    expect(el.textContent).toContain('há 35 dias');

    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);

    const whatsappBtn = el.querySelector('[data-testid="whatsapp-action-btn"]') as HTMLButtonElement;
    whatsappBtn.click();
    fixture.detectChanges();

    const textarea = el.querySelector('[data-testid="whatsapp-message-textarea"]') as HTMLTextAreaElement;
    expect(textarea.value).toContain('Oi Maria!');
    expect(textarea.value).toContain('Burger da Praça');
    expect(textarea.value).toContain('Smash Burger Duplo');
    expect(textarea.value).toContain('/restaurants/rest-1');

    // Inclui cupom ativo
    const couponCheckbox = el.querySelector('[data-testid="include-coupon-checkbox"]') as HTMLInputElement;
    couponCheckbox.click();
    fixture.detectChanges();
    expect(textarea.value).toContain('VOLTE10');
    expect(textarea.value).toContain('10% OFF');

    // Clica em Abrir WhatsApp -> abre wa.me em nova aba e chama POST contacted
    const confirmBtn = el.querySelector('[data-testid="confirm-open-whatsapp-btn"]') as HTMLButtonElement;
    confirmBtn.click();
    fixture.detectChanges();

    expect(openSpy).toHaveBeenCalledTimes(1);
    const openedUrl = openSpy.mock.calls[0][0] as string;
    expect(openedUrl).toContain('https://wa.me/5519999999999?text=');
    expect(decodeURIComponent(openedUrl)).toContain('VOLTE10');
    expect(markContactedMock).toHaveBeenCalledWith('rest-1', 'cust-1');
    expect(el.textContent).toContain('Contatado hoje');
    openSpy.mockRestore();
  });

  it('mostra estado vazio amigável quando não há pedidos concluídos ainda', () => {
    const { fixture } = setup({
      customers: [],
      summary: {
        inactive15DaysCount: 0,
        inactive15DaysRevenue: 0,
        inactive30DaysCount: 0,
        inactive30DaysRevenue: 0,
        inactive60DaysCount: 0,
        inactive60DaysRevenue: 0,
        hasCompletedOrders: false,
        demo: false,
      },
    });
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Ainda não há pedidos concluídos nesta loja');
  });

  it('mostra estado vazio comemorativo quando não há sumidos no período', () => {
    const { fixture } = setup({ customers: [] });
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Nenhum cliente sumido nesse período. 🎉');
  });

  it('fecha modal sem marcar contato quando a API retorna 403 Modo Demonstração', () => {
    const demoErr = new HttpErrorResponse({
      status: 403,
      error: {
        type: 'https://api.foodrush.com/errors/demo-mode',
        title: 'Modo Demonstração',
        detail: 'Esta ação está desativada no modo demonstração.',
      },
    });
    const { fixture } = setup({ markContactedResult: throwError(() => demoErr) });
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
    const el = fixture.nativeElement as HTMLElement;

    (el.querySelector('[data-testid="whatsapp-action-btn"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    (el.querySelector('[data-testid="confirm-open-whatsapp-btn"]') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(el.querySelector('[data-testid="whatsapp-modal"]')).toBeNull();
    expect(el.querySelector('[data-testid="recent-contact-badge"]')).toBeNull();
    expect(DEFAULT_WHATSAPP_TEMPLATE).toContain('{pratoFavorito}');
    openSpy.mockRestore();
  });
});
