import React, { useState, useMemo } from 'react';
import { Reservoir, ElNinoClass, SimulationScenario } from '../types';
import {
  Sliders,
  RotateCcw,
  Save,
  Zap,
  TrendingDown,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Droplets,
  Wind,
  Calendar,
  Sparkles,
  BarChart3,
  Layers,
  ArrowRight,
  Info,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
} from 'recharts';

interface SimulatorViewProps {
  reservoirs: Reservoir[];
}

export const SimulatorView: React.FC<SimulatorViewProps> = ({ reservoirs }) => {
  const [selectedReservoirId, setSelectedReservoirId] = useState<number>(reservoirs[0]?.id || 1);
  const selectedReservoir = reservoirs.find((r) => r.id === selectedReservoirId) || reservoirs[0];

  // Interactive Rainfall & Climate Control Parameters
  const [rainfallOverrideMm, setRainfallOverrideMm] = useState<number>(220);
  const [m1Rainfall, setM1Rainfall] = useState<number>(180);
  const [m2Rainfall, setM2Rainfall] = useState<number>(240);
  const [m3Rainfall, setM3Rainfall] = useState<number>(290);
  const [m4Rainfall, setM4Rainfall] = useState<number>(150);

  // Outflow & Evaporation Demand Controls
  const [irrigationOutflowMcm, setIrrigationOutflowMcm] = useState<number>(
    Math.round(selectedReservoir.avgMonthlyOutflowMcm * 0.7)
  );
  const [industrialOutflowMcm, setIndustrialOutflowMcm] = useState<number>(
    Math.round(selectedReservoir.avgMonthlyOutflowMcm * 0.3)
  );
  const [tempAnomalyC, setTempAnomalyC] = useState<number>(1.2);
  const [elNinoClass, setElNinoClass] = useState<ElNinoClass>('NEUTRAL');

  // Scenario Management State
  const [scenarioName, setScenarioName] = useState<string>('Custom Forecast Run 2026');
  const [savedScenarios, setSavedScenarios] = useState<SimulationScenario[]>([
    {
      id: 101,
      name: 'Monsoon Deficit 2026 (-35%)',
      reservoirId: selectedReservoir.id,
      rainfallOverrideMm: 110,
      outflowOverrideMcm: 220,
      elNinoOverride: 'STRONG',
      estimatedDepletionMonths: 4,
      createdDate: '2026-07-20',
    },
    {
      id: 102,
      name: 'Monsoon Surge (+40%)',
      reservoirId: selectedReservoir.id,
      rainfallOverrideMm: 380,
      outflowOverrideMcm: 180,
      elNinoOverride: 'LA_NINA',
      estimatedDepletionMonths: 999,
      createdDate: '2026-07-21',
    },
  ]);

  // Real-Time Calculations (Executes synchronously on every parameter change)
  const effectiveRainfallMm = useMemo(() => {
    let multiplier = 1.0;
    if (elNinoClass === 'STRONG') multiplier = 0.65;
    if (elNinoClass === 'MODERATE') multiplier = 0.85;
    if (elNinoClass === 'LA_NINA') multiplier = 1.25;
    return Math.round(rainfallOverrideMm * multiplier);
  }, [rainfallOverrideMm, elNinoClass]);

  // Runoff Coeff (~0.38) * Catchment Factor
  const calculatedInflowMcm = useMemo(() => {
    const runoffVol = effectiveRainfallMm * (selectedReservoir.catchmentFactor * 1.8);
    return Math.round(runoffVol * 10) / 10;
  }, [effectiveRainfallMm, selectedReservoir]);

  // Total Losses = Irrigation + Industrial + Evaporation (Temp dependent)
  const evapLossMcm = useMemo(() => {
    const baseEvap = selectedReservoir.maxCapacityMcm * 0.015;
    const tempFactor = 1 + tempAnomalyC * 0.08;
    return Math.round(baseEvap * tempFactor * 10) / 10;
  }, [selectedReservoir, tempAnomalyC]);

  const totalOutflowMcm = useMemo(() => {
    return Math.round((irrigationOutflowMcm + industrialOutflowMcm + evapLossMcm) * 10) / 10;
  }, [irrigationOutflowMcm, industrialOutflowMcm, evapLossMcm]);

  const netMonthlyDeltaMcm = useMemo(() => {
    return Math.round((calculatedInflowMcm - totalOutflowMcm) * 10) / 10;
  }, [calculatedInflowMcm, totalOutflowMcm]);

  // 6-Month Projected Trajectory Generator (Recharts Data)
  const monthlyTrajectoryData = useMemo(() => {
    const months = ['Jul 2026', 'Aug 2026', 'Sep 2026', 'Oct 2026', 'Nov 2026', 'Dec 2026'];
    const monthlyRains = [
      effectiveRainfallMm,
      m1Rainfall,
      m2Rainfall,
      m3Rainfall,
      m4Rainfall,
      Math.round(m4Rainfall * 0.7),
    ];

    let currentLevel = selectedReservoir.currentLevelMcm;
    const data = [];

    for (let i = 0; i < months.length; i++) {
      const rain = monthlyRains[i];
      const monthInflow = Math.round(rain * (selectedReservoir.catchmentFactor * 1.8) * 10) / 10;
      const monthNet = monthInflow - totalOutflowMcm;
      currentLevel = Math.max(0, Math.min(selectedReservoir.maxCapacityMcm * 1.2, currentLevel + monthNet));
      const pct = Math.round((currentLevel / selectedReservoir.maxCapacityMcm) * 1000) / 10;

      data.push({
        month: months[i],
        rainfallMm: rain,
        inflowMcm: monthInflow,
        outflowMcm: totalOutflowMcm,
        levelMcm: Math.round(currentLevel * 10) / 10,
        percentage: pct,
        deadStorage: selectedReservoir.deadStorageMcm,
        maxCapacity: selectedReservoir.maxCapacityMcm,
      });
    }

    return data;
  }, [selectedReservoir, effectiveRainfallMm, m1Rainfall, m2Rainfall, m3Rainfall, m4Rainfall, totalOutflowMcm]);

  // Depletion / Overflow horizon
  const depletionInfo = useMemo(() => {
    const liveStorage = Math.max(0, selectedReservoir.currentLevelMcm - selectedReservoir.deadStorageMcm);
    if (netMonthlyDeltaMcm < 0) {
      if (liveStorage <= 0) return { months: 0, status: 'EXHAUSTED' };
      const m = Math.round((liveStorage / Math.abs(netMonthlyDeltaMcm)) * 10) / 10;
      return { months: m, status: 'DEPLETING' };
    } else {
      const spaceLeft = selectedReservoir.maxCapacityMcm - selectedReservoir.currentLevelMcm;
      if (spaceLeft <= 0) return { months: 0, status: 'OVERFLOWING' };
      if (netMonthlyDeltaMcm === 0) return { months: 99, status: 'BALANCED' };
      const m = Math.round((spaceLeft / netMonthlyDeltaMcm) * 10) / 10;
      return { months: m, status: 'FILLING' };
    }
  }, [selectedReservoir, netMonthlyDeltaMcm]);

  // Status Classification
  const simulatedPct = useMemo(() => {
    return Math.round((selectedReservoir.currentLevelMcm / selectedReservoir.maxCapacityMcm) * 100);
  }, [selectedReservoir]);

  const riskStatus = useMemo(() => {
    if (simulatedPct > 100 || (depletionInfo.status === 'FILLING' && depletionInfo.months < 2)) {
      return { label: 'OVERFLOW RISK', color: 'text-[#00D4FF] bg-[#00D4FF]/10 border-[#00D4FF]' };
    }
    if (depletionInfo.status === 'DEPLETING' && depletionInfo.months < 3) {
      return { label: 'CRITICAL DEPLETION', color: 'text-rose-400 bg-rose-500/10 border-rose-500' };
    }
    if (depletionInfo.status === 'DEPLETING' && depletionInfo.months < 6) {
      return { label: 'MODERATE DEFICIT', color: 'text-amber-400 bg-amber-500/10 border-amber-500' };
    }
    return { label: 'SUSTAINABLE / NORMAL', color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500' };
  }, [simulatedPct, depletionInfo]);

  // Preset Handlers
  const handleApplyPreset = (preset: 'DEFICIT' | 'NORMAL' | 'SURGE' | 'FLOOD') => {
    if (preset === 'DEFICIT') {
      setRainfallOverrideMm(80);
      setM1Rainfall(90);
      setM2Rainfall(100);
      setM3Rainfall(70);
      setM4Rainfall(50);
      setElNinoClass('STRONG');
      setTempAnomalyC(2.5);
      setScenarioName('Drought Deficit Scenario (-45%)');
    } else if (preset === 'NORMAL') {
      setRainfallOverrideMm(220);
      setM1Rainfall(210);
      setM2Rainfall(250);
      setM3Rainfall(200);
      setM4Rainfall(160);
      setElNinoClass('NEUTRAL');
      setTempAnomalyC(1.0);
      setScenarioName('Baseline Normal Season 2026');
    } else if (preset === 'SURGE') {
      setRainfallOverrideMm(380);
      setM1Rainfall(350);
      setM2Rainfall(420);
      setM3Rainfall(390);
      setM4Rainfall(280);
      setElNinoClass('LA_NINA');
      setTempAnomalyC(0.5);
      setScenarioName('Heavy Monsoon Surge (+35%)');
    } else if (preset === 'FLOOD') {
      setRainfallOverrideMm(550);
      setM1Rainfall(520);
      setM2Rainfall(600);
      setM3Rainfall(580);
      setM4Rainfall(400);
      setElNinoClass('LA_NINA');
      setTempAnomalyC(0.2);
      setScenarioName('Extreme Cloudburst & Flood Alert');
    }
  };

  const handleReset = () => {
    handleApplyPreset('NORMAL');
  };

  const handleSaveScenario = () => {
    const newScen: SimulationScenario = {
      id: Date.now(),
      name: scenarioName || 'Custom Simulation Scenario',
      reservoirId: selectedReservoir.id,
      rainfallOverrideMm: effectiveRainfallMm,
      outflowOverrideMcm: totalOutflowMcm,
      elNinoOverride: elNinoClass,
      estimatedDepletionMonths: depletionInfo.months,
      createdDate: new Date().toISOString().split('T')[0],
    };
    setSavedScenarios([newScen, ...savedScenarios]);
  };

  return (
    <div className="p-4 max-w-7xl mx-auto space-y-5">
      {/* JavaFX Window Stage Header */}
      <div className="bg-[#162335] p-4 rounded-xl border border-[#1E3A5F] flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 bg-[#17A2B8]/10 rounded-xl border border-[#17A2B8]/30">
            <Sliders className="w-6 h-6 text-[#17A2B8]" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-lg font-bold text-white">Module 7: Interactive Forecast Simulator</h1>
              <span className="px-2 py-0.5 text-[10px] font-mono font-bold uppercase bg-[#17A2B8]/20 text-[#17A2B8] rounded border border-[#17A2B8]/40">
                JavaFX Property Binding
              </span>
            </div>
            <p className="text-xs text-[#9AA0A6]">
              Modify rainfall inputs and withdrawal sliders — instant real-time prediction updates via JavaFX DoubleProperty bindings
            </p>
          </div>
        </div>

        {/* Reservoir ChoiceBox */}
        <div className="flex items-center space-x-2">
          <label className="text-xs text-[#9AA0A6] font-medium">Target Reservoir:</label>
          <select
            value={selectedReservoirId}
            onChange={(e) => setSelectedReservoirId(Number(e.target.value))}
            className="bg-[#1A2940] border border-[#1E3A5F] text-xs text-white rounded-lg px-3 py-2 font-medium focus:outline-none focus:border-[#17A2B8]"
          >
            {reservoirs.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name} ({r.district}, {r.state})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Preset Scenario Quick Switchers */}
      <div className="bg-[#101B2B] p-3 rounded-xl border border-[#1E3A5F] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center space-x-2 text-xs text-[#9AA0A6]">
          <Zap className="w-4 h-4 text-amber-400" />
          <span className="font-bold text-white">Quick Simulation Presets:</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => handleApplyPreset('DEFICIT')}
            className="px-3 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 text-xs font-semibold rounded-lg transition"
          >
            🔥 Monsoon Deficit (-45%)
          </button>
          <button
            onClick={() => handleApplyPreset('NORMAL')}
            className="px-3 py-1.5 bg-[#17A2B8]/10 hover:bg-[#17A2B8]/20 text-[#17A2B8] border border-[#17A2B8]/30 text-xs font-semibold rounded-lg transition"
          >
            🌧️ Baseline Normal
          </button>
          <button
            onClick={() => handleApplyPreset('SURGE')}
            className="px-3 py-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-semibold rounded-lg transition"
          >
            ⛈️ Heavy Surge (+35%)
          </button>
          <button
            onClick={() => handleApplyPreset('FLOOD')}
            className="px-3 py-1.5 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 text-xs font-semibold rounded-lg transition"
          >
            🌊 Cloudburst / Flood Risk
          </button>
          <button
            onClick={handleReset}
            className="px-2.5 py-1.5 bg-[#1A2940] hover:bg-[#253959] text-gray-300 text-xs font-medium rounded-lg border border-[#1E3A5F] flex items-center space-x-1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Main Grid: Control Controls (Left) vs Real-Time Projection Output (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left 7 Columns: Interactive Input Controls */}
        <div className="lg:col-span-7 space-y-5">
          {/* Rainfall Adjustment Sliders Panel */}
          <div className="bg-[#162335] border border-[#1E3A5F] p-5 rounded-2xl shadow-xl space-y-5">
            <div className="flex justify-between items-center border-b border-[#1E3A5F] pb-3">
              <div className="flex items-center space-x-2">
                <Droplets className="w-4 h-4 text-[#17A2B8]" />
                <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                  1. Rainfall Modification Controls
                </h3>
              </div>
              <span className="text-[11px] text-[#17A2B8] font-mono font-semibold bg-[#17A2B8]/10 px-2 py-0.5 rounded">
                ⚡ Real-time Reactive Update
              </span>
            </div>

            {/* Primary Monthly Rainfall Slider & Number Box */}
            <div className="p-4 bg-[#101B2B] rounded-xl border border-[#1E3A5F] space-y-3">
              <div className="flex justify-between items-center text-xs">
                <span className="font-bold text-white">Base Monthly Rainfall Target (mm):</span>
                <div className="flex items-center space-x-2">
                  <input
                    type="number"
                    min={0}
                    max={1000}
                    value={rainfallOverrideMm}
                    onChange={(e) => setRainfallOverrideMm(Math.max(0, Number(e.target.value)))}
                    className="w-20 bg-[#1A2940] border border-[#17A2B8] text-[#00D4FF] font-mono font-bold text-sm text-center rounded py-1 focus:outline-none"
                  />
                  <span className="text-[#9AA0A6] font-mono text-xs">mm</span>
                </div>
              </div>

              <input
                type="range"
                min={0}
                max={800}
                step={5}
                value={rainfallOverrideMm}
                onChange={(e) => setRainfallOverrideMm(Number(e.target.value))}
                className="w-full accent-[#17A2B8] cursor-pointer h-2 bg-[#1A2940] rounded-lg"
              />

              {/* Incremental Quick Adjust Buttons */}
              <div className="flex justify-between text-[11px] text-[#9AA0A6]">
                <span>0 mm (Severe Drought)</span>
                <div className="flex space-x-1">
                  <button
                    onClick={() => setRainfallOverrideMm((p) => Math.max(0, p - 50))}
                    className="px-2 py-0.5 bg-[#1A2940] hover:bg-[#253959] text-gray-300 rounded border border-[#1E3A5F]"
                  >
                    -50mm
                  </button>
                  <button
                    onClick={() => setRainfallOverrideMm((p) => Math.min(1000, p + 50))}
                    className="px-2 py-0.5 bg-[#1A2940] hover:bg-[#253959] text-gray-300 rounded border border-[#1E3A5F]"
                  >
                    +50mm
                  </button>
                </div>
                <span>800 mm (Extreme Flood)</span>
              </div>
            </div>

            {/* Multi-Month Monsoon Profile Adjustments */}
            <div className="space-y-3">
              <label className="text-xs font-bold text-gray-300 flex items-center space-x-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#17A2B8]" />
                <span>4-Month Monsoon Seasonal Trajectory Sliders (mm):</span>
              </label>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-2.5 bg-[#101B2B] rounded-lg border border-[#1E3A5F] text-center space-y-1">
                  <span className="text-[10px] text-[#9AA0A6] font-semibold block">Month 1 (Aug)</span>
                  <span className="text-xs font-mono font-bold text-[#17A2B8]">{m1Rainfall} mm</span>
                  <input
                    type="range"
                    min={0}
                    max={600}
                    value={m1Rainfall}
                    onChange={(e) => setM1Rainfall(Number(e.target.value))}
                    className="w-full accent-[#17A2B8] h-1.5 cursor-pointer"
                  />
                </div>

                <div className="p-2.5 bg-[#101B2B] rounded-lg border border-[#1E3A5F] text-center space-y-1">
                  <span className="text-[10px] text-[#9AA0A6] font-semibold block">Month 2 (Sep)</span>
                  <span className="text-xs font-mono font-bold text-[#17A2B8]">{m2Rainfall} mm</span>
                  <input
                    type="range"
                    min={0}
                    max={600}
                    value={m2Rainfall}
                    onChange={(e) => setM2Rainfall(Number(e.target.value))}
                    className="w-full accent-[#17A2B8] h-1.5 cursor-pointer"
                  />
                </div>

                <div className="p-2.5 bg-[#101B2B] rounded-lg border border-[#1E3A5F] text-center space-y-1">
                  <span className="text-[10px] text-[#9AA0A6] font-semibold block">Month 3 (Oct)</span>
                  <span className="text-xs font-mono font-bold text-[#17A2B8]">{m3Rainfall} mm</span>
                  <input
                    type="range"
                    min={0}
                    max={600}
                    value={m3Rainfall}
                    onChange={(e) => setM3Rainfall(Number(e.target.value))}
                    className="w-full accent-[#17A2B8] h-1.5 cursor-pointer"
                  />
                </div>

                <div className="p-2.5 bg-[#101B2B] rounded-lg border border-[#1E3A5F] text-center space-y-1">
                  <span className="text-[10px] text-[#9AA0A6] font-semibold block">Month 4 (Nov)</span>
                  <span className="text-xs font-mono font-bold text-[#17A2B8]">{m4Rainfall} mm</span>
                  <input
                    type="range"
                    min={0}
                    max={600}
                    value={m4Rainfall}
                    onChange={(e) => setM4Rainfall(Number(e.target.value))}
                    className="w-full accent-[#17A2B8] h-1.5 cursor-pointer"
                  />
                </div>
              </div>
            </div>

            {/* Climate Anomaly Dropdown */}
            <div>
              <label className="block text-xs font-semibold text-[#9AA0A6] mb-1.5">
                ENSO Climate Anomaly Factor:
              </label>
              <select
                value={elNinoClass}
                onChange={(e) => setElNinoClass(e.target.value as ElNinoClass)}
                className="w-full bg-[#101B2B] border border-[#1E3A5F] text-xs text-white rounded-lg p-2.5 font-medium"
              >
                <option value="STRONG">🔥 Strong El Niño (-35% Monsoon Runoff Impact)</option>
                <option value="MODERATE">⚠️ Moderate El Niño (-15% Monsoon Runoff Impact)</option>
                <option value="NEUTRAL">⚖️ Neutral Climate (Standard 1.0x Runoff)</option>
                <option value="LA_NINA">🌊 La Niña (+25% Monsoon Runoff Surge)</option>
              </select>
            </div>
          </div>

          {/* Outflow & Loss Demand Sliders */}
          <div className="bg-[#162335] border border-[#1E3A5F] p-5 rounded-2xl shadow-xl space-y-4">
            <div className="flex justify-between items-center border-b border-[#1E3A5F] pb-3">
              <div className="flex items-center space-x-2">
                <Wind className="w-4 h-4 text-amber-400" />
                <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                  2. Withdrawal & Evaporation Demand Sliders
                </h3>
              </div>
              <span className="text-[11px] text-amber-400 font-mono">Total Loss: {totalOutflowMcm} MCM/mo</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Irrigation Demand */}
              <div className="p-3 bg-[#101B2B] rounded-xl border border-[#1E3A5F] space-y-2">
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-[#9AA0A6]">Agricultural Irrigation:</span>
                  <span className="text-amber-400 font-bold">{irrigationOutflowMcm} MCM</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={500}
                  step={5}
                  value={irrigationOutflowMcm}
                  onChange={(e) => setIrrigationOutflowMcm(Number(e.target.value))}
                  className="w-full accent-amber-400 h-2 bg-[#1A2940] rounded-lg cursor-pointer"
                />
              </div>

              {/* Industrial / Municipal Supply */}
              <div className="p-3 bg-[#101B2B] rounded-xl border border-[#1E3A5F] space-y-2">
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-[#9AA0A6]">Municipal & Industrial:</span>
                  <span className="text-amber-400 font-bold">{industrialOutflowMcm} MCM</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={300}
                  step={5}
                  value={industrialOutflowMcm}
                  onChange={(e) => setIndustrialOutflowMcm(Number(e.target.value))}
                  className="w-full accent-amber-400 h-2 bg-[#1A2940] rounded-lg cursor-pointer"
                />
              </div>
            </div>

            {/* Temperature Evaporation Offset */}
            <div className="p-3 bg-[#101B2B] rounded-xl border border-[#1E3A5F] space-y-2">
              <div className="flex justify-between text-xs font-mono">
                <span className="text-[#9AA0A6]">Temp Anomaly (°C) [Evaporation Loss: {evapLossMcm} MCM]:</span>
                <span className="text-rose-400 font-bold">+{tempAnomalyC} °C</span>
              </div>
              <input
                type="range"
                min={0}
                max={4.0}
                step={0.1}
                value={tempAnomalyC}
                onChange={(e) => setTempAnomalyC(Number(e.target.value))}
                className="w-full accent-rose-400 h-2 bg-[#1A2940] rounded-lg cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* Right 5 Columns: Real-Time Instant Prediction Results & Trajectory */}
        <div className="lg:col-span-5 space-y-5">
          {/* Real-time Math Outputs Card */}
          <div className="bg-[#162335] border border-[#1E3A5F] p-5 rounded-2xl shadow-xl space-y-4">
            <div className="flex justify-between items-center border-b border-[#1E3A5F] pb-3">
              <div className="flex items-center space-x-2">
                <Sparkles className="w-4 h-4 text-[#17A2B8]" />
                <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                  Instant Prediction Results
                </h3>
              </div>
              <span className={`px-2 py-0.5 text-[10px] font-bold rounded border ${riskStatus.color}`}>
                {riskStatus.label}
              </span>
            </div>

            {/* Calculated Metrics Grid */}
            <div className="grid grid-cols-2 gap-3 font-mono text-xs">
              <div className="p-3 bg-[#101B2B] rounded-xl border border-[#1E3A5F] space-y-1">
                <span className="text-[10px] text-[#9AA0A6] font-sans block">Effective Rainfall</span>
                <span className="text-lg font-bold text-[#00D4FF]">{effectiveRainfallMm} mm</span>
                <span className="text-[9px] text-[#9AA0A6] block">Adjusted for ENSO</span>
              </div>

              <div className="p-3 bg-[#101B2B] rounded-xl border border-[#1E3A5F] space-y-1">
                <span className="text-[10px] text-[#9AA0A6] font-sans block">Predicted Inflow</span>
                <span className="text-lg font-bold text-emerald-400">+{calculatedInflowMcm} MCM</span>
                <span className="text-[9px] text-[#9AA0A6] block">Runoff Coeff 0.38</span>
              </div>

              <div className="p-3 bg-[#101B2B] rounded-xl border border-[#1E3A5F] space-y-1">
                <span className="text-[10px] text-[#9AA0A6] font-sans block">Total Outflow & Loss</span>
                <span className="text-lg font-bold text-rose-400">-{totalOutflowMcm} MCM</span>
                <span className="text-[9px] text-[#9AA0A6] block">Withdrawal + Evap</span>
              </div>

              <div className="p-3 bg-[#0A2647] rounded-xl border border-[#17A2B8] space-y-1">
                <span className="text-[10px] text-[#9AA0A6] font-sans block">Net Monthly Balance</span>
                <span
                  className={`text-lg font-bold ${
                    netMonthlyDeltaMcm >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {netMonthlyDeltaMcm >= 0 ? `+${netMonthlyDeltaMcm}` : netMonthlyDeltaMcm} MCM
                </span>
                <span className="text-[9px] text-[#9AA0A6] block">Storage delta / mo</span>
              </div>
            </div>

            {/* Depletion / Overflow Horizon Display Banner */}
            <div className="p-4 rounded-xl bg-[#0F1B2D] border border-[#1E3A5F] text-center space-y-1">
              <span className="text-[10px] text-[#9AA0A6] uppercase tracking-wider font-bold">
                Projected Storage Horizon
              </span>
              <div className="text-xl font-bold font-mono text-white">
                {depletionInfo.status === 'DEPLETING' && (
                  <span className="text-rose-400 flex items-center justify-center space-x-1">
                    <AlertTriangle className="w-5 h-5" />
                    <span>Depletion in {depletionInfo.months} Months</span>
                  </span>
                )}
                {depletionInfo.status === 'OVERFLOWING' && (
                  <span className="text-[#00D4FF] flex items-center justify-center space-x-1">
                    <TrendingUp className="w-5 h-5" />
                    <span>Overflow Spillway Active</span>
                  </span>
                )}
                {depletionInfo.status === 'FILLING' && (
                  <span className="text-emerald-400 flex items-center justify-center space-x-1">
                    <CheckCircle2 className="w-5 h-5" />
                    <span>Filling (Reaches Capacity in {depletionInfo.months} mo)</span>
                  </span>
                )}
                {depletionInfo.status === 'BALANCED' && (
                  <span className="text-emerald-400">Sustainable Zero Storage Delta</span>
                )}
              </div>
              <p className="text-[10px] text-[#9AA0A6]">
                Target Reservoir: {selectedReservoir.name} ({selectedReservoir.currentLevelMcm} MCM / {selectedReservoir.maxCapacityMcm} MCM Capacity)
              </p>
            </div>
          </div>

          {/* 6-Month Projected Trajectory Chart (Recharts Area Chart) */}
          <div className="bg-[#162335] border border-[#1E3A5F] p-4 rounded-2xl shadow-xl space-y-3">
            <div className="flex justify-between items-center border-b border-[#1E3A5F] pb-2">
              <div className="flex items-center space-x-2">
                <BarChart3 className="w-4 h-4 text-[#17A2B8]" />
                <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                  6-Month Water Level Trajectory Projection
                </h3>
              </div>
              <span className="text-[10px] font-mono text-[#9AA0A6]">Units: MCM Volume</span>
            </div>

            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyTrajectoryData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorLevel" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#17A2B8" stopOpacity={0.6} />
                      <stop offset="95%" stopColor="#17A2B8" stopOpacity={0.05} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1E3A5F" />
                  <XAxis dataKey="month" stroke="#9AA0A6" tick={{ fontSize: 10 }} />
                  <YAxis stroke="#9AA0A6" tick={{ fontSize: 10 }} domain={[0, 'auto']} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#101B2B',
                      borderColor: '#1E3A5F',
                      borderRadius: '8px',
                      fontSize: '11px',
                      color: '#FFF',
                    }}
                  />
                  <ReferenceLine
                    y={selectedReservoir.deadStorageMcm}
                    stroke="#EF4444"
                    strokeDasharray="4 4"
                    label={{ value: 'Dead Storage', fill: '#EF4444', fontSize: 9 }}
                  />
                  <Area
                    type="monotone"
                    dataKey="levelMcm"
                    name="Projected Water Level (MCM)"
                    stroke="#00D4FF"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#colorLevel)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Save Scenario Form & Saved History List */}
          <div className="bg-[#162335] border border-[#1E3A5F] p-4 rounded-2xl shadow-xl space-y-3">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider border-b border-[#1E3A5F] pb-2">
              Save & Manage Scenarios
            </h3>

            <div className="flex space-x-2">
              <input
                type="text"
                value={scenarioName}
                onChange={(e) => setScenarioName(e.target.value)}
                placeholder="Scenario title..."
                className="flex-1 bg-[#101B2B] border border-[#1E3A5F] text-xs text-white rounded-lg px-3 py-2 focus:outline-none focus:border-[#17A2B8]"
              />
              <button
                onClick={handleSaveScenario}
                className="px-4 py-2 bg-[#17A2B8] hover:bg-[#1FC3DB] text-white text-xs font-bold rounded-lg shadow flex items-center space-x-1.5 transition"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save</span>
              </button>
            </div>

            {/* Saved Scenarios Table */}
            <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
              {savedScenarios.map((scen) => (
                <div
                  key={scen.id}
                  className="p-2.5 bg-[#101B2B] rounded-lg border border-[#1E3A5F] flex justify-between items-center text-xs"
                >
                  <div>
                    <span className="font-bold text-white block">{scen.name}</span>
                    <span className="text-[10px] text-[#9AA0A6]">
                      Rainfall: {scen.rainfallOverrideMm}mm | Outflow: {scen.outflowOverrideMcm} MCM | {scen.createdDate}
                    </span>
                  </div>
                  <span className="px-2 py-0.5 text-[10px] font-mono font-bold bg-[#1A2940] text-[#17A2B8] rounded border border-[#1E3A5F]">
                    {scen.estimatedDepletionMonths > 90 ? 'Sustainable' : `${scen.estimatedDepletionMonths} mo`}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* JavaFX Technical Architecture Info Banner */}
      <div className="p-4 rounded-xl bg-[#162335] border border-[#1E3A5F] flex items-start space-x-3 text-xs text-[#9AA0A6]">
        <Info className="w-5 h-5 text-[#17A2B8] flex-shrink-0 mt-0.5" />
        <div className="space-y-1">
          <span className="font-bold text-white block">
            How JavaFX 17 Achieves Instant Forecast Simulation Updates
          </span>
          <p className="leading-relaxed">
            In JavaFX, the <code className="text-[#17A2B8] bg-[#101B2B] px-1 rounded">DoubleProperty</code> class supports reactive listeners and bidirectional bindings. When the user moves the rainfall slider, its <code className="text-[#17A2B8] bg-[#101B2B] px-1 rounded">valueProperty()</code> automatically recalculates the predicted inflow via <code className="text-[#17A2B8] bg-[#101B2B] px-1 rounded">Bindings.createDoubleBinding()</code>. This triggers an instantaneous canvas redraw or chart data update without requiring manual refresh buttons or background thread delays.
          </p>
        </div>
      </div>
    </div>
  );
};
