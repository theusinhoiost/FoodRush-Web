import { TestBed } from '@angular/core/testing';
import { CheckoutAttemptService } from './checkout-attempt.service';
import { OrderCreateRequest } from '../models';

describe('CheckoutAttemptService', () => {
  const order: OrderCreateRequest = {
    customerId: 'u1',
    restaurantId: 'r1',
    items: [{ menuItemId: 'd1', quantity: 1 }],
  };

  beforeEach(() => sessionStorage.clear());

  it('mantém a chave ao reenviar o mesmo pedido, inclusive após recarregar', () => {
    const key = TestBed.inject(CheckoutAttemptService).keyFor(order);
    expect(TestBed.inject(CheckoutAttemptService).keyFor({ ...order })).toBe(key);

    TestBed.resetTestingModule();
    expect(TestBed.inject(CheckoutAttemptService).keyFor(order)).toBe(key);
  });

  it('gera nova chave quando o pedido muda ou é concluído', () => {
    const service = TestBed.inject(CheckoutAttemptService);
    const first = service.keyFor(order);
    const changed = service.keyFor({ ...order, items: [{ menuItemId: 'd1', quantity: 2 }] });
    expect(changed).not.toBe(first);

    service.complete();
    expect(service.keyFor({ ...order, items: [{ menuItemId: 'd1', quantity: 2 }] })).not.toBe(changed);
  });
});
