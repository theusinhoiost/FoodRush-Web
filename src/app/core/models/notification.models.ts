import { OrderStatus } from './order.models';

export type NotificationType =
  | 'ORDER_STATUS_CHANGED'
  | 'NEW_PAID_ORDER'
  | 'ORDER_CANCELED'
  | 'ORDER_READY';

export type NotificationAudience = 'CLIENT' | 'RESTAURANT' | 'COURIER';

export interface NotificationEvent {
  id: string;
  type: NotificationType;
  audience: NotificationAudience;
  orderId: string;
  restaurantId: string;
  customerId: string;
  previousStatus?: OrderStatus;
  newStatus: OrderStatus;
  title: string;
  message: string;
  occurredAt: string;
  read?: boolean;
}
