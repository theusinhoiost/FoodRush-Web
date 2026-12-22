import { AddressRequest, AddressResponse } from './address.models';

export interface RestaurantRequest {
  ownerId: string;
  tradeName: string;
  cnpj: string;
  phone: string;
  baseDeliveryFee: number;
  feePerKm?: number;
  maxDeliveryRadiusKm?: number | null;
  minOrderValue?: number;
  referralCode?: string;
  address: AddressRequest;
}

export interface RestaurantResponse {
  id: string;
  ownerId: string;
  tradeName: string;
  cnpj: string;
  baseDeliveryFee: number;
  feePerKm?: number;
  maxDeliveryRadiusKm?: number | null;
  minOrderValue?: number;
  isDemo?: boolean;
  latitude?: number;
  longitude?: number;
  address?: AddressResponse;
  isOpen: boolean;
  commissionRate?: number;
  mpConnected?: boolean;
  mpCollectorId?: string;
  imageUrl?: string | null;
  bannerUrl?: string | null;
  autoScheduleEnabled?: boolean;
  closedReason?: string | null;
}

export type DayOfWeek =
  | 'MONDAY'
  | 'TUESDAY'
  | 'WEDNESDAY'
  | 'THURSDAY'
  | 'FRIDAY'
  | 'SATURDAY'
  | 'SUNDAY';

export interface OperatingHour {
  dayOfWeek: DayOfWeek;
  enabled: boolean;
  openTime: string;  // "HH:mm" or "HH:mm:ss"
  closeTime: string; // "HH:mm" or "HH:mm:ss"
}

export interface RestaurantClosure {
  id: string;
  startDate: string; // "YYYY-MM-DD"
  endDate: string;   // "YYYY-MM-DD"
  reason?: string | null;
}

export interface RestaurantScheduleRequest {
  autoScheduleEnabled: boolean;
  hours: OperatingHour[];
}

export interface RestaurantClosureRequest {
  startDate: string;
  endDate: string;
  reason?: string;
}

export interface RestaurantScheduleResponse {
  restaurantId: string;
  autoScheduleEnabled: boolean;
  effectivelyOpen: boolean;
  closedReason?: string | null;
  hours: OperatingHour[];
  closures: RestaurantClosure[];
}

export interface RestaurantPatchRequest {
  ownerId?: string;
  tradeName?: string;
  cnpj?: string;
  phone?: string;
  baseDeliveryFee?: number;
  feePerKm?: number;
  maxDeliveryRadiusKm?: number | null;
  minOrderValue?: number;
  address?: AddressRequest;
  isOpen?: boolean;
  isDemo?: boolean;
}

export interface DeliveryFeeEstimateResponse {
  restaurantId: string;
  restaurantName: string;
  distanceKm: number;
  baseFee: number;
  feePerKm: number;
  totalDeliveryFee: number;
  estimatedMinutes: number;
}
