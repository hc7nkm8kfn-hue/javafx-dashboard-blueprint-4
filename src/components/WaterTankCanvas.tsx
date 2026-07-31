import React, { useEffect, useRef } from 'react';
import { getStatusFromPercentage } from '../utils/algorithms';

interface WaterTankCanvasProps {
  percentageFull: number;
  currentLevelMcm: number;
  maxCapacityMcm: number;
  deadStorageMcm: number;
  reservoirName?: string;
  width?: number;
  height?: number;
  interactive?: boolean;
  onLevelChange?: (newLevelPct: number) => void;
}

export const WaterTankCanvas: React.FC<WaterTankCanvasProps> = ({
  percentageFull,
  currentLevelMcm,
  maxCapacityMcm,
  deadStorageMcm,
  reservoirName,
  width = 240,
  height = 300,
  interactive = false,
  onLevelChange,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const phaseRef = useRef<number>(0);
  const currentPctRef = useRef<number>(percentageFull);
  const targetPctRef = useRef<number>(percentageFull);

  useEffect(() => {
    targetPctRef.current = percentageFull;
  }, [percentageFull]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;

    const render = () => {
      // Smooth interpolation toward target percentage
      const diff = targetPctRef.current - currentPctRef.current;
      if (Math.abs(diff) > 0.1) {
        currentPctRef.current += diff * 0.08;
      } else {
        currentPctRef.current = targetPctRef.current;
      }

      const pct = Math.max(0, Math.min(100, currentPctRef.current));
      const status = getStatusFromPercentage(pct);

      ctx.clearRect(0, 0, width, height);

      // Tank Dimensions
      const paddingX = 40;
      const tankTop = 30;
      const tankBottom = height - 40;
      const tankWidth = width - paddingX * 2;
      const tankHeight = tankBottom - tankTop;

      // Draw Tank Glass / Container
      ctx.save();
      ctx.fillStyle = '#0F1B2D';
      ctx.strokeStyle = '#1E3A5F';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(paddingX, tankTop, tankWidth, tankHeight, [8, 8, 4, 4]);
      ctx.fill();
      ctx.stroke();

      // Water Fill Height
      const waterHeight = (pct / 100) * tankHeight;
      const waterTopY = tankBottom - waterHeight;

      // Clip inside tank
      ctx.beginPath();
      ctx.roundRect(paddingX, tankTop, tankWidth, tankHeight, [8, 8, 4, 4]);
      ctx.clip();

      // Color Gradient based on Status
      let gradStart = '#17A2B8';
      let gradEnd = '#00D4FF';

      if (status === 'CRITICAL') {
        gradStart = '#DC3545';
        gradEnd = '#FF6B9D';
      } else if (status === 'WARNING') {
        gradStart = '#FFC107';
        gradEnd = '#FF8C42';
      } else if (status === 'OVERFLOW') {
        gradStart = '#007BFF';
        gradEnd = '#00D4FF';
      }

      const gradient = ctx.createLinearGradient(0, waterTopY, 0, tankBottom);
      gradient.addColorStop(0, gradStart);
      gradient.addColorStop(1, gradEnd);

      // Animated Sine Wave Water Surface
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.moveTo(paddingX, tankBottom);

      phaseRef.current += 0.05;
      const waveAmplitude = 3.5;
      const waveFrequency = 0.04;

      for (let x = paddingX; x <= paddingX + tankWidth; x++) {
        const y = waterTopY + Math.sin((x - paddingX) * waveFrequency + phaseRef.current) * waveAmplitude;
        ctx.lineTo(x, y);
      }

      ctx.lineTo(paddingX + tankWidth, tankBottom);
      ctx.closePath();
      ctx.fill();

      // Subtle Water Surface Wave Highlight
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let x = paddingX; x <= paddingX + tankWidth; x++) {
        const y = waterTopY + Math.sin((x - paddingX) * waveFrequency + phaseRef.current) * waveAmplitude;
        if (x === paddingX) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      ctx.restore(); // Exit clipping

      // Draw Tick Marks & Scale Labels (0%, 25%, 50%, 75%, 100%)
      const ticks = [0, 25, 50, 75, 100];
      ctx.font = '500 10px Inter, sans-serif';
      ctx.fillStyle = '#9AA0A6';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';

      ticks.forEach(t => {
        const tickY = tankBottom - (t / 100) * tankHeight;
        // Right side tick line
        ctx.strokeStyle = '#1E3A5F';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(paddingX + tankWidth, tickY);
        ctx.lineTo(paddingX + tankWidth + 6, tickY);
        ctx.stroke();

        ctx.fillText(`${t}%`, paddingX - 6, tickY);
      });

      // Draw Percentage Overlay Badge in middle of water or tank
      ctx.save();
      const badgeY = Math.max(tankTop + 25, Math.min(tankBottom - 25, waterTopY));
      ctx.fillStyle = 'rgba(11, 22, 34, 0.75)';
      ctx.strokeStyle = gradStart;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(width / 2 - 42, badgeY - 16, 84, 32, 16);
      ctx.fill();
      ctx.stroke();

      ctx.font = '700 16px Inter, sans-serif';
      ctx.fillStyle = '#E8EAED';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${pct.toFixed(1)}%`, width / 2, badgeY);
      ctx.restore();

      // Dead Storage Level Marker line
      const deadStoragePct = (deadStorageMcm / maxCapacityMcm) * 100;
      const deadY = tankBottom - (deadStoragePct / 100) * tankHeight;
      ctx.save();
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = '#FF3344';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(paddingX, deadY);
      ctx.lineTo(paddingX + tankWidth, deadY);
      ctx.stroke();
      ctx.restore();

      animId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animId);
    };
  }, [width, height, maxCapacityMcm, deadStorageMcm]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!interactive || !onLevelChange) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const clickY = e.clientY - rect.top;

    const tankTop = 30;
    const tankBottom = height - 40;
    const tankHeight = tankBottom - tankTop;

    if (clickY >= tankTop && clickY <= tankBottom) {
      const clickedPct = ((tankBottom - clickY) / tankHeight) * 100;
      onLevelChange(Math.round(clickedPct * 10) / 10);
    }
  };

  const status = getStatusFromPercentage(percentageFull);
  const liveStorage = Math.max(0, currentLevelMcm - deadStorageMcm);

  return (
    <div className="flex flex-col items-center select-none">
      {reservoirName && (
        <div className="text-sm font-semibold text-gray-200 mb-1 tracking-tight">
          {reservoirName}
        </div>
      )}
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        onClick={handleCanvasClick}
        className={`rounded-xl shadow-md ${interactive ? 'cursor-pointer hover:opacity-95' : ''}`}
        title={interactive ? 'Click on tank level to test live simulation' : undefined}
      />
      
      <div className="mt-2 w-full max-w-[240px] bg-[#162335] p-3 rounded-xl border border-[#1E3A5F] text-xs space-y-1.5">
        <div className="flex justify-between items-center">
          <span className="text-[#9AA0A6]">Current Level:</span>
          <span className="font-mono text-gray-200 font-semibold">{currentLevelMcm.toLocaleString()} MCM</span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-[#9AA0A6]">Live Storage:</span>
          <span className="font-mono text-[#17A2B8] font-semibold">{liveStorage.toLocaleString()} MCM</span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-[#9AA0A6]">Max Capacity:</span>
          <span className="font-mono text-gray-300">{maxCapacityMcm.toLocaleString()} MCM</span>
        </div>
        <div className="flex justify-between items-center pt-1 border-t border-[#1E3A5F]/60">
          <span className="text-[#9AA0A6]">Status:</span>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase ${
              status === 'NORMAL'
                ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                : status === 'WARNING'
                ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                : status === 'CRITICAL'
                ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                : 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
            }`}
          >
            ● {status}
          </span>
        </div>
      </div>
    </div>
  );
};
