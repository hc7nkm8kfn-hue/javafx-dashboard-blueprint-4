import React, { useState } from 'react';
import { Reservoir, RainfallRecord, AuditLogEntry } from '../types';
import { WaterTankCanvas } from '../components/WaterTankCanvas';
import { runReservoirForecast } from '../utils/algorithms';
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from 'recharts';
import { Database, AlertTriangle, Droplets, Calendar, ArrowUpRight, Activity } from 'lucide-react';

interface DashboardViewProps {
  reservoirs: Reservoir[];
  rainfallRecords: RainfallRecord[];
  auditLogs: AuditLogEntry[];
  onNavigateTab: (tab: any) => void;
  onSelectReservoir: (id: number) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  reservoirs,
  rainfallRecords,
  auditLogs,
  onNavigateTab,
  onSelectReservoir,
}) => {
  const [selectedReservoirId, setSelectedReservoirId] = useState<number>(1);

  const selectedReservoir = reservoirs.find((r) => r.id === selectedReservoirId) || reservoirs[0];

  // Aggregations
  const totalReservoirs = reservoirs.length;
  const criticalCount = reservoirs.filter((r) => {
    const pct = (r.currentLevelMcm / r.maxCapacityMcm) * 100;
    return pct < 25;
  }).length;

  const avgPct = Math.round(
    reservoirs.reduce((acc, r) => acc + (r.currentLevelMcm / r.maxCapacityMcm) * 100, 0) /
      (totalReservoirs || 1)
  );

  // Compute forecast for selected reservoir
  const forecast = runReservoirForecast(selectedReservoir, rainfallRecords, 'WMA', 6, 0.3, 12);

  // Prepare chart dataset (Historical + Forecast)
  const historicalForSelected = rainfallRecords
    .filter((r) => r.reservoirId === selectedReservoir.id)
    .sort((a, b) => a.year * 12 + a.month - (b.year * 12 + b.month))
    .slice(-12);

  const chartData = [
    ...historicalForSelected.map((r) => ({
      name: `M${r.month}/${r.year.toString().slice(-2)}`,
      actualRain: r.rainfallMm,
      predictedLevel: null,
      type: 'Historical',
    })),
    ...forecast.results.map((f) => ({
      name: f.monthName.split(' ')[0].slice(0, 3),
      actualRain: null,
      predictedLevel: f.predictedLevelMcm,
      type: 'Forecast',
    })),
  ];

  // Pie chart status distribution
  const statusCounts = {
    NORMAL: 0,
    WARNING: 0,
    CRITICAL: 0,
    OVERFLOW: 0,
  };

  reservoirs.forEach((r) => {
    const pct = (r.currentLevelMcm / r.maxCapacityMcm) * 100;
    if (pct > 100) statusCounts.OVERFLOW++;
    else if (pct >= 50) statusCounts.NORMAL++;
    else if (pct >= 25) statusCounts.WARNING++;
    else statusCounts.CRITICAL++;
  });

  const pieData = [
    { name: 'Normal', value: statusCounts.NORMAL, color: '#28A745' },
    { name: 'Warning', value: statusCounts.WARNING, color: '#FFC107' },
    { name: 'Critical', value: statusCounts.CRITICAL, color: '#DC3545' },
    { name: 'Overflow', value: statusCounts.OVERFLOW, color: '#007BFF' },
  ].filter((d) => d.value > 0);

  // Bar chart top reservoirs
  const topReservoirsData = reservoirs.map((r) => ({
    name: r.name.split(' ')[0],
    pct: Math.round((r.currentLevelMcm / r.maxCapacityMcm) * 100),
    mcm: r.currentLevelMcm,
  }));

  const selectedPct = (selectedReservoir.currentLevelMcm / selectedReservoir.maxCapacityMcm) * 100;

  return (
    <div className="p-4 space-y-4 max-w-7xl mx-auto">
      {/* Top Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Card 1 */}
        <div className="bg-[#162335] border border-[#1E3A5F] p-4 rounded-xl shadow-md flex items-center justify-between hover:border-[#17A2B8]/50 transition">
          <div>
            <p className="text-[11px] font-semibold tracking-wider text-[#9AA0A6] uppercase">
              Total Reservoirs
            </p>
            <p className="text-3xl font-extrabold text-white mt-1 font-mono">{totalReservoirs}</p>
            <p className="text-[11px] text-emerald-400 mt-1 flex items-center">
              <ArrowUpRight className="w-3 h-3 mr-0.5" /> 100% Active Monitoring
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-[#0A2647] border border-[#1E3A5F] flex items-center justify-center text-[#17A2B8]">
            <Database className="w-6 h-6" />
          </div>
        </div>

        {/* Card 2 */}
        <div className="bg-[#162335] border border-[#1E3A5F] p-4 rounded-xl shadow-md flex items-center justify-between hover:border-rose-500/50 transition">
          <div>
            <p className="text-[11px] font-semibold tracking-wider text-[#9AA0A6] uppercase">
              Critical Status
            </p>
            <p className="text-3xl font-extrabold text-rose-400 mt-1 font-mono">{criticalCount}</p>
            <p className="text-[11px] text-rose-400 mt-1 flex items-center">
              <AlertTriangle className="w-3 h-3 mr-0.5" /> Below 25% Live Capacity
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400">
            <AlertTriangle className="w-6 h-6" />
          </div>
        </div>

        {/* Card 3 */}
        <div className="bg-[#162335] border border-[#1E3A5F] p-4 rounded-xl shadow-md flex items-center justify-between hover:border-[#17A2B8]/50 transition">
          <div>
            <p className="text-[11px] font-semibold tracking-wider text-[#9AA0A6] uppercase">
              Average Fill Level
            </p>
            <p className="text-3xl font-extrabold text-[#17A2B8] mt-1 font-mono">{avgPct}%</p>
            <p className="text-[11px] text-[#9AA0A6] mt-1">Weighted System Average</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-[#0A2647] border border-[#1E3A5F] flex items-center justify-center text-[#00D4FF]">
            <Droplets className="w-6 h-6" />
          </div>
        </div>

        {/* Card 4 */}
        <div className="bg-[#162335] border border-[#1E3A5F] p-4 rounded-xl shadow-md flex items-center justify-between hover:border-[#17A2B8]/50 transition">
          <div>
            <p className="text-[11px] font-semibold tracking-wider text-[#9AA0A6] uppercase">
              Next Depletion Forecast
            </p>
            <p className="text-lg font-bold text-amber-400 mt-1 font-mono truncate max-w-[150px]">
              {forecast.depletionMonth || 'No Depletion'}
            </p>
            <p className="text-[11px] text-[#9AA0A6] mt-1 truncate">
              {selectedReservoir.name} (WMA)
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-[#0A2647] border border-[#1E3A5F] flex items-center justify-center text-amber-400">
            <Calendar className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Middle Grid: Main Forecast Chart + Interactive Water Tank Widget */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Main Chart Column (2 Cols) */}
        <div className="lg:col-span-2 bg-[#162335] border border-[#1E3A5F] p-4 rounded-xl shadow-md flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-3 gap-2">
            <div>
              <h2 className="text-sm font-bold text-white flex items-center space-x-2">
                <span>Reservoir Level & Forecast Time-Series</span>
              </h2>
              <p className="text-xs text-[#9AA0A6]">
                Historical Rainfall vs. 12-Month Projected Levels (WMA Algorithm)
              </p>
            </div>

            {/* Reservoir Selector Dropdown */}
            <select
              value={selectedReservoirId}
              onChange={(e) => {
                const id = Number(e.target.value);
                setSelectedReservoirId(id);
                onSelectReservoir(id);
              }}
              className="bg-[#1A2940] border border-[#1E3A5F] text-xs text-gray-200 rounded-lg px-3 py-1.5 focus:outline-none focus:border-[#17A2B8]"
            >
              {reservoirs.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} ({r.district})
                </option>
              ))}
            </select>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E3A5F" opacity={0.5} />
                <XAxis dataKey="name" stroke="#9AA0A6" fontSize={11} tickLine={false} />
                <YAxis stroke="#9AA0A6" fontSize={11} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F1B2D',
                    borderColor: '#1E3A5F',
                    borderRadius: '8px',
                    color: '#E8EAED',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="actualRain" name="Hist Rainfall (mm)" fill="#17A2B8" opacity={0.7} />
                <Line
                  type="monotone"
                  dataKey="predictedLevel"
                  name="Forecast Level (MCM)"
                  stroke="#00D4FF"
                  strokeWidth={2.5}
                  strokeDasharray="4 4"
                  dot={{ r: 3, fill: '#00D4FF' }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          <div className="flex justify-between items-center text-[11px] text-[#9AA0A6] pt-2 border-t border-[#1E3A5F]/60 font-mono">
            <span>Algorithm MAE Score: {forecast.mae} mm</span>
            <button
              onClick={() => onNavigateTab('prediction')}
              className="text-[#17A2B8] hover:underline flex items-center space-x-1 font-sans font-medium"
            >
              <span>Open Forecast Engine</span>
              <span>→</span>
            </button>
          </div>
        </div>

        {/* Water Tank Column (1 Col) */}
        <div className="bg-[#162335] border border-[#1E3A5F] p-4 rounded-xl shadow-md flex flex-col items-center justify-between">
          <div className="w-full flex justify-between items-center mb-2">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider">
              Live Storage State
            </h3>
            <span className="text-[10px] bg-[#1A2940] px-2 py-0.5 rounded text-[#17A2B8] font-mono border border-[#1E3A5F]">
              2D JavaFX Animation
            </span>
          </div>

          <WaterTankCanvas
            percentageFull={selectedPct}
            currentLevelMcm={selectedReservoir.currentLevelMcm}
            maxCapacityMcm={selectedReservoir.maxCapacityMcm}
            deadStorageMcm={selectedReservoir.deadStorageMcm}
            reservoirName={selectedReservoir.name}
            width={220}
            height={240}
          />

          <button
            onClick={() => onNavigateTab('tank-anim')}
            className="mt-3 w-full py-1.5 rounded-lg bg-[#1A2940] hover:bg-[#1C2D45] text-xs text-[#17A2B8] font-medium border border-[#1E3A5F] transition"
          >
            Launch Full Tank Visualizer →
          </button>
        </div>
      </div>

      {/* Bottom Grid: Pie Distribution + Bar Chart + Audit Activity Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Pie Status Chart */}
        <div className="bg-[#162335] border border-[#1E3A5F] p-4 rounded-xl shadow-md flex flex-col justify-between">
          <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-2">
            Reservoir Status Distribution
          </h3>
          <div className="h-44 w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={35}
                  outerRadius={65}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F1B2D',
                    borderColor: '#1E3A5F',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 gap-1 text-[11px] font-mono pt-2 border-t border-[#1E3A5F]/60">
            {pieData.map((d) => (
              <div key={d.name} className="flex items-center space-x-1.5">
                <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: d.color }} />
                <span className="text-gray-300">
                  {d.name}: {d.value}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Top 10 Reservoir Bar Chart */}
        <div className="bg-[#162335] border border-[#1E3A5F] p-4 rounded-xl shadow-md flex flex-col justify-between">
          <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-2">
            Reservoirs Capacity %
          </h3>
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topReservoirsData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E3A5F" opacity={0.5} />
                <XAxis dataKey="name" stroke="#9AA0A6" fontSize={10} tickLine={false} />
                <YAxis stroke="#9AA0A6" fontSize={10} tickLine={false} domain={[0, 100]} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F1B2D',
                    borderColor: '#1E3A5F',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="pct" name="Capacity (%)" fill="#17A2B8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="text-[11px] text-[#9AA0A6] font-mono pt-2 border-t border-[#1E3A5F]/60 text-right">
            Threshold Critical Level = 25%
          </div>
        </div>

        {/* Activity Audit Feed */}
        <div className="bg-[#162335] border border-[#1E3A5F] p-4 rounded-xl shadow-md flex flex-col justify-between">
          <div className="flex justify-between items-center mb-2">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center space-x-1.5">
              <Activity className="w-3.5 h-3.5 text-[#17A2B8]" />
              <span>Recent Activity Feed</span>
            </h3>
            <span className="text-[10px] text-[#9AA0A6] font-mono">Last 4 Actions</span>
          </div>

          <div className="space-y-2 my-1 overflow-y-auto max-h-48 pr-1">
            {auditLogs.slice(-4).reverse().map((log) => (
              <div
                key={log.id}
                className="p-2 rounded-lg bg-[#1A2940] border border-[#1E3A5F] text-[11px] space-y-0.5"
              >
                <div className="flex justify-between items-center">
                  <span className="font-semibold text-gray-200">{log.userName}</span>
                  <span className="text-[10px] font-mono text-[#5F6B7A]">
                    {log.timestamp.split(' ')[1]}
                  </span>
                </div>
                <p className="text-[#9AA0A6] leading-tight line-clamp-2">{log.description}</p>
              </div>
            ))}
          </div>

          <button
            onClick={() => onNavigateTab('users')}
            className="w-full py-1 rounded bg-[#1A2940] hover:bg-[#1C2D45] text-[11px] text-[#9AA0A6] hover:text-white transition text-center"
          >
            View Full Audit Logs →
          </button>
        </div>
      </div>
    </div>
  );
};
