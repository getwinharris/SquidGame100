import { Request, Response } from 'express';
import postgres from 'postgres';

const sql = postgres(process.env.DATABASE_URL || 'postgresql://postgres:password@localhost:5432/squidgame100');

export async function getStats(req: Request, res: Response) {
  try {
    const totalProfit = await sql`
      SELECT COALESCE(SUM(p.entry_fee * p.seat_count * 0.03), 0) as rake
      FROM pools p
      WHERE p.status = 'closed' AND p.draw_triggered_by = 'filled'
    `;

    const currentFloat = await sql`
      SELECT COALESCE(SUM(p.entry_fee * p.seat_count), 0) as float
      FROM pools p
      WHERE p.status = 'active'
    `;

    const activePools = await sql`SELECT COUNT(*) as count FROM pools WHERE status = 'active'`;

    const totalUsers = await sql`SELECT COUNT(*) as count FROM users`;

    const volume24h = await sql`
      SELECT COALESCE(SUM(ABS(t.amount)), 0) as volume
      FROM transactions t
      WHERE t.created_at > NOW() - INTERVAL '24 hours'
    `;

    res.json({
      success: true,
      data: {
        total_profit: parseFloat(totalProfit[0].rake),
        current_float: parseFloat(currentFloat[0].float),
        active_pools: parseInt(activePools[0].count),
        total_users: parseInt(totalUsers[0].count),
        volume_24h: parseFloat(volume24h[0].volume)
      }
    });
  } catch (error) {
    console.error('GetStats error:', error);
    res.status(500).json({ success: false, error: 'Failed to get stats' });
  }
}

export async function listPools(req: Request, res: Response) {
  try {
    const { status, limit = 20 } = req.query;

    let query;
    if (status) {
      query = await sql`SELECT * FROM pools WHERE status = ${status} ORDER BY created_at DESC LIMIT ${limit}`;
    } else {
      query = await sql`SELECT * FROM pools ORDER BY created_at DESC LIMIT ${limit}`;
    }

    res.json({ success: true, data: query });
  } catch (error) {
    console.error('ListPools error:', error);
    res.status(500).json({ success: false, error: 'Failed to list pools' });
  }
}

export async function forceDraw(req: Request, res: Response) {
  try {
    const { id } = req.params;

    const pools = await sql`SELECT * FROM pools WHERE id = ${id}`;
    if (pools.length === 0) {
      return res.status(404).json({ success: false, error: 'Pool not found' });
    }

    const { executeDraw } = await import('./pool');
    const result = await executeDraw(id, 'admin');

    res.json({ success: true, data: result });
  } catch (error: any) {
    console.error('ForceDraw error:', error);
    res.status(400).json({ success: false, error: error.message });
  }
}
