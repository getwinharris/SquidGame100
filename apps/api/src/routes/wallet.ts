import { Request, Response } from 'express';
import postgres from 'postgres';
import { FEES } from '@squidgame100/shared';

const sql = postgres(process.env.DATABASE_URL || 'postgresql://postgres:password@localhost:5432/squidgame100');

export async function getBalance(req: Request, res: Response) {
  try {
    const userId = (req as any).userId;
    const users = await sql`SELECT wallet_balance FROM users WHERE id = ${userId}`;

    if (users.length === 0) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    res.json({ success: true, data: { balance: parseFloat(users[0].wallet_balance) } });
  } catch (error) {
    console.error('GetBalance error:', error);
    res.status(500).json({ success: false, error: 'Failed to get balance' });
  }
}

export async function createTopup(req: Request, res: Response) {
  try {
    const userId = (req as any).userId;
    const { amount } = req.body;

    if (!amount || amount < 1) {
      return res.status(400).json({ success: false, error: 'Minimum topup is $1' });
    }

    const dlocalOrderId = `TOP_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    res.json({
      success: true,
      data: {
        order_id: dlocalOrderId,
        amount,
        credited_amount: amount * (1 - FEES.TOPUP_PERCENT),
        message: 'Redirect to dLocal to complete payment'
      }
    });
  } catch (error) {
    console.error('CreateTopup error:', error);
    res.status(500).json({ success: false, error: 'Failed to create topup' });
  }
}

export async function confirmTopup(req: Request, res: Response) {
  try {
    const { order_id, user_id, amount } = req.body;

    const user = await sql`SELECT wallet_balance FROM users WHERE id = ${user_id}`;
    if (user.length === 0) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    const creditedAmount = amount * (1 - FEES.TOPUP_PERCENT);
    const newBalance = parseFloat(user[0].wallet_balance) + creditedAmount;

    await sql`UPDATE users SET wallet_balance = ${newBalance}, updated_at = NOW() WHERE id = ${user_id}`;
    await sql`INSERT INTO transactions (user_id, type, amount, balance_after, reference_id) VALUES (${user_id}, 'deposit', ${creditedAmount}, ${newBalance}, ${order_id})`;

    res.json({ success: true, data: { new_balance: newBalance } });
  } catch (error) {
    console.error('ConfirmTopup error:', error);
    res.status(500).json({ success: false, error: 'Failed to confirm topup' });
  }
}

export async function requestWithdrawal(req: Request, res: Response) {
  try {
    const userId = (req as any).userId;
    const { amount } = req.body;

    const user = await sql`SELECT wallet_balance, upi_id FROM users WHERE id = ${userId}`;

    if (user.length === 0) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    if (!user[0].upi_id) {
      return res.status(400).json({ success: false, error: 'Please add UPI ID first' });
    }

    const withdrawalFee = Math.max(amount * FEES.WITHDRAWAL_PERCENT, FEES.WITHDRAWAL_MIN_USD);
    const finalPayout = amount - withdrawalFee;

    if (parseFloat(user[0].wallet_balance) < amount) {
      return res.status(400).json({ success: false, error: 'Insufficient balance' });
    }

    const result = await sql`
      INSERT INTO withdrawals (user_id, amount, fee, final_payout, status)
      VALUES (${userId}, ${amount}, ${withdrawalFee}, ${finalPayout}, 'pending')
      RETURNING id
    `;

    const newBalance = parseFloat(user[0].wallet_balance) - amount;
    await sql`UPDATE users SET wallet_balance = ${newBalance} WHERE id = ${userId}`;
    await sql`INSERT INTO transactions (user_id, type, amount, balance_after, reference_id) VALUES (${userId}, 'withdrawal', ${amount}, ${newBalance}, ${result[0].id})`;

    res.json({
      success: true,
      data: {
        withdrawal_id: result[0].id,
        amount,
        fee: withdrawalFee,
        final_payout: finalPayout,
        new_balance: newBalance
      }
    });
  } catch (error) {
    console.error('RequestWithdrawal error:', error);
    res.status(500).json({ success: false, error: 'Failed to request withdrawal' });
  }
}
