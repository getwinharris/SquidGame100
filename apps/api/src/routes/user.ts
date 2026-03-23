import { Request, Response } from 'express';
import postgres from 'postgres';

const sql = postgres(process.env.DATABASE_URL || 'postgresql://postgres:password@localhost:5432/squidgame100');

export async function getMe(req: Request, res: Response) {
  try {
    const userId = (req as any).userId;
    if (!userId) {
      return res.status(401).json({ success: false, error: 'Unauthorized' });
    }

    const users = await sql`SELECT id, phone, wallet_balance, upi_id, created_at FROM users WHERE id = ${userId}`;
    if (users.length === 0) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    res.json({ success: true, data: users[0] });
  } catch (error) {
    console.error('GetMe error:', error);
    res.status(500).json({ success: false, error: 'Failed to get user' });
  }
}

export async function updateUpi(req: Request, res: Response) {
  try {
    const userId = (req as any).userId;
    const { upi_id } = req.body;

    const upiRegex = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9]+$/;
    if (upi_id && !upiRegex.test(upi_id)) {
      return res.status(400).json({ success: false, error: 'Invalid UPI ID format' });
    }

    await sql`UPDATE users SET upi_id = ${upi_id}, updated_at = NOW() WHERE id = ${userId}`;

    res.json({ success: true, message: 'UPI ID updated' });
  } catch (error) {
    console.error('UpdateUpi error:', error);
    res.status(500).json({ success: false, error: 'Failed to update UPI' });
  }
}
