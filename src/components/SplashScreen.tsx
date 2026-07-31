import React, { useEffect, useState } from 'react';
import { Waves, Sparkles, CheckCircle2 } from 'lucide-react';

interface SplashScreenProps {
  onComplete: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onComplete }) => {
  const [progress, setProgress] = useState<number>(0);
  const [statusText, setStatusText] = useState<string>('Initializing JavaFX Runtime...');

  useEffect(() => {
    const steps = [
      { p: 20, text: 'Connecting to MySQL database on localhost:3306...' },
      { p: 45, text: 'Loading El Niño rainfall historical data records...' },
      { p: 70, text: 'Initializing Moving Average forecasting algorithms...' },
      { p: 90, text: 'Loading AquaCast Dark UI Theme & JFreeChart engine...' },
      { p: 100, text: 'Application Ready' },
    ];

    let currentStep = 0;
    const interval = setInterval(() => {
      if (currentStep < steps.length) {
        setProgress(steps[currentStep].p);
        setStatusText(steps[currentStep].text);
        currentStep++;
      } else {
        clearInterval(interval);
        setTimeout(onComplete, 400);
      }
    }, 450);

    return () => clearInterval(interval);
  }, [onComplete]);

  return (
    <div className="fixed inset-0 z-50 bg-[#0B1622] flex flex-col items-center justify-center select-none overflow-hidden">
      {/* Contour Lines Graphic Background */}
      <div className="absolute inset-0 opacity-10 pointer-events-none bg-[radial-gradient(#17A2B8_1px,transparent_1px)] [background-size:24px_24px]" />

      <div className="relative z-10 w-full max-w-lg p-8 rounded-2xl bg-[#0F1B2D]/90 border border-[#1E3A5F] shadow-2xl flex flex-col items-center text-center backdrop-blur-md">
        
        {/* Animated Brand Logo Icon Lockup */}
        <div className="relative mb-6">
          <div className="w-24 h-24 rounded-2xl bg-gradient-to-tr from-[#0A2647] via-[#144272] to-[#17A2B8] flex items-center justify-center shadow-[0_0_50px_rgba(23,162,184,0.4)] border border-[#17A2B8]/40 animate-pulse">
            <Waves className="w-12 h-12 text-[#00D4FF]" />
          </div>
          <div className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-[#17A2B8] flex items-center justify-center border-2 border-[#0B1622] shadow">
            <Sparkles className="w-3.5 h-3.5 text-white" />
          </div>
        </div>

        {/* Brand Title & Tagline */}
        <h1 className="text-3xl font-extrabold tracking-wider text-white font-sans mb-1">
          AQUA<span className="text-[#17A2B8]">CAST</span>
        </h1>
        <p className="text-xs uppercase tracking-[0.2em] text-[#9AA0A6] font-medium mb-6">
          Reservoir Intelligence System
        </p>

        {/* Progress Bar */}
        <div className="w-full bg-[#1A2940] h-2.5 rounded-full overflow-hidden border border-[#1E3A5F] mb-3">
          <div
            className="h-full bg-gradient-to-r from-[#17A2B8] to-[#00D4FF] transition-all duration-300 ease-out rounded-full shadow-[0_0_12px_#00D4FF]"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Status Loading Text */}
        <div className="flex items-center space-x-2 text-xs font-mono text-[#9AA0A6]">
          {progress === 100 ? (
            <CheckCircle2 className="w-3.5 h-3.5 text-green-400" />
          ) : (
            <div className="w-2 h-2 rounded-full bg-[#17A2B8] animate-ping" />
          )}
          <span>{statusText}</span>
        </div>

        {/* Footer Version & Technology Tag */}
        <div className="mt-8 pt-4 border-t border-[#1E3A5F]/60 w-full flex justify-between text-[11px] text-[#5F6B7A] font-mono">
          <span>v1.0.2 · JavaFX Desktop Edition</span>
          <span>Engine: SMA / WMA / EMA</span>
        </div>
      </div>
    </div>
  );
};
