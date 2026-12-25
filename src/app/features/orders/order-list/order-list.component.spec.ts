import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';
import { OrderListComponent } from './order-list.component';
import { AuthService } from '../../../core/services/auth.service';
import { CourierService } from '../../../core/services/courier.service';
import { NotificationService } from '../../../core/services/notification.service';
import { OrderService } from '../../../core/services/order.service';
import { RestaurantService } from '../../../core/services/restaurant.service';
import { ThermalReceiptService } from '../../../core/services/thermal-receipt.service';
import { OrderResponse } from '../../../core/models';

describe('OrderListComponent', () => {
  function create() {
    TestBed.configureTestingModule({
      imports: [OrderListComponent],
      providers: [
        { provide: ActivatedRoute, useValue: { snapshot: { routeConfig: { path: 'kds' } } } },
        { provide: AuthService, useValue: { currentUser: signal(null), isAuthenticated: signal(false) } },
        { provide: CourierService, useValue: {} },
        { provide: NotificationService, useValue: { lastEvent: signal(null) } },
        { provide: OrderService, useValue: {} },
        { provide: RestaurantService, useValue: { findAll: () => of([]) } },
        { provide: ThermalReceiptService, useValue: {} },
      ],
    });
    return TestBed.createComponent(OrderListComponent).componentInstance;
  }

  it('avança pedidos CONFIRMED para o preparo, como os PAID', () => {
    const component = create();
    expect(component.getNextStatus('CONFIRMED')).toBe('PREPARING');
    expect(component.getNextStatus('PAID')).toBe('PREPARING');
    expect(component.getStatusLabel('CONFIRMED')).toBe('Confirmado');
  });

  it('permite escolher o entregador de um pedido CONFIRMED', () => {
    const component = create();
    component['couriers'].set([{ id: 'c1', name: 'Lucas', phone: '11999999999' }]);
    expect(component.canChooseCourier({ status: 'CONFIRMED' } as OrderResponse)).toBe(true);
    expect(component.canChooseCourier({ status: 'IN_ROUTE' } as OrderResponse)).toBe(false);
  });
});
