import React, { useState } from 'react';
import { Reservoir } from '../types';
import { WaterTankCanvas } from '../components/WaterTankCanvas';
import { Waves, Sliders, RefreshCw, AlertCircle } from 'lucide-react';

interface WaterTankViewProps {
  reservoirs: Reservoir[];
}

export const WaterTankView: React.FC<WaterTankViewProps> = ({ reservoirs }) => {
  const [selectedReservoirId, setSelectedReservoirId] = useState<number>(reservoirs[0]?.id || 1);
  const selectedReservoir = reservoirs.find((r) => r.id === selectedReservoirId) || reservoirs[0];

  const initialPct = Math.round(
    (selectedReservoir.currentLevelMcm / selectedReservoir.maxCapacityMcm) * 100
  );

  const [simulatedPct, setSimulatedPct] = useState<number>(initialPct);

  const handleSelectReservoir = (id: number) => {
    setSelectedReservoirId(id);
    const res = reservoirs.find((r) => r.id === id);
    if (res) {
      setSimulatedPct(Math.round((res.currentLevelMcm / res.maxCapacityMcm) * 100));
    }
  };

  const simulatedCurrentMcm = Math.round(
    (simulatedPct / 100) * selectedReservoir.maxCapacityMcm
  );

  return (
    <div className="p-4 max-w-7xl mx-auto space-y-4">
      {/* Header */}
      <div className="bg-[#162335] p-4 rounded-xl border border-[#1E3A5F] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <h1 className="text-lg font-bold text-white flex items-center space-x-2">
            <Waves className="w-5 h-5 text-[#17A2B8]" />
            <span>JavaFX 2D Animated Water Tank Visualizer</span>
          </h1>
          <p className="text-xs text-[#9AA0A6]">
            Real-time HTML5 Canvas animation with sine wave fluid simulation & status transition colors
          </p>
        </div>

        <select
          value={selectedReservoirId}
          onChange={(e) => handleSelectReservoir(Number(e.target.value))}
          className="bg-[#1A2940] border border-[#1E3A5F] text-xs text-white rounded-lg px-3 py-2"
        >
          {reservoirs.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name} ({r.district})
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Animated Canvas Stage */}
        <div className="lg:col-span-2 bg-[#162335] border border-[#1E3A5F] p-8 rounded-2xl shadow-xl flex flex-col items-center justify-center space-y-4">
          <WaterTankCanvas
            percentageFull={simulatedPct}
            currentLevelMcm={simulatedCurrentMcm}
            maxCapacityMcm={selectedReservoir.maxCapacityMcm}
            deadStorageMcm={selectedReservoir.deadStorageMcm}
            reservoirName={selectedReservoir.name}
            width={320}
            height={380}
            interactive={true}
            onLevelChange={(newPct) => setSimulatedPct(newPct)}
          />

          <p className="text-xs text-[#9AA0A6] flex items-center space-x-1 font-mono">
            <AlertCircle className="w-3.5 h-3.5 text-[#17A2B8]" />
            <span>Click inside the tank canvas to test dynamic level transitions!</span>
          </p>
        </div>

        {/* Level Control Panel */}
        <div className="bg-[#162335] border border-[#1E3A5F] p-5 rounded-2xl shadow-xl space-y-4 flex flex-col justify-between">
          <div className="space-y-4">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider border-b border-[#1E3A5F] pb-2 flex items-center space-x-1.5">
              <Sliders className="w-4 h-4 text-[#17A2B8]" />
              <span>Simulated Water Level Control</span>
            </h3>

            {/* Slider */}
            <div>
              <div className="flex justify-between text-xs font-mono mb-2">
                <span className="text-[#9AA0A6]">Fill Percentage:</span>
                <span className="text-cyan-400 font-bold">{simulatedPct}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={120}
                step={0.5}
                value={simulatedPct}
                onChange={(e) => setSimulatedPct(Number(e.target.value))}
                className="w-full accent-[#17A2B8] cursor-pointer"
              />
            </div>

            {/* Quick Level Preset Buttons */}
            <div className="space-y-1.5">
              <label className="text-xs text-[#9AA0A6]">Quick Status Presets:</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setSimulatedPct(105)}
                  className="px-3 py-1.5 bg-blue-500/20 hover:bg-blue-500/30 text-blue-400 border border-blue-500/30 text-xs rounded-lg font-bold"
                >
                  Overflow (105%)
                </button>
                <button
                  onClick={() => setSimulatedPct(75)}
                  className="px-3 py-1.5 bg-green-500/20 hover:bg-green-500/30 text-green-400 border border-green-500/30 text-xs rounded-lg font-bold"
                >
                  Normal (75%)
                </button>
                <button
                  onClick={() => setSimulatedPct(35)}
                  className="px-3 py-1.5 bg-amber-500/20 hover:bg-amber-500/30 text-amber-400 border border-amber-500/30 text-xs rounded-lg font-bold"
                >
                  Warning (35%)
                </button>
                <button
                  onClick={() => setSimulatedPct(15)}
                  className="px-3 py-1.5 bg-rose-500/20 hover:bg-rose-500/30 text-rose-400 border border-rose-500/30 text-xs rounded-lg font-bold"
                >
                  Critical (15%)
                </button>
              </div>
            </div>
          </div>

          <button
            onClick={() =>
              setSimulatedPct(
                Math.round((selectedReservoir.currentLevelMcm / selectedReservoir.maxCapacityMcm) * 100)
              )
            }
            className="w-full py-2 bg-[#1A2940] hover:bg-[#1C2D45] text-xs text-gray-200 border border-[#1E3A5F] rounded-lg font-medium flex items-center justify-center space-x-2 transition"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#17A2B8]" />
            <span>Reset to Actual Database Level ({initialPct}%)</span>
          </button>
        </div>
      </div>
    </div>
  );
};
