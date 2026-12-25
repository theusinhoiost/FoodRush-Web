import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideIcons } from '@ng-icons/core';
import { lucideBike, lucideNavigation, lucidePackageCheck, lucidePhone, lucideRefreshCw } from '@ng-icons/lucide';
import { of } from 'rxjs';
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
    complete: vi.fn(() => of(undefined)),
  };

  function render() {
    vi.clearAllMocks();
    TestBed.configureTestingModule({
      imports: [DeliveriesComponent],
      providers: [
        provideIcons({ lucideBike, lucideNavigation, lucidePackageCheck, lucidePhone, lucideRefreshCw }),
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
});
