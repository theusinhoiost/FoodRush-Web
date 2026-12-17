export type CouponDiscountType = 'PERCENTAGE' | 'FIXED' | 'FREE_DELIVERY';

export interface CouponRequest {
  code: string;
  description?: string;
  restaurantId?: string | null;
  discountType: CouponDiscountType;
  discountValue: number;
  maxDiscount?: number | null;
  minOrderValue?: number;
  maxUses?: number | null;
  maxUsesPerUser?: number;
  startsAt?: string | null;
  expiresAt?: string | null;
}

export interface CouponResponse {
  id: string;
  code: string;
  description?: string | null;
  scope: 'PLATFORM' | 'RESTAURANT';
  restaurantId?: string | null;
  restaurantName: string;
  discountType: CouponDiscountType;
  discountValue: number;
  maxDiscount?: number | null;
  minOrderValue: number;
  maxUses?: number | null;
  currentUses: number;
  maxUsesPerUser: number;
  startsAt?: string | null;
  expiresAt?: string | null;
  active: boolean;
  createdAt: string;
}

export interface CouponValidateRequest {
  code: string;
  restaurantId: string;
  subtotal: number;
  deliveryFee?: number;
}

export interface CouponValidateResponse {
  valid: boolean;
  code: string;
  description?: string | null;
  scope: 'PLATFORM' | 'RESTAURANT';
  discountType: CouponDiscountType;
  discountAmount: number;
  finalTotal: number;
  message: string;
}
