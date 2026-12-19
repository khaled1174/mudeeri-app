import React, { useState } from 'react';
import { CloudRain, Waves, Volume2, Square, Headphones } from 'lucide-react';
import { playAmbientSound, stopAmbientSound } from '../../utils/ambientSounds';
import { playClickSound } from '../../utils/soundEffects';

export const AmbientSoundTool: React.FC = () => {
  const [activeSound, setActiveSound] = useState<'rain' | 'waves' | 'focus' | null>(null);

  const handleToggleSound = (type: 'rain' | 'waves' | 'focus') => {
    playClickSound();
    if (activeSound === type) {
      stopAmbientSound();
      setActiveSound(null);
    } else {
      playAmbientSound(type);
      setActiveSound(type);
    }
  };

  const handleStop = () => {
    playClickSound();
    stopAmbientSound();
    setActiveSound(null);
  };

  return (
    <div className="marble-card rounded-3xl p-5 space-y-3 text-right border border-[#38BDF8]/25">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-[#0284C7] via-[#38BDF8] to-[#E0F2FE] text-[#050814] flex items-center justify-center font-bold">
            <Headphones className="w-4 h-4 stroke-[2.2]" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#F8FAFC]">أصوات التركيز والاسترخاء</h3>
            <p className="text-[11px] text-slate-400">أصوات طبيعية مباشرة من المتصفح بدون استهلاك إنترنت</p>
          </div>
        </div>

        {activeSound && (
          <button
            onClick={handleStop}
            className="p-1.5 rounded-xl bg-rose-950/40 text-rose-300 hover:bg-rose-900/50 text-xs font-semibold flex items-center gap-1 cursor-pointer border border-rose-500/30"
          >
            <Square className="w-3 h-3 fill-rose-300" />
            <span>إيقاف الصوت</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-3 gap-2">
        {[
          { id: 'rain' as const, label: 'صوت المطر', icon: CloudRain },
          { id: 'waves' as const, label: 'أمواج البحر', icon: Waves },
          { id: 'focus' as const, label: 'تركيز عميق', icon: Volume2 },
        ].map((item) => {
          const Icon = item.icon;
          const isActive = activeSound === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleToggleSound(item.id)}
              className={`p-3 rounded-2xl border flex flex-col items-center gap-1.5 transition-all cursor-pointer ${
                isActive
                  ? 'border-[#38BDF8] bg-[#16161A] text-[#7DD3FC] ring-1 ring-[#38BDF8]/40 shadow-sm'
                  : 'marble-card text-slate-400 hover:border-[#38BDF8]/30'
              }`}
            >
              <Icon className={`w-5 h-5 ${isActive ? 'text-[#38BDF8]' : ''}`} />
              <span className="text-xs font-semibold">{item.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
