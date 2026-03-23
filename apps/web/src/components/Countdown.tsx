'use client';

import { useState, useEffect } from 'react';

interface CountdownProps {
  drawAt: string;
  onUrgent?: () => void;
}

export default function Countdown({ drawAt, onUrgent }: CountdownProps) {
  const [timeLeft, setTimeLeft] = useState<{ hours: number; minutes: number; seconds: number; total: number }>({
    hours: 0,
    minutes: 0,
    seconds: 0,
    total: 0
  });
  const [isUrgent, setIsUrgent] = useState(false);

  useEffect(() => {
    const calculateTime = () => {
      const now = new Date().getTime();
      const drawTime = new Date(drawAt).getTime();
      const diff = drawTime - now;

      if (diff <= 0) {
        setTimeLeft({ hours: 0, minutes: 0, seconds: 0, total: 0 });
        return;
      }

      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);

      setTimeLeft({ hours, minutes, seconds, total: diff });

      if (diff < 10 * 60 * 1000) {
        setIsUrgent(true);
        onUrgent?.();
      }
    };

    calculateTime();
    const interval = setInterval(calculateTime, 1000);

    return () => clearInterval(interval);
  }, [drawAt, onUrgent]);

  const formatNum = (num: number): string => {
    return num.toString().padStart(2, '0');
  };

  if (timeLeft.total === 0) {
    return (
      <div className="text-center">
        <div className="text-xl font-bold text-[#ff073a] animate-pulse">
          DRAW IN PROGRESS...
        </div>
      </div>
    );
  }

  return (
    <div className={`text-center ${isUrgent ? 'countdown-urgent' : ''}`}>
      <div className="text-sm text-gray-400 mb-2 uppercase tracking-wider">Next Draw In</div>
      <div className="font-bold text-4xl md:text-5xl tracking-widest">
        <span>{formatNum(timeLeft.hours)}</span>
        <span className="text-[#FF8C00] mx-1">:</span>
        <span>{formatNum(timeLeft.minutes)}</span>
        <span className="text-[#FF8C00] mx-1">:</span>
        <span>{formatNum(timeLeft.seconds)}</span>
      </div>
      {isUrgent && (
        <div className="text-sm text-[#ff073a] mt-2 animate-pulse font-bold">
          HURRY! DRAW IMMINENT
        </div>
      )}
    </div>
  );
}
