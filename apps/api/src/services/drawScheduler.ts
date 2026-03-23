import { executeDraw } from '../routes/pool';
import { POOL_STATUS } from '@squidgame100/shared';
import postgres from 'postgres';

const sql = postgres(process.env.DATABASE_URL || 'postgresql://postgres:password@localhost:5432/squidgame100');

let isRunning = false;

export function startDrawScheduler() {
  if (isRunning) return;
  isRunning = true;

  console.log('Draw scheduler started - checking every 30 seconds');

  const checkExpiredPools = async () => {
    try {
      const expiredPools = await sql`
        SELECT id FROM pools
        WHERE status = ${POOL_STATUS.ACTIVE}
        AND draw_at <= NOW()
        AND seat_count > 0
      `;

      for (const pool of expiredPools) {
        console.log(`Triggering timed draw for pool ${pool.id}`);
        try {
          await executeDraw(pool.id, 'timer');
        } catch (error) {
          console.error(`Failed to execute draw for pool ${pool.id}:`, error);
        }
      }
    } catch (error) {
      console.error('Draw scheduler error:', error);
    }
  };

  setInterval(checkExpiredPools, 30 * 1000);
}

export function stopDrawScheduler() {
  isRunning = false;
}
