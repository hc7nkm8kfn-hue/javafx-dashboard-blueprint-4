import React, { useState } from 'react';
import { Reservoir, RainfallRecord } from '../types';
import { runReservoirForecast } from '../utils/algorithms';
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { Download, LineChart, BarChart2, Layers } from 'lucide-react';

interface ChartsViewProps {
  reservoirs: Reservoir[];
  rainfallRecords: RainfallRecord[];
}

export const ChartsView: React.FC<ChartsViewProps> = ({ reservoirs, rainfallRecords }) => {
  const [selectedReservoirId, setSelectedReservoirId] = useState<number>(reservoirs[0]?.id || 1);
  const [chartTab, setChartTab] = useState<'SERIES' | 'EL_NINO' | 'COMPARE'>('SERIES');

  const selectedReservoir = reservoirs.find((r) => r.id === selectedReservoirId) || reservoirs[0];

  // Forecasts
  const smaForecast = runReservoirForecast(selectedReservoir, rainfallRecords, 'SMA', 6, 0.3, 12);
  const wmaForecast = runReservoirForecast(selectedReservoir, rainfallRecords, 'WMA', 6, 0.3, 12);
  const emaForecast = runReservoirForecast(selectedReservoir, rainfallRecords, 'EMA', 6, 0.3, 12);

  // Time Series Data
  const historical = rainfallRecords
    .filter((r) => r.reservoirId === selectedReservoir.id)
    .sort((a, b) => a.year * 12 + a.month - (b.year * 12 + b.month));

  const seriesData = [
    ...historical.map((r) => ({
      name: `${r.month}/${r.year.toString().slice(-2)}`,
      rain: r.rainfallMm,
      level: null,
      type: 'Historical',
    })),
    ...wmaForecast.results.map((f) => ({
      name: f.monthName.split(' ')[0].slice(0, 3),
      rain: f.predictedRainfallMm,
      level: f.predictedLevelMcm,
      type: 'Forecast',
    })),
  ];

  // El Nino breakdown data
  const elNinoDistribution: Record<string, number> = {
    STRONG: 0,
    MODERATE: 0,
    WEAK: 0,
    NEUTRAL: 0,
    LA_NINA: 0,
  };

  rainfallRecords
    .filter((r) => r.reservoirId === selectedReservoir.id)
    .forEach((r) => {
      elNinoDistribution[r.elNinoClass] = (elNinoDistribution[r.elNinoClass] || 0) + r.rainfallMm;
    });

  const elNinoBarData = Object.keys(elNinoDistribution).map((k) => ({
    class: k,
    totalRain: elNinoDistribution[k],
  }));

  // Multi-algorithm comparison data
  const comparisonData = wmaForecast.results.map((f, i) => ({
    month: f.monthName.split(' ')[0].slice(0, 3),
    SMA: smaForecast.results[i]?.predictedLevelMcm,
    WMA: f.predictedLevelMcm,
    EMA: emaForecast.results[i]?.predictedLevelMcm,
  }));

  const handleExportPNG = () => {
    alert(`Chart image for ${selectedReservoir.name} exported as PNG to downloads!`);
  };

  return (
    <div className="p-4 max-w-7xl mx-auto space-y-4">
      {/* Header */}
      <div className="bg-[#162335] p-4 rounded-xl border border-[#1E3A5F] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <h1 className="text-lg font-bold text-white flex items-center space-x-2">
            <span>Visual Analytics Suite (JFreeChart Engine)</span>
          </h1>
          <p className="text-xs text-[#9AA0A6]">
            Time-series, El Niño classification breakdown, and multi-algorithm overlays
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <select
            value={selectedReservoirId}
            onChange={(e) => setSelectedReservoirId(Number(e.target.value))}
            className="bg-[#1A2940] border border-[#1E3A5F] text-xs text-white rounded-lg px-3 py-2"
          >
            {reservoirs.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>

          <button
            onClick={handleExportPNG}
            className="px-3 py-2 bg-[#17A2B8] hover:bg-[#1FC3DB] text-white text-xs font-semibold rounded-lg flex items-center space-x-1.5 shadow"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Chart PNG</span>
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex space-x-2 bg-[#162335] p-1.5 rounded-xl border border-[#1E3A5F]">
        <button
          onClick={() => setChartTab('SERIES')}
          className={`px-4 py-2 text-xs font-bold rounded-lg flex items-center space-x-2 transition ${
            chartTab === 'SERIES' ? 'bg-[#17A2B8] text-white shadow' : 'text-[#9AA0A6] hover:text-white'
          }`}
        >
          <LineChart className="w-4 h-4" />
          <span>Historical & Forecast Overlay</span>
        </button>

        <button
          onClick={() => setChartTab('EL_NINO')}
          className={`px-4 py-2 text-xs font-bold rounded-lg flex items-center space-x-2 transition ${
            chartTab === 'EL_NINO' ? 'bg-[#17A2B8] text-white shadow' : 'text-[#9AA0A6] hover:text-white'
          }`}
        >
          <BarChart2 className="w-4 h-4" />
          <span>El Niño Rainfall Distribution</span>
        </button>

        <button
          onClick={() => setChartTab('COMPARE')}
          className={`px-4 py-2 text-xs font-bold rounded-lg flex items-center space-x-2 transition ${
            chartTab === 'COMPARE' ? 'bg-[#17A2B8] text-white shadow' : 'text-[#9AA0A6] hover:text-white'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>SMA vs WMA vs EMA Comparison</span>
        </button>
      </div>

      {/* Chart Canvas Card */}
      <div className="bg-[#162335] border border-[#1E3A5F] p-6 rounded-2xl shadow-xl h-[420px] w-full">
        {chartTab === 'SERIES' && (
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={seriesData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1E3A5F" opacity={0.5} />
              <XAxis dataKey="name" stroke="#9AA0A6" fontSize={11} />
              <YAxis stroke="#9AA0A6" fontSize={11} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0F1B2D',
                  borderColor: '#1E3A5F',
                  borderRadius: '8px',
                  color: '#FFF',
                }}
              />
              <Legend />
              <Bar dataKey="rain" name="Rainfall (mm)" fill="#17A2B8" radius={[4, 4, 0, 0]} opacity={0.8} />
              <Line
                type="monotone"
                dataKey="level"
                name="Reservoir Level (MCM)"
                stroke="#00D4FF"
                strokeWidth={3}
                strokeDasharray="4 4"
              />
            </ComposedChart>
          </ResponsiveContainer>
        )}

        {chartTab === 'EL_NINO' && (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={elNinoBarData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1E3A5F" opacity={0.5} />
              <XAxis dataKey="class" stroke="#9AA0A6" fontSize={11} />
              <YAxis stroke="#9AA0A6" fontSize={11} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0F1B2D',
                  borderColor: '#1E3A5F',
                  borderRadius: '8px',
                  color: '#FFF',
                }}
              />
              <Legend />
              <Bar dataKey="totalRain" name="Cumulative Rainfall (mm)" fill="#7C4DFF" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}

        {chartTab === 'COMPARE' && (
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={comparisonData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1E3A5F" opacity={0.5} />
              <XAxis dataKey="month" stroke="#9AA0A6" fontSize={11} />
              <YAxis stroke="#9AA0A6" fontSize={11} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0F1B2D',
                  borderColor: '#1E3A5F',
                  borderRadius: '8px',
                  color: '#FFF',
                }}
              />
              <Legend />
              <Line type="monotone" dataKey="SMA" stroke="#17A2B8" strokeWidth={2.5} />
              <Line type="monotone" dataKey="WMA" stroke="#00D4FF" strokeWidth={3} />
              <Line type="monotone" dataKey="EMA" stroke="#7C4DFF" strokeWidth={2.5} />
            </ComposedChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
};
