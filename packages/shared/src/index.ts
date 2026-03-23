export const ENTRY_FEES = {
  BRONZE: 1.0,
  SILVER: 5.0,
  GOLD: 10.0,
  PLATINUM: 25.0,
} as const;

export type EntryFeeTier = keyof typeof ENTRY_FEES;

export const POOL_DRAW_HOURS = 6;
export const POOL_DRAW_MS = POOL_DRAW_HOURS * 60 * 60 * 1000;

export const FEES = {
  TOPUP_PERCENT: 0.03,
  WITHDRAWAL_PERCENT: 0.03,
  WITHDRAWAL_MIN_USD: 1.2,
  POOL_RAKE_PERCENT: 0.03,
} as const;

export const POOL_STATUS = {
  ACTIVE: 'active',
  DRAW_PENDING: 'draw_pending',
  CLOSED: 'closed',
} as const;

export const SEAT_STATUS = {
  AVAILABLE: 'available',
  BOOKED: 'booked',
} as const;

export const WITHDRAWAL_STATUS = {
  PENDING: 'pending',
  PROCESSING: 'processing',
  COMPLETED: 'completed',
  FAILED: 'failed',
} as const;

export const TRANSACTION_TYPES = {
  DEPOSIT: 'deposit',
  WITHDRAWAL: 'withdrawal',
  POOL_ENTRY: 'pool_entry',
  POOL_PAYOUT: 'pool_payout',
  RAKE: 'rake',
} as const;

export const DRAW_TRIGGERS = {
  TIMER: 'timer',
  FILLED: 'filled',
} as const;

export const API_BASE_URL = 'https://squidgame100.cloud';

export interface User {
  id: string;
  phone: string;
  wallet_balance: number;
  upi_id: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface Pool {
  id: string;
  entry_fee: number;
  seat_count: number;
  status: (typeof POOL_STATUS)[keyof typeof POOL_STATUS];
  winner_id: string | null;
  prize_amount: number | null;
  draw_triggered_by: (typeof DRAW_TRIGGERS)[keyof typeof DRAW_TRIGGERS];
  started_at: Date;
  draw_at: Date;
  ended_at: Date | null;
  created_at: Date;
}

export interface Seat {
  id: string;
  pool_id: string;
  seat_number: number;
  user_id: string | null;
  status: (typeof SEAT_STATUS)[keyof typeof SEAT_STATUS];
  booked_at: Date | null;
}

export interface Withdrawal {
  id: string;
  user_id: string;
  amount: number;
  fee: number;
  final_payout: number;
  status: (typeof WITHDRAWAL_STATUS)[keyof typeof WITHDRAWAL_STATUS];
  dlocal_batch_id: string | null;
  created_at: Date;
  processed_at: Date | null;
}

export interface Transaction {
  id: string;
  user_id: string;
  type: (typeof TRANSACTION_TYPES)[keyof typeof TRANSACTION_TYPES];
  amount: number;
  balance_after: number;
  reference_id: string | null;
  created_at: Date;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface SeatBookingRequest {
  pool_id: string;
  seat_number: number;
}

export interface SeatBookingResponse {
  success: boolean;
  seat?: Seat;
  pool?: Pool;
  error?: string;
}
