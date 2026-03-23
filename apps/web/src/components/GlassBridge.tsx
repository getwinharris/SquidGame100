'use client';

import { useState, useEffect, useCallback } from 'react';

interface Seat {
  seat_number: number;
  user_id: string | null;
  status: 'available' | 'booked';
  booked_at: string | null;
}

interface Pool {
  id: string;
  entry_fee: number;
  seat_count: number;
  status: 'active' | 'closed';
  started_at: string;
  draw_at: string;
  seats: Seat[];
}

interface GlassBridgeProps {
  pool: Pool | null;
  userId: string | null;
  onSeatBook: (seatNumber: number) => Promise<{ success: boolean; error?: string }>;
  isRushMode: boolean;
}

export default function GlassBridge({ pool, userId, onSeatBook, isRushMode }: GlassBridgeProps) {
  const [animatingSeats, setAnimatingSeats] = useState<Set<number>>(new Set());
  const [rippleFrom, setRippleFrom] = useState<number | null>(null);
  const [showConfetti, setShowConfetti] = useState(false);

  const handleSeatClick = useCallback(async (seatNumber: number) => {
    if (!pool || pool.status !== 'active') return;
    if (animatingSeats.has(seatNumber)) return;

    const seat = pool.seats.find(s => s.seat_number === seatNumber);
    if (seat?.status === 'booked') return;

    setAnimatingSeats(prev => new Set(prev).add(seatNumber));

    const result = await onSeatBook(seatNumber);

    if (result.success) {
      setRippleFrom(seatNumber);
      setTimeout(() => setRippleFrom(null), 600);
    }

    setTimeout(() => {
      setAnimatingSeats(prev => {
        const next = new Set(prev);
        next.delete(seatNumber);
        return next;
      });
    }, 500);
  }, [pool, onSeatBook, animatingSeats]);

  const getSeatClass = (seatNumber: number): string => {
    const seat = pool?.seats.find(s => s.seat_number === seatNumber);
    const isAnimating = animatingSeats.has(seatNumber);

    if (isAnimating) return 'tile-available tile-rejected';

    if (seat?.status === 'booked') {
      if (seat.user_id === userId) {
        return 'glass-tile tile-booked tile-booked-own';
      }
      return 'glass-tile tile-booked';
    }

    return 'glass-tile tile-available';
  };

  const formatNumber = (num: number): string => {
    return num.toString().padStart(3, '0');
  };

  return (
    <div className={`${isRushMode ? 'rush-mode' : ''}`}>
      <div className="glass-grid">
        {Array.from({ length: 100 }, (_, i) => (
          <div
            key={i}
            className={getSeatClass(i)}
            onClick={() => handleSeatClick(i)}
            style={{ position: 'relative' }}
          >
            {rippleFrom !== null && (
              <div className="ripple" />
            )}
            <span className="cinema-number ticket-emboss">
              {formatNumber(i)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
