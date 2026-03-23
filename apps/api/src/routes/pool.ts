import { Request, Response } from 'express';
import postgres from 'postgres';
import { ENTRY_FEES, FEES, POOL_STATUS, DRAW_TRIGGERS } from '@squidgame100/shared';

const sql = postgres(process.env.DATABASE_URL || 'postgresql://postgres:password@localhost:5432/squidgame100');

export async function getActivePool(req: Request, res: Response) {
  try {
    const { entry_fee } = req.query;
    let poolList;

    if (entry_fee) {
      poolList = await sql`SELECT * FROM pools WHERE status = ${POOL_STATUS.ACTIVE} AND entry_fee = ${entry_fee} ORDER BY created_at DESC LIMIT 1`;
    } else {
      poolList = await sql`SELECT * FROM pools WHERE status = ${POOL_STATUS.ACTIVE} ORDER BY created_at DESC LIMIT 1`;
    }

    if (poolList.length === 0) {
      const newPool = await sql`
        INSERT INTO pools (entry_fee, seat_count, status, started_at, draw_at)
        VALUES (${ENTRY_FEES.GOLD}, 0, ${POOL_STATUS.ACTIVE}, NOW(), NOW() + INTERVAL '6 hours')
        RETURNING *
      `;

      for (let i = 0; i < 100; i++) {
        await sql`INSERT INTO seats (pool_id, seat_number, status) VALUES (${newPool[0].id}, ${i}, 'available')`;
      }

      const seats = await sql`SELECT * FROM seats WHERE pool_id = ${newPool[0].id}`;
      return res.json({ success: true, data: { ...newPool[0], seats } });
    }

    const pool = poolList[0];
    const seats = await sql`SELECT * FROM seats WHERE pool_id = ${pool.id}`;

    res.json({
      success: true,
      data: {
        ...pool,
        seats: seats.map(s => ({
          seat_number: s.seat_number,
          user_id: s.user_id,
          status: s.status,
          booked_at: s.booked_at
        }))
      }
    });
  } catch (error) {
    console.error('GetActivePool error:', error);
    res.status(500).json({ success: false, error: 'Failed to get pool' });
  }
}

export async function getPoolDetails(req: Request, res: Response) {
  try {
    const { id } = req.params;

    const pools = await sql`SELECT * FROM pools WHERE id = ${id}`;
    if (pools.length === 0) {
      return res.status(404).json({ success: false, error: 'Pool not found' });
    }

    const seats = await sql`SELECT * FROM seats WHERE pool_id = ${id}`;

    res.json({
      success: true,
      data: {
        ...pools[0],
        seats: seats.map(s => ({
          seat_number: s.seat_number,
          user_id: s.user_id,
          status: s.status,
          booked_at: s.booked_at
        }))
      }
    });
  } catch (error) {
    console.error('GetPoolDetails error:', error);
    res.status(500).json({ success: false, error: 'Failed to get pool' });
  }
}

export async function bookSeat(req: Request, res: Response) {
  try {
    const userId = (req as any).userId;
    const { pool_id, seat_number } = req.body;

    if (seat_number < 0 || seat_number > 99) {
      return res.status(400).json({ success: false, error: 'Invalid seat number' });
    }

    const result = await sql.transaction(async (trx) => {
      const pools = await trx`SELECT * FROM pools WHERE id = ${pool_id} FOR UPDATE`;

      if (pools.length === 0) {
        throw new Error('Pool not found');
      }

      const pool = pools[0];

      if (pool.status !== POOL_STATUS.ACTIVE) {
        throw new Error('Pool is not active');
      }

      const user = await trx`SELECT wallet_balance FROM users WHERE id = ${userId} FOR UPDATE`;

      if (user.length === 0) {
        throw new Error('User not found');
      }

      const balance = parseFloat(user[0].wallet_balance);
      const entryFee = parseFloat(pool.entry_fee);

      if (balance < entryFee) {
        throw new Error('Insufficient balance');
      }

      const existingSeat = await trx`SELECT * FROM seats WHERE pool_id = ${pool_id} AND seat_number = ${seat_number} FOR UPDATE`;

      if (existingSeat.length > 0 && existingSeat[0].status === 'booked') {
        throw new Error('Seat already booked');
      }

      const newBalance = balance - entryFee;
      await trx`UPDATE users SET wallet_balance = ${newBalance} WHERE id = ${userId}`;

      let seat;
      if (existingSeat.length === 0) {
        seat = await trx`
          INSERT INTO seats (pool_id, seat_number, user_id, status, booked_at)
          VALUES (${pool_id}, ${seat_number}, ${userId}, 'booked', NOW())
          RETURNING *
        `;
      } else {
        seat = await trx`
          UPDATE seats SET user_id = ${userId}, status = 'booked', booked_at = NOW()
          WHERE pool_id = ${pool_id} AND seat_number = ${seat_number}
          RETURNING *
        `;
      }

      const newSeatCount = pool.seat_count + 1;
      await trx`UPDATE pools SET seat_count = ${newSeatCount} WHERE id = ${pool_id}`;

      await trx`
        INSERT INTO transactions (user_id, type, amount, balance_after, reference_id)
        VALUES (${userId}, 'pool_entry', ${entryFee}, ${newBalance}, ${pool_id})
      `;

      return {
        seat: seat[0],
        newBalance,
        newSeatCount,
        shouldTriggerDraw: newSeatCount >= 100
      };
    });

    if (result.shouldTriggerDraw) {
      setImmediate(async () => {
        try {
          await executeDraw(pool_id, DRAW_TRIGGERS.FILLED);
        } catch (error) {
          console.error('Auto-draw error:', error);
        }
      });
    }

    res.json({
      success: true,
      data: {
        seat_number,
        user_id: userId,
        status: 'booked',
        new_balance: result.newBalance,
        seats_filled: result.newSeatCount,
        seats_remaining: 100 - result.newSeatCount
      }
    });
  } catch (error: any) {
    console.error('BookSeat error:', error);
    res.status(400).json({ success: false, error: error.message || 'Failed to book seat' });
  }
}

export async function getPoolHistory(req: Request, res: Response) {
  try {
    const userId = (req as any).userId;

    const userSeats = await sql`
      SELECT s.*, p.entry_fee, p.status as pool_status, p.winner_id, p.prize_amount, p.ended_at
      FROM seats s
      JOIN pools p ON s.pool_id = p.id
      WHERE s.user_id = ${userId}
      ORDER BY s.booked_at DESC
      LIMIT 50
    `;

    res.json({ success: true, data: userSeats });
  } catch (error) {
    console.error('GetPoolHistory error:', error);
    res.status(500).json({ success: false, error: 'Failed to get history' });
  }
}

export async function executeDraw(poolId: string, trigger: string = DRAW_TRIGGERS.TIMER) {
  try {
    const result = await sql.transaction(async (trx) => {
      const pools = await trx`SELECT * FROM pools WHERE id = ${poolId} FOR UPDATE`;

      if (pools.length === 0) {
        throw new Error('Pool not found');
      }

      const pool = pools[0];

      if (pool.status !== POOL_STATUS.ACTIVE) {
        throw new Error('Pool already closed');
      }

      if (pool.seat_count === 0) {
        await trx`UPDATE pools SET status = ${POOL_STATUS.CLOSED}, ended_at = NOW() WHERE id = ${poolId}`;
        return { winner: null, prize: 0, participants: 0 };
      }

      const bookedSeats = await trx`SELECT * FROM seats WHERE pool_id = ${poolId} AND status = 'booked'`;

      const randomIndex = Math.floor(Math.random() * bookedSeats.length);
      const winnerSeat = bookedSeats[randomIndex];
      const winnerId = winnerSeat.user_id;

      const totalPool = pool.seat_count * parseFloat(pool.entry_fee);
      const rake = totalPool * FEES.POOL_RAKE_PERCENT;
      const prize = totalPool - rake;

      await trx`
        UPDATE pools
        SET status = ${POOL_STATUS.CLOSED},
            winner_id = ${winnerId},
            prize_amount = ${prize},
            draw_triggered_by = ${trigger},
            ended_at = NOW()
        WHERE id = ${poolId}
      `;

      const winner = await trx`SELECT wallet_balance FROM users WHERE id = ${winnerId}`;
      const newBalance = parseFloat(winner[0].wallet_balance) + prize;
      await trx`UPDATE users SET wallet_balance = ${newBalance} WHERE id = ${winnerId}`;

      await trx`
        INSERT INTO transactions (user_id, type, amount, balance_after, reference_id)
        VALUES (${winnerId}, 'pool_payout', ${prize}, ${newBalance}, ${poolId})
      `;

      const newPool = await trx`
        INSERT INTO pools (entry_fee, seat_count, status, started_at, draw_at)
        VALUES (${pool.entry_fee}, 0, ${POOL_STATUS.ACTIVE}, NOW(), NOW() + INTERVAL '6 hours')
        RETURNING *
      `;

      for (let i = 0; i < 100; i++) {
        await trx`
          INSERT INTO seats (pool_id, seat_number, status)
          VALUES (${newPool[0].id}, ${i}, 'available')
        `;
      }

      return {
        winner: winnerId,
        prize,
        participants: pool.seat_count,
        newPoolId: newPool[0].id
      };
    });

    console.log(`Draw executed for pool ${poolId}: Winner=${result.winner}, Prize=${result.prize}`);

    return result;
  } catch (error) {
    console.error('ExecuteDraw error:', error);
    throw error;
  }
}
