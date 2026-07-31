import React from 'react';
import { Waves, Search, Moon, Sun, RefreshCw, UserCheck, ShieldAlert, Play, Minus, Square, X } from 'lucide-react';
import { UserRole } from '../types';

interface DesktopHeaderProps {
  searchTerm: string;
  onSearchChange: (val: string) => void;
  userRole: UserRole;
  onRoleChange: (role: UserRole) => void;
  theme: 'dark' | 'light';
  onThemeToggle: () => void;
  onReplaySplash: () => void;
  onRefreshData: () => void;
  isRefreshing?: boolean;
}

export const DesktopHeader: React.FC<DesktopHeaderProps> = ({
  searchTerm,
  onSearchChange,
  userRole,
  onRoleChange,
  theme,
  onThemeToggle,
  onReplaySplash,
  onRefreshData,
  isRefreshing = false,
}) => {
  return (
    <header className="bg-[#0F1B2D] border-b border-[#1E3A5F] px-4 py-2 flex items-center justify-between select-none shadow-md z-30">
      {/* Left: Window controls & Logo Brand */}
      <div className="flex items-center space-x-3">
        {/* Simulated JavaFX Window Frame Control Buttons */}
        <div className="flex items-center space-x-1.5 mr-2">
          <button className="w-3 h-3 rounded-full bg-rose-500/80 hover:bg-rose-500 flex items-center justify-center text-[8px] text-black font-bold group">
            <X className="w-2 h-2 opacity-0 group-hover:opacity-100" />
          </button>
          <button className="w-3 h-3 rounded-full bg-amber-500/80 hover:bg-amber-500 flex items-center justify-center text-[8px] text-black font-bold group">
            <Minus className="w-2 h-2 opacity-0 group-hover:opacity-100" />
          </button>
          <button className="w-3 h-3 rounded-full bg-emerald-500/80 hover:bg-emerald-500 flex items-center justify-center text-[8px] text-black font-bold group">
            <Square className="w-2 h-2 opacity-0 group-hover:opacity-100" />
          </button>
        </div>

        {/* Brand Lockup */}
        <div className="flex items-center space-x-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#0A2647] border border-[#17A2B8]/40 flex items-center justify-center text-[#17A2B8] shadow-sm">
            <Waves className="w-5 h-5 text-[#00D4FF]" />
          </div>
          <div>
            <div className="text-sm font-extrabold tracking-wider text-white leading-none">
              AQUA<span className="text-[#17A2B8]">CAST</span>
            </div>
            <div className="text-[9px] uppercase tracking-wider text-[#9AA0A6] font-mono mt-0.5">
              JavaFX Desktop Edition
            </div>
          </div>
        </div>
      </div>

      {/* Middle: Global Search Input */}
      <div className="flex-1 max-w-md mx-6 relative">
        <Search className="w-4 h-4 absolute left-3 top-2.5 text-[#9AA0A6]" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Global search (Reservoir, district, rainfall year...)"
          className="w-full bg-[#1A2940] text-gray-200 text-xs rounded-lg pl-9 pr-3 py-2 border border-[#1E3A5F] focus:outline-none focus:border-[#17A2B8] focus:ring-1 focus:ring-[#17A2B8] placeholder-[#5F6B7A] transition"
        />
      </div>

      {/* Right: Controls & User Profile */}
      <div className="flex items-center space-x-3">
        {/* Refresh button */}
        <button
          onClick={onRefreshData}
          title="Refresh Data & Calculations"
          className="p-1.5 rounded-lg bg-[#1A2940] hover:bg-[#1C2D45] text-[#9AA0A6] hover:text-gray-200 border border-[#1E3A5F] transition"
        >
          <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-[#17A2B8]' : ''}`} />
        </button>

        {/* Replay Splash Screen */}
        <button
          onClick={onReplaySplash}
          title="Replay Splash Screen"
          className="p-1.5 rounded-lg bg-[#1A2940] hover:bg-[#1C2D45] text-[#9AA0A6] hover:text-gray-200 border border-[#1E3A5F] transition"
        >
          <Play className="w-4 h-4 text-[#17A2B8]" />
        </button>

        {/* Theme Toggle */}
        <button
          onClick={onThemeToggle}
          title="Toggle Theme"
          className="p-1.5 rounded-lg bg-[#1A2940] hover:bg-[#1C2D45] text-[#9AA0A6] hover:text-gray-200 border border-[#1E3A5F] transition"
        >
          {theme === 'dark' ? <Moon className="w-4 h-4 text-cyan-400" /> : <Sun className="w-4 h-4 text-amber-400" />}
        </button>

        {/* Role Toggle Switcher */}
        <div className="flex items-center bg-[#1A2940] rounded-lg p-0.5 border border-[#1E3A5F]">
          <button
            onClick={() => onRoleChange('ADMIN')}
            className={`px-2.5 py-1 text-[11px] font-medium rounded-md flex items-center space-x-1 transition ${
              userRole === 'ADMIN'
                ? 'bg-[#17A2B8] text-white shadow-sm'
                : 'text-[#9AA0A6] hover:text-gray-200'
            }`}
          >
            <ShieldAlert className="w-3 h-3" />
            <span>Admin</span>
          </button>
          <button
            onClick={() => onRoleChange('ANALYST')}
            className={`px-2.5 py-1 text-[11px] font-medium rounded-md flex items-center space-x-1 transition ${
              userRole === 'ANALYST'
                ? 'bg-[#17A2B8] text-white shadow-sm'
                : 'text-[#9AA0A6] hover:text-gray-200'
            }`}
          >
            <UserCheck className="w-3 h-3" />
            <span>Analyst</span>
          </button>
        </div>
      </div>
    </header>
  );
};
