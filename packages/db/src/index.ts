import postgres from 'postgres';
import { sql } from 'drizzle-orm';
import { users, pools, seats, withdrawals, transactions } from './schema';

const connectionString = process.env.DATABASE_URL || 'postgresql://postgres:password@localhost:5432/squidgame100';

const client = postgres(connectionString);

export async function initializeDatabase() {
  console.log('Initializing database...');

  await client`CREATE EXTENSION IF NOT EXISTS "pgcrypto"`;

  await client`CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    phone VARCHAR(20) UNIQUE NOT NULL,
    wallet_balance DECIMAL(12,2) DEFAULT 0.00,
    upi_id VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`;

  await client`CREATE TABLE IF NOT EXISTS pools (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entry_fee DECIMAL(10,2) NOT NULL,
    seat_count INTEGER DEFAULT 0,
    status VARCHAR(20) DEFAULT 'active',
    winner_id UUID REFERENCES users(id),
    prize_amount DECIMAL(12,2),
    draw_triggered_by VARCHAR(20) DEFAULT 'timer',
    started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    draw_at TIMESTAMP,
    ended_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`;

  await client`CREATE TABLE IF NOT EXISTS seats (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pool_id UUID REFERENCES pools(id) ON DELETE CASCADE,
    seat_number INTEGER NOT NULL CHECK (seat_number >= 0 AND seat_number <= 99),
    user_id UUID REFERENCES users(id),
    status VARCHAR(20) DEFAULT 'available',
    booked_at TIMESTAMP,
    UNIQUE(pool_id, seat_number)
  )`;

  await client`CREATE TABLE IF NOT EXISTS withdrawals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    amount DECIMAL(12,2) NOT NULL,
    fee DECIMAL(12,2) NOT NULL,
    final_payout DECIMAL(12,2) NOT NULL,
    status VARCHAR(20) DEFAULT 'pending',
    dlocal_batch_id VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    processed_at TIMESTAMP
  )`;

  await client`CREATE TABLE IF NOT EXISTS transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    type VARCHAR(20) NOT NULL,
    amount DECIMAL(12,2) NOT NULL,
    balance_after DECIMAL(12,2) NOT NULL,
    reference_id UUID,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`;

  await client`CREATE INDEX IF NOT EXISTS idx_seats_pool_id ON seats(pool_id)`;
  await client`CREATE INDEX IF NOT EXISTS idx_pools_status ON pools(status)`;
  await client`CREATE INDEX IF NOT EXISTS idx_transactions_user_id ON transactions(user_id)`;

  console.log('Database initialized successfully');
}

export { users, pools, seats, withdrawals, transactions };
export { sql };
