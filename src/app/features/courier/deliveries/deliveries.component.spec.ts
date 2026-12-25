import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideIcons } from '@ng-icons/core';
import { lucideBike, lucideMap, lucideNavigation, lucidePackageCheck, lucidePhone, lucideRefreshCw } from '@ng-icons/lucide';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { DeliveriesComponent } from './deliveries.component';
import { CourierService } from '../../../core/services/courier.service';
import { NotificationService } from '../../../core/services/notification.service';
import { Delivery } from '../../../core/models';

describe('DeliveriesComponent', () => {
  const delivery: Delivery = {
    orderId: '99999999-0000',
    status: 'IN_ROUTE',
    restaurantName: 'Burger',
    restaurantAddress: null,
    neighborhood: 'Centro',
    distanceKm: 2,
    deliveryFee: 8,
    total: 40,
    paymentMethod: 'ONLINE',
    changeFor: null,
    createdAt: '',
    deliveryAddress: 'Rua A, 1 & 2',
    customerName: 'Ana',
    customerPhone: '11999999999',
    items: ['1x Smash'],
  };
  const api = {
    getMine: vi.fn(() => of([delivery])),
    getAvailable: vi.fn(() => of([] as Delivery[])),
    getAvailability: vi.fn(() => of({ online: true })),
    setAvailability: vi.fn((online: boolean) => of({ online })),
    complete: vi.fn(() => of(undefined)),
  };

  function render() {
    vi.clearAllMocks();
    TestBed.configureTestingModule({
      imports: [DeliveriesComponent],
      providers: [
        provideIcons({ lucideBike, lucideMap, lucideNavigation, lucidePackageCheck, lucidePhone, lucideRefreshCw }),
        { provide: CourierService, useValue: api },
        { provide: NotificationService, useValue: { lastEvent: signal(null) } },
      ],
    });
    const fixture = TestBed.createComponent(DeliveriesComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('mostra que o pedido online já está pago e monta a rota do Maps', () => {
    const fixture = render();
    expect(fixture.nativeElement.textContent).toContain('Já pago pelo site');
    expect(fixture.componentInstance.mapsUrl('Rua A, 1 & 2')).toContain('destination=Rua%20A%2C%201%20%26%202');
    expect(fixture.componentInstance.wazeUrl('Rua A, 1 & 2')).toContain('q=Rua%20A%2C%201%20%26%202&navigate=yes');
    fixture.destroy();
  });

  it('só envia códigos com 4 números', () => {
    const fixture = render();
    fixture.componentInstance['codes'] = { [delivery.orderId]: '12' };
    fixture.componentInstance.complete(delivery);
    expect(api.complete).not.toHaveBeenCalled();

    fixture.componentInstance['codes'] = { [delivery.orderId]: '4821' };
    fixture.componentInstance.complete(delivery);
    expect(api.complete).toHaveBeenCalledWith(delivery.orderId, '4821');
    fixture.destroy();
  });

  function toggle(fixture: ReturnType<typeof render>): HTMLButtonElement {
    return fixture.nativeElement.querySelector('[role="switch"]');
  }

  it('fica offline e explica por que não há entregas disponíveis', () => {
    const fixture = render();
    expect(toggle(fixture).getAttribute('aria-checked')).toBe('true');

    api.getAvailability.mockReturnValueOnce(of({ online: false }));
    toggle(fixture).click();
    fixture.detectChanges();

    expect(api.setAvailability).toHaveBeenCalledWith(false);
    expect(toggle(fixture).getAttribute('aria-checked')).toBe('false');
    expect(fixture.nativeElement.textContent).toContain('Fique online para ver as entregas disponíveis');
    fixture.destroy();
  });

  it('na conta demo mostra o aviso e mantém o estado anterior', () => {
    const fixture = render();
    api.setAvailability.mockReturnValueOnce(
      throwError(() => ({ error: { detail: 'Esta ação está desativada no modo demonstração.' } }))
    );
    toggle(fixture).click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain('modo demonstração');
    expect(toggle(fixture).getAttribute('aria-checked')).toBe('true');
    fixture.destroy();
  });

  it('busca novas entregas sozinha e o aviso de conexão some quando volta', () => {
    vi.useFakeTimers();
    try {
      const fixture = render();
      api.getAvailable.mockReturnValueOnce(throwError(() => new Error('offline')));
      vi.advanceTimersByTime(20_000);
      fixture.detectChanges();
      expect(fixture.nativeElement.textContent).toContain('Verifique sua conexão');

      api.getAvailable.mockReturnValueOnce(of([{ ...delivery, orderId: 'novo', status: 'READY' }]));
      vi.advanceTimersByTime(20_000);
      fixture.detectChanges();
      expect(fixture.nativeElement.textContent).not.toContain('Verifique sua conexão');
      expect(fixture.nativeElement.textContent).toContain('Disponíveis (1)');
      fixture.destroy();
    } finally {
      vi.useRealTimers();
    }
  });
});
