import React, { useState } from 'react';
import { Reservoir, RainfallRecord, AlgorithmType, PredictionRun } from '../types';
import { runReservoirForecast, evaluateAllAlgorithms } from '../utils/algorithms';
import { TrendingUp, Sliders, Calendar, AlertTriangle, CheckCircle2, Save, Sparkles } from 'lucide-react';

interface PredictionViewProps {
  reservoirs: Reservoir[];
  rainfallRecords: RainfallRecord[];
  onSavePredictionRun: (run: Omit<PredictionRun, 'id'>) => void;
}

export const PredictionView: React.FC<PredictionViewProps> = ({
  reservoirs,
  rainfallRecords,
  onSavePredictionRun,
}) => {
  const [selectedReservoirId, setSelectedReservoirId] = useState<number>(reservoirs[0]?.id || 1);
  const [algorithm, setAlgorithm] = useState<AlgorithmType>('WMA');
  const [windowSize, setWindowSize] = useState<number>(6);
  const [alpha, setAlpha] = useState<number>(0.3);
  const [forecastMonths, setForecastMonths] = useState<number>(12);
  const [isSaved, setIsSaved] = useState(false);

  const selectedReservoir = reservoirs.find((r) => r.id === selectedReservoirId) || reservoirs[0];

  // Run forecast
  const forecast = runReservoirForecast(
    selectedReservoir,
    rainfallRecords,
    algorithm,
    windowSize,
    alpha,
    forecastMonths
  );

  // Evaluate MAE across all algorithms
  const modelEval = evaluateAllAlgorithms(selectedReservoir, rainfallRecords);

  const handleSaveRun = () => {
    onSavePredictionRun({
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
      userId: 1,
      userName: 'admin',
      reservoirId: selectedReservoir.id,
      reservoirName: selectedReservoir.name,
      algorithm,
      windowSize,
      smoothingFactor: alpha,
      forecastMonths,
      maeScore: forecast.mae,
      depletionMonth: forecast.depletionMonth,
      results: forecast.results,
    });
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 3000);
  };

  return (
    <div className="p-4 max-w-7xl mx-auto space-y-4">
      {/* Header */}
      <div className="bg-[#162335] p-4 rounded-xl border border-[#1E3A5F] flex justify-between items-center">
        <div>
          <h1 className="text-lg font-bold text-white flex items-center space-x-2">
            <span>Moving Average Prediction Engine</span>
          </h1>
          <p className="text-xs text-[#9AA0A6]">
            Configure algorithm parameters and generate multi-month reservoir depletion forecasts
          </p>
        </div>

        <button
          onClick={handleSaveRun}
          disabled={isSaved}
          className="px-4 py-2 bg-[#17A2B8] hover:bg-[#1FC3DB] text-white text-xs font-bold rounded-lg shadow flex items-center space-x-1.5 transition"
        >
          {isSaved ? <CheckCircle2 className="w-4 h-4 text-emerald-300" /> : <Save className="w-4 h-4" />}
          <span>{isSaved ? 'Run Saved to History!' : 'Save Forecast Run'}</span>
        </button>
      </div>

      {/* Controls & Model Evaluation Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Parameter Controls Panel */}
        <div className="bg-[#162335] border border-[#1E3A5F] p-4 rounded-xl shadow space-y-3">
          <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center space-x-1.5 border-b border-[#1E3A5F] pb-2">
            <Sliders className="w-4 h-4 text-[#17A2B8]" />
            <span>Algorithm Parameters</span>
          </h3>

          {/* Reservoir Picker */}
          <div>
            <label className="block text-xs text-[#9AA0A6] mb-1">Target Reservoir</label>
            <select
              value={selectedReservoirId}
              onChange={(e) => setSelectedReservoirId(Number(e.target.value))}
              className="w-full bg-[#1A2940] border border-[#1E3A5F] rounded-lg p-2 text-xs text-white focus:border-[#17A2B8]"
            >
              {reservoirs.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} ({r.district})
                </option>
              ))}
            </select>
          </div>

          {/* Algorithm Type Selector */}
          <div>
            <label className="block text-xs text-[#9AA0A6] mb-1">Moving Average Model</label>
            <div className="grid grid-cols-3 gap-1 bg-[#1A2940] p-1 rounded-lg border border-[#1E3A5F]">
              {(['SMA', 'WMA', 'EMA'] as AlgorithmType[]).map((algo) => (
                <button
                  key={algo}
                  onClick={() => setAlgorithm(algo)}
                  className={`py-1.5 text-xs font-bold rounded transition ${
                    algorithm === algo
                      ? 'bg-[#17A2B8] text-white shadow'
                      : 'text-[#9AA0A6] hover:text-white'
                  }`}
                >
                  {algo}
                </button>
              ))}
            </div>
          </div>

          {/* Window Size Slider (for SMA/WMA) */}
          {(algorithm === 'SMA' || algorithm === 'WMA') && (
            <div>
              <div className="flex justify-between text-xs text-[#9AA0A6] mb-1">
                <span>Window Size (n months):</span>
                <span className="font-mono text-cyan-400 font-bold">{windowSize} months</span>
              </div>
              <input
                type="range"
                min={3}
                max={12}
                step={1}
                value={windowSize}
                onChange={(e) => setWindowSize(Number(e.target.value))}
                className="w-full accent-[#17A2B8]"
              />
            </div>
          )}

          {/* Alpha Slider (for EMA) */}
          {algorithm === 'EMA' && (
            <div>
              <div className="flex justify-between text-xs text-[#9AA0A6] mb-1">
                <span>Smoothing Factor (α):</span>
                <span className="font-mono text-cyan-400 font-bold">{alpha}</span>
              </div>
              <input
                type="range"
                min={0.1}
                max={0.9}
                step={0.05}
                value={alpha}
                onChange={(e) => setAlpha(Number(e.target.value))}
                className="w-full accent-[#17A2B8]"
              />
            </div>
          )}

          {/* Forecast Horizon */}
          <div>
            <div className="flex justify-between text-xs text-[#9AA0A6] mb-1">
              <span>Forecast Horizon:</span>
              <span className="font-mono text-cyan-400 font-bold">{forecastMonths} months</span>
            </div>
            <input
              type="range"
              min={1}
              max={24}
              step={1}
              value={forecastMonths}
              onChange={(e) => setForecastMonths(Number(e.target.value))}
              className="w-full accent-[#17A2B8]"
            />
          </div>
        </div>

        {/* Model Evaluation & Accuracy Comparison */}
        <div className="lg:col-span-2 bg-[#162335] border border-[#1E3A5F] p-4 rounded-xl shadow space-y-3 flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center border-b border-[#1E3A5F] pb-2 mb-3">
              <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center space-x-1.5">
                <Sparkles className="w-4 h-4 text-[#17A2B8]" />
                <span>Model Accuracy Evaluation (MAE Back-Testing Score)</span>
              </h3>
              <span className="text-[10px] bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded font-mono font-bold">
                Recommended: {modelEval.bestAlgorithm}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {/* SMA MAE */}
              <div
                className={`p-3 rounded-xl border ${
                  algorithm === 'SMA'
                    ? 'bg-[#17A2B8]/10 border-[#17A2B8]'
                    : 'bg-[#1A2940] border-[#1E3A5F]'
                }`}
              >
                <div className="text-[10px] uppercase font-bold text-[#9AA0A6]">
                  SMA Error (MAE)
                </div>
                <div className="text-2xl font-bold font-mono text-white mt-1">
                  {modelEval.smaMae} <span className="text-xs text-[#9AA0A6]">mm</span>
                </div>
              </div>

              {/* WMA MAE */}
              <div
                className={`p-3 rounded-xl border ${
                  algorithm === 'WMA'
                    ? 'bg-[#17A2B8]/10 border-[#17A2B8]'
                    : 'bg-[#1A2940] border-[#1E3A5F]'
                }`}
              >
                <div className="text-[10px] uppercase font-bold text-[#9AA0A6]">
                  WMA Error (MAE)
                </div>
                <div className="text-2xl font-bold font-mono text-cyan-400 mt-1">
                  {modelEval.wmaMae} <span className="text-xs text-[#9AA0A6]">mm</span>
                </div>
              </div>

              {/* EMA MAE */}
              <div
                className={`p-3 rounded-xl border ${
                  algorithm === 'EMA'
                    ? 'bg-[#17A2B8]/10 border-[#17A2B8]'
                    : 'bg-[#1A2940] border-[#1E3A5F]'
                }`}
              >
                <div className="text-[10px] uppercase font-bold text-[#9AA0A6]">
                  EMA Error (MAE)
                </div>
                <div className="text-2xl font-bold font-mono text-white mt-1">
                  {modelEval.emaMae} <span className="text-xs text-[#9AA0A6]">mm</span>
                </div>
              </div>
            </div>
          </div>

          {/* Depletion Month Alert Banner */}
          <div
            className={`p-3.5 rounded-xl border flex items-center justify-between ${
              forecast.depletionMonth
                ? 'bg-rose-500/10 border-rose-500/40 text-rose-300'
                : 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300'
            }`}
          >
            <div className="flex items-center space-x-3">
              {forecast.depletionMonth ? (
                <AlertTriangle className="w-6 h-6 text-rose-400 shrink-0" />
              ) : (
                <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
              )}
              <div>
                <p className="text-xs font-bold uppercase tracking-wider">
                  {forecast.depletionMonth
                    ? 'Predicted Depletion Warning'
                    : 'Storage Capacity Healthy'}
                </p>
                <p className="text-sm font-bold font-mono mt-0.5">
                  {forecast.depletionMonth
                    ? `Live storage reaches 0 MCM in ${forecast.depletionMonth}`
                    : 'No depletion forecasted within the selected horizon.'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Forecast Output Data Table */}
      <div className="bg-[#162335] border border-[#1E3A5F] rounded-xl overflow-hidden shadow">
        <div className="p-3 bg-[#0F1B2D] border-b border-[#1E3A5F] flex justify-between items-center">
          <h3 className="text-xs font-bold text-white uppercase tracking-wider">
            Step-by-Step Forecast Output ({forecastMonths} Months)
          </h3>
          <span className="text-[11px] font-mono text-[#17A2B8]">
            Algorithm: {algorithm} | Catchment: {selectedReservoir.catchmentFactor}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-gray-300">
            <thead className="bg-[#0F1B2D] text-[#9AA0A6] uppercase text-[10px] font-bold tracking-wider border-b border-[#1E3A5F]">
              <tr>
                <th className="py-2.5 px-4">Month</th>
                <th className="py-2.5 px-4 text-right">Predicted Rain</th>
                <th className="py-2.5 px-4 text-right">Predicted Level</th>
                <th className="py-2.5 px-4 text-right">Live Storage</th>
                <th className="py-2.5 px-4 text-center">% Full</th>
                <th className="py-2.5 px-4 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E3A5F]/60 font-mono">
              {forecast.results.map((res) => (
                <tr
                  key={res.monthIndex}
                  className={`hover:bg-[#1C2D45] transition ${
                    res.isDepleted ? 'bg-rose-500/10 font-bold' : ''
                  }`}
                >
                  <td className="py-2.5 px-4 font-sans font-semibold text-white">
                    {res.monthName}
                  </td>
                  <td className="py-2.5 px-4 text-right text-[#17A2B8]">
                    {res.predictedRainfallMm} mm
                  </td>
                  <td className="py-2.5 px-4 text-right text-white">
                    {res.predictedLevelMcm.toLocaleString()} MCM
                  </td>
                  <td className="py-2.5 px-4 text-right text-[#00D4FF]">
                    {res.predictedLiveStorageMcm.toLocaleString()} MCM
                  </td>
                  <td className="py-2.5 px-4 text-center font-bold">{res.percentageFull}%</td>
                  <td className="py-2.5 px-4 text-center font-sans">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        res.status === 'NORMAL'
                          ? 'bg-green-500/20 text-green-400'
                          : res.status === 'WARNING'
                          ? 'bg-amber-500/20 text-amber-400'
                          : res.status === 'CRITICAL'
                          ? 'bg-rose-500/20 text-rose-400'
                          : 'bg-blue-500/20 text-blue-400'
                      }`}
                    >
                      ● {res.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
