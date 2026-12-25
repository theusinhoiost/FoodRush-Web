import { AddressRequest } from './address.models';

export type OrderPaymentMethod = 'ONLINE' | 'CASH_ON_DELIVERY' | 'CARD_ON_DELIVERY';

export type OrderStatus =
  | 'CREATED'
  | 'PAID'
  /** Aceito pela API (CREATED -> CONFIRMED -> PREPARING); equivale a PAID na interface. */
  | 'CONFIRMED'
  | 'PREPARING'
  | 'READY'
  | 'IN_ROUTE'
  | 'DELIVERED'
  | 'CANCELED';

export interface OrderItemComplementRequest {
  complementItemId: string;
  quantity?: number;
}

export interface OrderItemRequest {
  menuItemId: string;
  sizeId?: string;
  quantity: number;
  complements?: OrderItemComplementRequest[];
  notes?: string;
}

export interface OrderCreateRequest {
  customerId: string;
  restaurantId: string;
  deliveryAddress?: string;
  deliveryAddressId?: string;
  deliveryDestination?: AddressRequest;
  deliveryComplement?: string;
  idempotencyKey?: string;
  paymentMethod?: OrderPaymentMethod;
  changeFor?: number | null;
  couponCode?: string | null;
  items: OrderItemRequest[];
}

export interface OrderStatusUpdateRequest {
  status: OrderStatus;
}

export interface OrderItemComplementResponse {
  id: string;
  complementItemId: string;
  name: string;
  price: number;
  quantity: number;
}

export interface OrderItemResponse {
  id: string;
  menuItemId: string;
  menuItemName: string;
  sizeId?: string;
  sizeName?: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  complements: OrderItemComplementResponse[];
  notes?: string | null;
}

export interface OrderResponse {
  id: string;
  customerId: string;
  customerName: string;
  restaurantId: string;
  restaurantName: string;
  status: OrderStatus;
  subtotal: number;
  deliveryFee: number;
  total: number;
  deliveryAddress?: string;
  idempotencyKey?: string;
  createdAt: string;
  updatedAt: string;
  items: OrderItemResponse[];
  cancellationReason?: string | null;
  cancelledBy?: 'CLIENT' | 'RESTAURANT' | 'ADMIN' | string | null;
  cancelledAt?: string | null;
  paymentMethod?: OrderPaymentMethod;
  changeFor?: number | null;
  couponCode?: string | null;
  discountAmount?: number;
  /** Só é enviado ao cliente do pedido. */
  deliveryCode?: string | null;
  courierId?: string | null;
  courierName?: string | null;
  deliveryIssue?: string | null;
}

