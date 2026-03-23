'use client';

import Link from 'next/link';

interface HeaderProps {
  user: { phone: string; wallet_balance: number } | null;
  onLogout?: () => void;
}

export default function Header({ user, onLogout }: HeaderProps) {
  return (
    <header className="w-full py-4 px-6 flex items-center justify-between bg-black/30 backdrop-blur-sm border-b border-white/10">
      <div className="flex items-center gap-4">
        <h1 className="text-2xl font-bold tracking-wider">
          <span className="text-[#FF8C00]">SQUID</span>
          <span className="text-white">GAME</span>
          <span className="text-[#FF8C00]">100</span>
        </h1>
      </div>

      {user && (
        <div className="flex items-center gap-6">
          <div className="text-center">
            <div className="text-xs text-gray-400 uppercase tracking-wider">Balance</div>
            <div className="text-xl font-bold text-[#FFD700]">
              ${Number(user.wallet_balance).toFixed(2)}
            </div>
          </div>

          <Link
            href="/admin"
            className="px-4 py-2 bg-[#1a1a2e] border border-white/20 rounded-lg text-sm hover:bg-[#2d2d44] transition-colors"
          >
            Admin
          </Link>

          <button
            onClick={onLogout}
            className="px-4 py-2 bg-red-500/20 border border-red-500/50 rounded-lg text-sm text-red-400 hover:bg-red-500/30 transition-colors"
          >
            Logout
          </button>
        </div>
      )}
    </header>
  );
}
