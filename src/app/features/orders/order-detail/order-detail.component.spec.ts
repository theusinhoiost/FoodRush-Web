import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { OrderDetailComponent } from './order-detail.component';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { OrderService } from '../../../core/services/order.service';
import { PaymentService } from '../../../core/services/payment.service';
import { ThermalReceiptService } from '../../../core/services/thermal-receipt.service';
import { OrderResponse } from '../../../core/models';

describe('OrderDetailComponent', () => {
  function create() {
    TestBed.configureTestingModule({
      imports: [OrderDetailComponent],
      providers: [
        { provide: ActivatedRoute, useValue: {} },
        { provide: AuthService, useValue: { currentUser: signal({ role: 'CLIENT' }) } },
        { provide: NotificationService, useValue: { lastEvent: signal(null) } },
        { provide: OrderService, useValue: {} },
        { provide: PaymentService, useValue: {} },
        { provide: ThermalReceiptService, useValue: {} },
      ],
    });
    return TestBed.createComponent(OrderDetailComponent).componentInstance;
  }

  it('mostra CONFIRMED na etapa de pagamento da linha do tempo', () => {
    const component = create();
    expect(component.isStepCompleted('CONFIRMED', 'CREATED')).toBe(true);
    expect(component.isStepCompleted('CONFIRMED', 'PAID')).toBe(true);
    expect(component.isStepCompleted('CONFIRMED', 'PREPARING')).toBe(false);
    expect(component.getStatusLabel('CONFIRMED')).toBe('Pedido Confirmado');
  });

  it('deixa o cliente cancelar um pedido CONFIRMED só nos 5 primeiros minutos', () => {
    const component = create();
    const order = (createdAt: number) =>
      ({ status: 'CONFIRMED', createdAt: new Date(createdAt).toISOString() }) as OrderResponse;

    component['order'].set(order(Date.now()));
    expect(component['canCancelOrder']()).toBe(true);

    component['order'].set(order(Date.now() - 6 * 60_000));
    expect(component['canCancelOrder']()).toBe(false);
  });
});
