'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import AbyssBackground from '@/components/AbyssBackground';
import { api } from '@/lib/api';

interface Stats {
  total_profit: number;
  current_float: number;
  active_pools: number;
  total_users: number;
  volume_24h: number;
}

interface Pool {
  id: string;
  entry_fee: number;
  seat_count: number;
  status: string;
  winner_id: string | null;
  prize_amount: number | null;
  draw_triggered_by: string;
  started_at: string;
  draw_at: string;
  ended_at: string | null;
  created_at: string;
}

export default function AdminPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [pools, setPools] = useState<Pool[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 10000);
    return () => clearInterval(interval);
  }, []);

  const loadData = async () => {
    try {
      const [statsRes, poolsRes] = await Promise.all([
        api.getAdminStats(),
        fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/api/admin/pools?limit=50`).then(r => r.json())
      ]);

      if (statsRes.success) {
        setStats(statsRes.data);
      }
      if (poolsRes.success) {
        setPools(poolsRes.data);
      }
    } catch (error) {
      console.error('Failed to load admin data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleForceDraw = async (poolId: string) => {
    if (!confirm('Are you sure you want to force a draw on this pool?')) return;

    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/api/admin/pools/${poolId}/draw`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${api.getToken()}`
        }
      }).then(r => r.json());

      if (response.success) {
        alert('Draw executed successfully!');
        loadData();
      } else {
        alert(`Draw failed: ${response.error}`);
      }
    } catch (error) {
      alert('Failed to execute draw');
    }
  };

  if (isLoading) {
    return (
      <>
        <AbyssBackground />
        <div className="min-h-screen flex items-center justify-center">
          <div className="loading-spinner" />
        </div>
      </>
    );
  }

  return (
    <>
      <AbyssBackground />
      <div className="min-h-screen py-8 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between mb-8">
            <div>
              <Link href="/" className="text-[#FF8C00] hover:underline mb-2 block">
                ← Back to Game
              </Link>
              <h1 className="text-3xl font-bold">
                <span className="text-[#FF8C00]">SQUID</span>
                <span className="text-white">GAME</span>
                <span className="text-[#FF8C00]">100</span>
                <span className="text-gray-400 ml-2">Admin Panel</span>
              </h1>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <div className="card text-center">
              <div className="text-xs text-gray-400 uppercase tracking-wider mb-2">Total Profit (Rake)</div>
              <div className="text-3xl font-bold text-[#FFD700]">
                ${stats?.total_profit?.toFixed(2) || '0.00'}
              </div>
            </div>

            <div className="card text-center">
              <div className="text-xs text-gray-400 uppercase tracking-wider mb-2">Current Float</div>
              <div className="text-3xl font-bold text-[#FF8C00]">
                ${stats?.current_float?.toFixed(2) || '0.00'}
              </div>
            </div>

            <div className="card text-center">
              <div className="text-xs text-gray-400 uppercase tracking-wider mb-2">Active Pools</div>
              <div className="text-3xl font-bold text-white">
                {stats?.active_pools || 0}
              </div>
            </div>

            <div className="card text-center">
              <div className="text-xs text-gray-400 uppercase tracking-wider mb-2">Total Users</div>
              <div className="text-3xl font-bold text-[#4CAF50]">
                {stats?.total_users || 0}
              </div>
            </div>
          </div>

          <div className="card">
            <h2 className="text-xl font-bold mb-4">Pool Management</h2>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-white/10 text-left">
                    <th className="py-3 px-2 text-xs text-gray-400 uppercase">Entry Fee</th>
                    <th className="py-3 px-2 text-xs text-gray-400 uppercase">Seats</th>
                    <th className="py-3 px-2 text-xs text-gray-400 uppercase">Status</th>
                    <th className="py-3 px-2 text-xs text-gray-400 uppercase">Trigger</th>
                    <th className="py-3 px-2 text-xs text-gray-400 uppercase">Prize</th>
                    <th className="py-3 px-2 text-xs text-gray-400 uppercase">Draw At</th>
                    <th className="py-3 px-2 text-xs text-gray-400 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {pools.map((pool) => (
                    <tr key={pool.id} className="border-b border-white/5">
                      <td className="py-3 px-2 font-bold text-[#FFD700]">
                        ${Number(pool.entry_fee).toFixed(2)}
                      </td>
                      <td className="py-3 px-2">
                        <span className={pool.seat_count >= 90 ? 'text-[#ff073a]' : 'text-white'}>
                          {pool.seat_count}
                        </span>
                        /100
                      </td>
                      <td className="py-3 px-2">
                        <span className={`px-2 py-1 rounded text-xs ${
                          pool.status === 'active' ? 'bg-green-500/20 text-green-400' :
                          pool.status === 'closed' ? 'bg-gray-500/20 text-gray-400' :
                          'bg-yellow-500/20 text-yellow-400'
                        }`}>
                          {pool.status}
                        </span>
                      </td>
                      <td className="py-3 px-2 text-xs text-gray-400">
                        {pool.draw_triggered_by}
                      </td>
                      <td className="py-3 px-2 text-[#4CAF50]">
                        {pool.prize_amount ? `$${Number(pool.prize_amount).toFixed(2)}` : '-'}
                      </td>
                      <td className="py-3 px-2 text-xs text-gray-400">
                        {new Date(pool.draw_at).toLocaleString()}
                      </td>
                      <td className="py-3 px-2">
                        {pool.status === 'active' && pool.seat_count > 0 && (
                          <button
                            onClick={() => handleForceDraw(pool.id)}
                            className="px-3 py-1 bg-red-500/20 border border-red-500/50 rounded text-red-400 text-xs hover:bg-red-500/30"
                          >
                            Force Draw
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {pools.length === 0 && (
              <div className="text-center py-8 text-gray-400">
                No pools found
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
