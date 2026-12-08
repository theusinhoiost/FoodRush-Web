import { TestBed } from '@angular/core/testing';
import { ThermalReceiptService } from './thermal-receipt.service';
import { OrderResponse } from '../models';

describe('ThermalReceiptService', () => {
  let service: ThermalReceiptService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [ThermalReceiptService],
    });
    service = TestBed.inject(ThermalReceiptService);
  });

  it('should build 80mm thermal receipt HTML with items, complements and cash change', () => {
    const order: OrderResponse = {
      id: 'ord-12345678-abcd',
      customerId: 'cust-1',
      customerName: 'Matheus Cliente',
      restaurantId: 'rest-1',
      restaurantName: 'Burger Rush Artesanal',
      status: 'PAID',
      subtotal: 32.9,
      deliveryFee: 6.9,
      total: 39.8,
      deliveryAddress: 'Av. Paulista, 1000',
      paymentMethod: 'CASH_ON_DELIVERY',
      changeFor: 100,
      createdAt: '2026-12-07T20:00:00Z',
      updatedAt: '2026-12-07T20:00:00Z',
      items: [
        {
          id: 'item-1',
          menuItemId: 'dish-1',
          menuItemName: 'Smash Classic',
          sizeName: 'Duplo',
          quantity: 1,
          unitPrice: 32.9,
          totalPrice: 32.9,
          complements: [
            { id: 'c-1', complementItemId: 'ci-1', name: 'Bacon Crocante', price: 4.5, quantity: 1 },
          ],
        },
      ],
    };

    const html = service.buildReceiptHtml(order);

    expect(html).toContain('80mm');
    expect(html).toContain('Burger Rush Artesanal');
    expect(html).toContain('COMANDA DE COZINHA #ORD-1234');
    expect(html).toContain('Smash Classic (Duplo)');
    expect(html).toContain('+ 1x Bacon Crocante');
    expect(html).toContain('DINHEIRO NA ENTREGA');
    expect(html).toContain('60,20');
  });

  it('should display card machine label for CARD_ON_DELIVERY', () => {
    const order: OrderResponse = {
      id: 'ord-87654321',
      customerId: 'cust-1',
      customerName: 'Ana',
      restaurantId: 'rest-1',
      restaurantName: 'Pizzaria Napoli',
      status: 'PAID',
      subtotal: 50,
      deliveryFee: 8,
      total: 58,
      paymentMethod: 'CARD_ON_DELIVERY',
      createdAt: '2026-12-07T20:00:00Z',
      updatedAt: '2026-12-07T20:00:00Z',
      items: [],
    };

    const html = service.buildReceiptHtml(order);
    expect(html).toContain('MAQUININHA NA ENTREGA');
  });
});
