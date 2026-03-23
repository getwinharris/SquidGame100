'use client';

import { useState, useEffect } from 'react';

export default function AbyssBackground() {
  const [particles, setParticles] = useState<Array<{ id: number; left: number; delay: number; duration: number }>>([]);

  useEffect(() => {
    const newParticles = Array.from({ length: 20 }, (_, i) => ({
      id: i,
      left: Math.random() * 100,
      delay: Math.random() * 10,
      duration: 8 + Math.random() * 4
    }));
    setParticles(newParticles);
  }, []);

  return (
    <>
      <div className="abyss-background">
        <div className="stars" />
      </div>

      <div className="floating-particles">
        {particles.map(p => (
          <div
            key={p.id}
            className="particle"
            style={{
              left: `${p.left}%`,
              animationDelay: `${p.delay}s`,
              animationDuration: `${p.duration}s`
            }}
          />
        ))}
      </div>
    </>
  );
}
