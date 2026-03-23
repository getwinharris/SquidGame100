'use client';

import { useEffect, useState } from 'react';

interface DrawOverlayProps {
  winnerNumber: number;
  winnerId: string | null;
  prize: number;
  isVisible: boolean;
  onClose: () => void;
}

export default function DrawOverlay({ winnerNumber, winnerId, prize, isVisible, onClose }: DrawOverlayProps) {
  const [showConfetti, setShowConfetti] = useState(false);

  useEffect(() => {
    if (isVisible) {
      setShowConfetti(true);
      const timer = setTimeout(() => {
        setShowConfetti(false);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [isVisible]);

  if (!isVisible) return null;

  const confettiColors = ['#FF8C00', '#FFD700', '#FF6B35', '#4CAF50', '#ff073a'];

  return (
    <div className="draw-overlay" onClick={onClose}>
      {showConfetti && (
        <>
          {Array.from({ length: 50 }, (_, i) => (
            <div
              key={i}
              className="confetti"
              style={{
                left: `${Math.random() * 100}%`,
                backgroundColor: confettiColors[Math.floor(Math.random() * confettiColors.length)],
                animationDelay: `${Math.random() * 2}s`,
                animationDuration: `${2 + Math.random() * 2}s`
              }}
            />
          ))}
        </>
      )}

      <div className="text-center z-10">
        <div className="text-2xl text-gray-400 mb-4 uppercase tracking-widest">
          {winnerId ? 'Winner' : 'No Winner'}
        </div>

        <div className="winner-number mb-8">
          {winnerId ? winnerNumber.toString().padStart(3, '0') : '---'}
        </div>

        {winnerId && (
          <>
            <div className="text-xl text-white mb-2">Prize Pool</div>
            <div className="text-5xl font-bold text-[#FFD700] mb-8">
              ${prize.toFixed(2)}
            </div>

            <div className="animate-pulse text-lg text-green-400">
              Winner announced! Check your wallet.
            </div>
          </>
        )}

        <button
          onClick={onClose}
          className="mt-8 px-8 py-3 bg-[#FF8C00] rounded-lg font-bold text-lg"
        >
          CONTINUE
        </button>
      </div>
    </div>
  );
}
