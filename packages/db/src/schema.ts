import { pgTable, uuid, varchar, decimal, timestamp, integer, text } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  phone: varchar('phone', { length: 20 }).unique().notNull(),
  walletBalance: decimal('wallet_balance', { precision: 12, scale: 2 }).default('0.00'),
  upiId: varchar('upi_id', { length: 100 }),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const pools = pgTable('pools', {
  id: uuid('id').primaryKey().defaultRandom(),
  entryFee: decimal('entry_fee', { precision: 10, scale: 2 }).notNull(),
  seatCount: integer('seat_count').default(0),
  status: varchar('status', { length: 20 }).default('active'),
  winnerId: uuid('winner_id').references(() => users.id),
  prizeAmount: decimal('prize_amount', { precision: 12, scale: 2 }),
  drawTriggeredBy: varchar('draw_triggered_by', { length: 20 }).default('timer'),
  startedAt: timestamp('started_at').defaultNow(),
  drawAt: timestamp('draw_at'),
  endedAt: timestamp('ended_at'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const seats = pgTable('seats', {
  id: uuid('id').primaryKey().defaultRandom(),
  poolId: uuid('pool_id').references(() => pools.id, { onDelete: 'cascade' }),
  seatNumber: integer('seat_number').notNull(),
  userId: uuid('user_id').references(() => users.id),
  status: varchar('status', { length: 20 }).default('available'),
  bookedAt: timestamp('booked_at'),
});

export const withdrawals = pgTable('withdrawals', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').references(() => users.id),
  amount: decimal('amount', { precision: 12, scale: 2 }).notNull(),
  fee: decimal('fee', { precision: 12, scale: 2 }).notNull(),
  finalPayout: decimal('final_payout', { precision: 12, scale: 2 }).notNull(),
  status: varchar('status', { length: 20 }).default('pending'),
  dlocalBatchId: varchar('dlocal_batch_id', { length: 100 }),
  createdAt: timestamp('created_at').defaultNow(),
  processedAt: timestamp('processed_at'),
});

export const transactions = pgTable('transactions', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').references(() => users.id),
  type: varchar('type', { length: 20 }).notNull(),
  amount: decimal('amount', { precision: 12, scale: 2 }).notNull(),
  balanceAfter: decimal('balance_after', { precision: 12, scale: 2 }).notNull(),
  referenceId: uuid('reference_id'),
  createdAt: timestamp('created_at').defaultNow(),
});
