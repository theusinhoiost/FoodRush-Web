import { OrderPaymentMethod, OrderStatus } from './order.models';

export interface Courier {
  id: string;
  name: string;
  phone: string;
  online?: boolean;
}

export interface CourierAvailability {
  online: boolean;
}

export interface CourierEarningsPeriod {
  deliveries: number;
  fees: number;
}

export interface CourierEarnings {
  today: CourierEarningsPeriod;
  week: CourierEarningsPeriod;
  month: CourierEarningsPeriod;
  /** Dados de exemplo da conta de demonstração. */
  demo: boolean;
}

export interface CourierHistoryItem {
  orderId: string;
  deliveredAt: string;
  restaurantName: string;
  neighborhood: string | null;
  deliveryFee: number;
  demo: boolean;
}

export interface CourierInvite {
  /** Só vem preenchido na criação do convite. */
  token: string | null;
  restaurantName: string;
  expiresAt: string;
}

export interface CourierRegistration {
  name: string;
  email: string;
  password: string;
  phone: string;
  cpf: string;
}

/** Os dados do cliente são nulos até o entregador aceitar a entrega. */
export interface Delivery {
  orderId: string;
  status: OrderStatus;
  restaurantName: string;
  restaurantAddress: string | null;
  neighborhood: string | null;
  distanceKm: number | null;
  deliveryFee: number;
  total: number;
  paymentMethod: OrderPaymentMethod;
  changeFor: number | null;
  createdAt: string;
  deliveryAddress: string | null;
  customerName: string | null;
  customerPhone: string | null;
  items: string[] | null;
  /** Entrega de exemplo da conta de demonstração. */
  demo?: boolean;
}
