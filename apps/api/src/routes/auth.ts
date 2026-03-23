import { Request, Response } from 'express';
import postgres from 'postgres';
import crypto from 'crypto';

const sql = postgres(process.env.DATABASE_URL || 'postgresql://postgres:password@localhost:5432/squidgame100');

const otpStore = new Map<string, { otp: string; expires: number }>();

function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export async function register(req: Request, res: Response) {
  try {
    const { phone } = req.body;

    if (!phone || phone.length < 10) {
      return res.status(400).json({ success: false, error: 'Valid phone number required' });
    }

    const existing = await sql`SELECT id FROM users WHERE phone = ${phone}`;
    let userId: string;

    if (existing.length > 0) {
      userId = existing[0].id;
    } else {
      const result = await sql`INSERT INTO users (phone) VALUES (${phone}) RETURNING id`;
      userId = result[0].id;
    }

    const otp = generateOTP();
    otpStore.set(phone, { otp, expires: Date.now() + 5 * 60 * 1000 });

    console.log(`OTP for ${phone}: ${otp}`);

    res.json({ success: true, message: 'OTP sent', otp });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ success: false, error: 'Registration failed' });
  }
}

export async function login(req: Request, res: Response) {
  try {
    const { phone, otp } = req.body;

    if (!phone || !otp) {
      return res.status(400).json({ success: false, error: 'Phone and OTP required' });
    }

    const stored = otpStore.get(phone);
    if (!stored || stored.otp !== otp || stored.expires < Date.now()) {
      return res.status(401).json({ success: false, error: 'Invalid or expired OTP' });
    }

    otpStore.delete(phone);

    const users = await sql`SELECT id, phone, wallet_balance, upi_id FROM users WHERE phone = ${phone}`;
    const user = users[0];

    const token = crypto.randomBytes(32).toString('hex');

    res.json({ success: true, data: { user, token } });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ success: false, error: 'Login failed' });
  }
}
