import { UserRole } from './user.models';

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

export type BillingModel = 'COMMISSION' | 'SUBSCRIPTION';
export type PlanType = 'COMMISSION' | 'PRO' | 'SCALE';
export type SubscriptionStatus = 'TRIAL' | 'ACTIVE' | 'PAST_DUE' | 'CANCELED';
export type InvoiceStatus = 'PENDING' | 'PAID' | 'OVERDUE';

export interface AdminRestaurantResponse {
  id: string;
  tradeName: string;
  cnpj: string;
  phone: string;
  ownerId: string;
  ownerName: string;
  ownerEmail: string;
  commissionRate: number;
  billingModel: BillingModel;
  planType?: PlanType;
  pendingPlanType?: PlanType | null;
  monthlyFee: number;
  subscriptionStatus: SubscriptionStatus;
  subscriptionExpiresAt?: string | null;
  inActiveTrial: boolean;
  trialDaysRemaining: number;
  cycleOrderCount?: number;
  overageOrders?: number;
  overageAmount?: number;
  mpConnected: boolean;
  mpCollectorId?: string;
  mpConnectedAt?: string;
  isOpen: boolean;
  baseDeliveryFee: number;
  suspended?: boolean;
  suspensionReason?: string | null;
  suspendedAt?: string | null;
}

export interface AdminUserResponse {
  id: string;
  name: string;
  email: string;
  phone: string;
  cpf?: string;
  role: UserRole;
  active: boolean;
}

export interface AdminMetricsResponse {
  totalRestaurants: number;
  connectedRestaurants: number;
  trialRestaurants?: number;
  subscriptionRestaurants?: number;
  commissionRestaurants?: number;
  proRestaurants?: number;
  scaleRestaurants?: number;
  totalCycleOverageAmount?: number;
  totalUsers: number;
  totalOrders: number;
  totalGrossVolume: number;
  totalPlatformFees: number;
  estimatedMonthlyRecurringRevenue?: number;
}

export interface AdminUpdateCommissionRequest {
  commissionRate: number;
}

export interface AdminUpdateBillingRequest {
  billingModel: BillingModel;
  planType?: PlanType;
  commissionRate?: number;
  monthlyFee?: number;
  subscriptionStatus?: SubscriptionStatus;
}

export interface RestaurantInvoiceResponse {
  id: string;
  referenceMonth: string;
  amount: number;
  baseAmount?: number;
  overageOrders?: number;
  overageAmount?: number;
  planType?: PlanType | null;
  status: InvoiceStatus;
  mpPaymentId?: string | null;
  qrCode?: string | null;
  dueDate: string;
  paidAt?: string | null;
  createdAt: string;
}

export interface RestaurantBillingResponse {
  restaurantId: string;
  tradeName: string;
  billingModel: BillingModel;
  planType?: PlanType;
  pendingPlanType?: PlanType | null;
  commissionRate: number;
  monthlyFee: number;
  subscriptionStatus: SubscriptionStatus;
  currentCycleStart?: string | null;
  subscriptionExpiresAt?: string | null;
  inActiveTrial: boolean;
  trialDaysRemaining: number;
  commissionFree: boolean;
  cycleOrderCount?: number;
  includedOrdersPerCycle?: number | null;
  overageOrders?: number;
  overageAmount?: number;
  nextInvoiceTotal?: number;
  limitAlertLevel?: string | null;
  limitAlertMessage?: string | null;
  invoices: RestaurantInvoiceResponse[];
}
