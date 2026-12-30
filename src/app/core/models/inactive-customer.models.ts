export type InactiveDaysFilter = 15 | 30 | 60;

export interface InactiveCustomerResponse {
  customerId: string;
  name: string;
  phone: string;
  lastOrderAt: string;
  daysSinceLastOrder: number;
  totalOrders: number;
  totalSpent: number;
  averageTicket: number;
  favoriteDish: string | null;
  lastContactedAt: string | null;
  demo: boolean;
}

export interface InactiveCustomersSummaryResponse {
  inactive15DaysCount: number;
  inactive15DaysRevenue: number;
  inactive30DaysCount: number;
  inactive30DaysRevenue: number;
  inactive60DaysCount: number;
  inactive60DaysRevenue: number;
  hasCompletedOrders: boolean;
  demo: boolean;
}

export interface InactiveCustomerContactResponse {
  restaurantId: string;
  customerId: string;
  lastContactedAt: string;
}
