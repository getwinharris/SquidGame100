'use client';

import { useState, useEffect, useCallback } from 'react';
import AbyssBackground from '@/components/AbyssBackground';
import GlassBridge from '@/components/GlassBridge';
import Countdown from '@/components/Countdown';
import DrawOverlay from '@/components/DrawOverlay';
import Header from '@/components/Header';
import Toast from '@/components/Toast';
import { api } from '@/lib/api';

interface User {
  id: string;
  phone: string;
  wallet_balance: number;
  upi_id?: string;
}

interface Pool {
  id: string;
  entry_fee: number;
  seat_count: number;
  status: 'active' | 'closed';
  started_at: string;
  draw_at: string;
  seats: Array<{
    seat_number: number;
    user_id: string | null;
    status: 'available' | 'booked';
    booked_at: string | null;
  }>;
}

export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const [pool, setPool] = useState<Pool | null>(null);
  const [isRushMode, setIsRushMode] = useState(false);
  const [showDrawOverlay, setShowDrawOverlay] = useState(false);
  const [winnerNumber, setWinnerNumber] = useState<number | null>(null);
  const [winnerPrize, setWinnerPrize] = useState(0);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error'; visible: boolean }>({
    message: '',
    type: 'success',
    visible: false
  });

  const [authStep, setAuthStep] = useState<'phone' | 'otp'>('phone');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const showToast = useCallback((message: string, type: 'success' | 'error') => {
    setToast({ message, type, visible: true });
    setTimeout(() => setToast(prev => ({ ...prev, visible: false })), 3000);
  }, []);

  const loadPool = useCallback(async () => {
    const response = await api.getActivePool();
    if (response.success && response.data) {
      setPool(response.data);
      if (response.data.seat_count >= 70) {
        setIsRushMode(true);
      }
    }
  }, []);

  const loadUser = useCallback(async () => {
    const response = await api.getMe();
    if (response.success && response.data) {
      setUser(response.data);
    }
  }, []);

  useEffect(() => {
    const token = api.getToken();
    if (token) {
      loadUser();
      loadPool();
    }

    const interval = setInterval(loadPool, 3000);
    return () => clearInterval(interval);
  }, [loadPool, loadUser]);

  useEffect(() => {
    if (pool && pool.seat_count >= 70) {
      setIsRushMode(true);
    } else if (pool && pool.seat_count < 70) {
      setIsRushMode(false);
    }
  }, [pool?.seat_count]);

  const handleSendOtp = async () => {
    if (phone.length < 10) {
      showToast('Please enter a valid phone number', 'error');
      return;
    }

    setIsLoading(true);
    const response = await api.register(phone);
    setIsLoading(false);

    if (response.success) {
      setAuthStep('otp');
      showToast(response.data?.message || 'OTP sent successfully', 'success');
    } else {
      showToast(response.error || 'Failed to send OTP', 'error');
    }
  };

  const handleVerifyOtp = async () => {
    if (otp.length !== 6) {
      showToast('Please enter a valid 6-digit OTP', 'error');
      return;
    }

    setIsLoading(true);
    const response = await api.login(phone, otp);
    setIsLoading(false);

    if (response.success && response.data) {
      setUser(response.data.user);
      showToast('Login successful!', 'success');
      loadPool();
    } else {
      showToast(response.error || 'Invalid OTP', 'error');
    }
  };

  const handleSeatBook = async (seatNumber: number): Promise<{ success: boolean; error?: string }> => {
    if (!user) {
      showToast('Please login to book a seat', 'error');
      return { success: false, error: 'Not logged in' };
    }

    if (!pool) {
      return { success: false, error: 'No active pool' };
    }

    if (pool.seat_count >= 100) {
      return { success: false, error: 'Pool is full' };
    }

    const response = await api.bookSeat(pool.id, seatNumber);

    if (response.success) {
      showToast(`Seat ${seatNumber.toString().padStart(3, '0')} booked!`, 'success');
      await loadPool();
      await loadUser();
      return { success: true };
    } else {
      showToast(response.error || 'Failed to book seat', 'error');
      return { success: false, error: response.error };
    }
  };

  const handleLogout = () => {
    api.logout();
    setUser(null);
    setPool(null);
    setPhone('');
    setOtp('');
    setAuthStep('phone');
  };

  const seatsFilled = pool?.seat_count || 0;
  const seatsRemaining = 100 - seatsFilled;
  const fillPercentage = seatsFilled;

  if (!user) {
    return (
      <>
        <AbyssBackground />
        <div className="min-h-screen flex items-center justify-center p-4">
          <div className="card w-full max-w-md">
            <div className="text-center mb-8">
              <h1 className="text-4xl font-bold tracking-wider mb-2">
                <span className="text-[#FF8C00]">SQUID</span>
                <span className="text-white">GAME</span>
                <span className="text-[#FF8C00]">100</span>
              </h1>
              <p className="text-gray-400">Book your seat. Win the pool.</p>
            </div>

            {authStep === 'phone' ? (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm text-gray-400 mb-2">Phone Number</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 9876543210"
                    className="input-field w-full"
                  />
                </div>
                <button
                  onClick={handleSendOtp}
                  disabled={isLoading}
                  className="btn-primary w-full"
                >
                  {isLoading ? 'Sending...' : 'Send OTP'}
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm text-gray-400 mb-2">Enter OTP</label>
                  <input
                    type="text"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="000000"
                    className="input-field w-full text-center text-2xl tracking-widest"
                  />
                </div>
                <button
                  onClick={handleVerifyOtp}
                  disabled={isLoading}
                  className="btn-primary w-full"
                >
                  {isLoading ? 'Verifying...' : 'Login'}
                </button>
                <button
                  onClick={() => setAuthStep('phone')}
                  className="w-full text-gray-400 text-sm hover:text-white"
                >
                  Change phone number
                </button>
              </div>
            )}
          </div>
        </div>
        <Toast message={toast.message} type={toast.type} isVisible={toast.visible} />
      </>
    );
  }

  return (
    <>
      <AbyssBackground />
      <div className="min-h-screen flex flex-col">
        <Header user={user} onLogout={handleLogout} />

        <main className="flex-1 py-6 px-4">
          <div className="max-w-4xl mx-auto">
            {pool ? (
              <>
                <div className={`${isRushMode ? 'screen-danger-edges' : ''}`}>
                  <div className="card mb-6">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div className="flex items-center gap-8">
                        <div>
                          <div className="text-xs text-gray-400 uppercase tracking-wider">Entry Fee</div>
                          <div className="text-2xl font-bold text-[#FFD700]">${Number(pool.entry_fee).toFixed(2)}</div>
                        </div>
                        <div>
                          <div className="text-xs text-gray-400 uppercase tracking-wider">Seats Filled</div>
                          <div className="text-2xl font-bold">
                            <span className={seatsFilled >= 90 ? 'text-[#ff073a]' : 'text-white'}>{seatsFilled}</span>
                            <span className="text-gray-500">/100</span>
                          </div>
                        </div>
                        <div>
                          <div className="text-xs text-gray-400 uppercase tracking-wider">Prize Pool</div>
                          <div className="text-2xl font-bold text-[#4CAF50]">
                            ${((seatsFilled * Number(pool.entry_fee)) * 0.97).toFixed(2)}
                          </div>
                        </div>
                      </div>

                      <Countdown drawAt={pool.draw_at} onUrgent={() => setIsRushMode(true)} />
                    </div>

                    {isRushMode && seatsRemaining > 0 && (
                      <div className="mt-4 text-center animate-pulse">
                        <span className="text-[#ff073a] font-bold text-lg">
                          {seatsRemaining === 1 ? 'ONE SEAT LEFT!' : `${seatsRemaining} SEATS LEFT - HURRY!`}
                        </span>
                      </div>
                    )}
                  </div>

                  <GlassBridge
                    pool={pool}
                    userId={user.id}
                    onSeatBook={handleSeatBook}
                    isRushMode={isRushMode}
                  />

                  {pool.status === 'closed' && (
                    <div className="mt-6 card text-center">
                      <div className="text-xl font-bold mb-2">Pool Closed</div>
                      <div className="text-gray-400">New pool starting soon...</div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="flex items-center justify-center h-64">
                <div className="loading-spinner" />
              </div>
            )}
          </div>
        </main>
      </div>

      <DrawOverlay
        winnerNumber={winnerNumber || 0}
        winnerId={user?.id || null}
        prize={winnerPrize}
        isVisible={showDrawOverlay}
        onClose={() => setShowDrawOverlay(false)}
      />

      <Toast message={toast.message} type={toast.type} isVisible={toast.visible} />
    </>
  );
}
