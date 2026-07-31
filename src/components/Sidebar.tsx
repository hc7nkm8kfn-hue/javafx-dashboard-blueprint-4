import React from 'react';
import {
  LayoutDashboard,
  Database,
  CloudRain,
  FileSpreadsheet,
  TrendingUp,
  LineChart,
  Waves,
  Sliders,
  History,
  FileText,
  Users,
  ShieldCheck,
  Zap,
  Code,
} from 'lucide-react';
import { UserRole } from '../types';

export type NavTab =
  | 'dashboard'
  | 'reservoirs'
  | 'rainfall'
  | 'csv-import'
  | 'prediction'
  | 'charts'
  | 'tank-anim'
  | 'simulator'
  | 'history'
  | 'reports'
  | 'users'
  | 'java-code';

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  userRole: UserRole;
  reservoirCount: number;
  criticalCount: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  userRole,
  reservoirCount,
  criticalCount,
}) => {
  const navItems = [
    { id: 'dashboard' as NavTab, label: 'Dashboard', icon: LayoutDashboard },
    { id: 'reservoirs' as NavTab, label: 'Reservoir Mgmt', icon: Database, badge: reservoirCount },
    { id: 'rainfall' as NavTab, label: 'Rainfall Data', icon: CloudRain },
    { id: 'csv-import' as NavTab, label: 'CSV Bulk Import', icon: FileSpreadsheet },
    { id: 'prediction' as NavTab, label: 'Forecast Engine', icon: TrendingUp },
    { id: 'charts' as NavTab, label: 'Interactive Charts', icon: LineChart },
    { id: 'tank-anim' as NavTab, label: 'Water Tank Stage', icon: Waves },
    { id: 'simulator' as NavTab, label: 'What-If Simulator', icon: Sliders },
    { id: 'history' as NavTab, label: 'Prediction History', icon: History },
    { id: 'reports' as NavTab, label: 'PDF / Excel Export', icon: FileText },
    { id: 'java-code' as NavTab, label: 'JavaFX Code Inspector', icon: Code },
  ];

  if (userRole === 'ADMIN') {
    navItems.push({ id: 'users' as NavTab, label: 'User & Security', icon: Users });
  }

  return (
    <aside className="w-56 bg-[#0F1B2D] border-r border-[#1E3A5F] flex flex-col justify-between py-3 px-2 select-none z-20 shrink-0">
      {/* Navigation Group */}
      <div className="space-y-1">
        <div className="px-3 py-1.5 text-[10px] uppercase font-bold tracking-wider text-[#5F6B7A]">
          Main Navigation
        </div>

        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;

          return (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id)}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-all group ${
                isActive
                  ? 'bg-[#17A2B8]/15 text-[#17A2B8] border-l-4 border-[#17A2B8] shadow-sm font-semibold'
                  : 'text-[#9AA0A6] hover:bg-[#162335] hover:text-gray-200'
              }`}
            >
              <div className="flex items-center space-x-2.5">
                <Icon
                  className={`w-4 h-4 transition ${
                    isActive ? 'text-[#17A2B8]' : 'text-[#9AA0A6] group-hover:text-gray-300'
                  }`}
                />
                <span>{item.label}</span>
              </div>

              {item.badge !== undefined && (
                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#1A2940] text-[#17A2B8] border border-[#1E3A5F]">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Footer System Status Card */}
      <div className="p-2.5 mt-4 bg-[#162335] rounded-xl border border-[#1E3A5F]">
        <div className="flex items-center justify-between mb-1.5">
          <div className="flex items-center space-x-1.5 text-[11px] font-semibold text-gray-200">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>Active Session</span>
          </div>
          <span className="text-[10px] font-mono text-emerald-400 font-bold uppercase">Online</span>
        </div>

        {criticalCount > 0 && (
          <div className="flex items-center space-x-1.5 text-[11px] text-rose-400 bg-rose-500/10 p-1.5 rounded-md border border-rose-500/20 font-medium">
            <Zap className="w-3 h-3 text-rose-400 shrink-0" />
            <span>{criticalCount} Critical Alert(s)</span>
          </div>
        )}

        <div className="mt-2 text-[10px] text-[#5F6B7A] font-mono flex justify-between">
          <span>Role: {userRole}</span>
          <span>DB: MySQL</span>
        </div>
      </div>
    </aside>
  );
};
