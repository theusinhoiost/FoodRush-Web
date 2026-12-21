export type ReferralStatus =
  | 'AGUARDANDO_CADASTRO'
  | 'EM_TRIAL'
  | 'ATIVA'
  | 'LIBERADA'
  | 'PAGA'
  | 'BLOQUEADA'
  | 'CANCELADA';

export interface ReferralCreateRequest {
  referrerName: string;
  referrerEmail: string;
  referrerPhone: string;
  referrerDocument?: string;
  referrerAddress?: string;
  referrerPixKey: string;
}

export interface ReferralResponse {
  id: string;
  code: string;
  shareLink: string;
  referrerName: string;
  referrerEmail: string;
  referrerPhone: string;
  referrerPixKey: string;
  referredRestaurantId?: string | null;
  referredRestaurantName?: string | null;
  status: ReferralStatus;
  blockReason?: string | null;
  rewardAmount: number;
  totalPaidToPlatform: number;
  targetAmount: number;
  paidMonthsCount: number;
  createdAt: string;
  releasedAt?: string | null;
  paidAt?: string | null;
}
