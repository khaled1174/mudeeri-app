import React, { useState, useEffect } from 'react';
import { X, Play, Pause, RotateCcw, Flame, Sparkles, CheckCircle2, Target } from 'lucide-react';
import confetti from 'canvas-confetti';
import { Task } from '../types';
import { SupportedLanguage } from '../utils/i18n';
import { playClickSound, playTaskCompleteSound } from '../utils/soundEffects';

interface FocusTimerModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentLanguage?: SupportedLanguage;
  activeTask?: Task | null;
  onCompleteSession?: () => void;
  onMarkTaskComplete?: (taskId: string) => void;
}

export const FocusTimerModal: React.FC<FocusTimerModalProps> = ({
  isOpen,
  onClose,
  currentLanguage = 'ar',
  activeTask,
  onCompleteSession,
  onMarkTaskComplete,
}) => {
  const isEn = currentLanguage !== 'ar';
  const PRESETS = [15, 25, 45, 60];
  const [selectedPresetMinutes, setSelectedPresetMinutes] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [isActive, setIsActive] = useState(false);

  // Sync preset with activeTask estimatedMinutes when opening
  useEffect(() => {
    if (isOpen && activeTask?.estimatedMinutes && !isActive) {
      const mins = PRESETS.includes(activeTask.estimatedMinutes) ? activeTask.estimatedMinutes : 25;
      setSelectedPresetMinutes(mins);
      setSecondsLeft(mins * 60);
    }
  }, [isOpen, activeTask?.id]);

  // Keep timer synced when preset changes and timer is paused
  const handleSelectPreset = (m: number) => {
    if (isActive) return;
    playClickSound();
    setSelectedPresetMinutes(m);
    setSecondsLeft(m * 60);
  };

  useEffect(() => {
    let interval: any = null;
    if (isActive && secondsLeft > 0) {
      interval = setInterval(() => {
        setSecondsLeft((prev) => prev - 1);
      }, 1000);
    } else if (secondsLeft === 0 && isActive) {
      setIsActive(false);
      playTaskCompleteSound();
      confetti({
        particleCount: 100,
        spread: 80,
        origin: { y: 0.6 },
        colors: ['#38BDF8', '#E0F2FE', '#0284C7'],
      });
      if (onCompleteSession) {
        onCompleteSession();
      }
    }
    return () => clearInterval(interval);
  }, [isActive, secondsLeft, onCompleteSession]);

  if (!isOpen) return null;

  const minutes = Math.floor(secondsLeft / 60);
  const seconds = secondsLeft % 60;

  const resetTimer = () => {
    playClickSound();
    setIsActive(false);
    setSecondsLeft(selectedPresetMinutes * 60);
  };

  const toggleTimer = () => {
    playClickSound();
    setIsActive(!isActive);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
      <div className="marble-card border border-[#38BDF8]/35 rounded-3xl p-6 w-full max-w-sm text-center relative shadow-2xl">
        <button
          onClick={() => {
            playClickSound();
            onClose();
          }}
          className="absolute top-4 left-4 text-slate-400 hover:text-[#7DD3FC] p-1.5 rounded-xl hover:bg-[#1E293B] cursor-pointer transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="w-12 h-12 rounded-2xl bg-[#38BDF8]/15 text-[#7DD3FC] border border-[#38BDF8]/30 flex items-center justify-center mx-auto mb-3">
          <Flame className={`w-6 h-6 text-[#38BDF8] ${isActive ? 'animate-bounce' : ''}`} />
        </div>

        <h3 className="text-lg font-bold text-[#F8FAFC]">
          {isEn ? 'Executive Deep Work Session' : 'جلسة التركيز التنفيذي'}
        </h3>
        <p className="text-xs text-slate-400 mt-1">
          {isEn
            ? 'Silence distractions and lock in on critical executive priorities.'
            : 'أوقف كافة المشتتات والرسائل وركز على إنجاز الأولوية الحاسمة.'}
        </p>

        {activeTask && (
          <div className="mt-3 px-3 py-2 rounded-2xl bg-[#38BDF8]/10 border border-[#38BDF8]/30 flex items-center justify-center gap-2 text-xs">
            <Target className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
            <span className="font-bold text-[#7DD3FC] truncate">{activeTask.title}</span>
          </div>
        )}

        {/* Preset Duration Selector */}
        <div className="flex items-center justify-center gap-1.5 mt-4 mb-2">
          {PRESETS.map((m) => {
            const isSelected = selectedPresetMinutes === m;
            return (
              <button
                key={m}
                disabled={isActive}
                onClick={() => handleSelectPreset(m)}
                className={`text-xs px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
                  isSelected
                    ? 'btn-gold shadow-sm'
                    : 'marble-card text-slate-400 hover:text-[#7DD3FC] border-[#38BDF8]/20 disabled:opacity-40 disabled:cursor-not-allowed'
                }`}
              >
                {m} {isEn ? 'min' : 'دقيقة'}
              </button>
            );
          })}
        </div>

        {/* Big Digital Clock with Pulsing Ring when Active */}
        <div
          className={`my-6 font-mono text-5xl font-black tracking-wider text-gold-gradient bg-[#0A0A0C] py-6 rounded-2xl border transition-all ${
            isActive
              ? 'border-[#38BDF8] shadow-[0_0_25px_rgba(212,175,55,0.25)]'
              : 'border-[#38BDF8]/25 shadow-inner'
          }`}
        >
          {minutes.toString().padStart(2, '0')}:{seconds.toString().padStart(2, '0')}
        </div>

        {/* Controls */}
        <div className="flex items-center justify-center gap-3">
          <button
            onClick={toggleTimer}
            className={`flex items-center gap-2 px-6 py-3 rounded-2xl font-bold text-sm transition-all cursor-pointer shadow-lg active:scale-95 ${
              isActive
                ? 'bg-rose-900/80 hover:bg-rose-800 text-rose-200 border border-rose-500/50'
                : 'btn-gold'
            }`}
          >
            {isActive ? (
              <>
                <Pause className="w-4 h-4" />
                <span>{isEn ? 'Pause' : 'إيقاف مؤقت'}</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current stroke-[1]" />
                <span>{isEn ? 'Start Focus' : 'بدء التركيز'}</span>
              </>
            )}
          </button>

          <button
            onClick={resetTimer}
            className="p-3 rounded-2xl marble-card hover:border-[#38BDF8]/50 text-slate-400 hover:text-slate-200 cursor-pointer active:scale-95 transition-all"
            title={isEn ? 'Reset Timer' : 'إعادة ضبط المؤقت'}
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

        {isActive && (
          <div className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-[#7DD3FC] animate-pulse">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isEn ? 'Focus Mode is guarded and active' : 'وضع التركيز محمي ونشط الآن'}</span>
          </div>
        )}

        {activeTask && !activeTask.completed && onMarkTaskComplete && (
          <button
            onClick={() => {
              playTaskCompleteSound();
              confetti({
                particleCount: 60,
                spread: 60,
                origin: { y: 0.7 },
                colors: ['#38BDF8', '#E0F2FE', '#0284C7'],
              });
              onMarkTaskComplete(activeTask.id);
              setIsActive(false);
              onClose();
            }}
            className="mt-4 w-full py-2.5 rounded-2xl bg-emerald-950/60 hover:bg-emerald-900/80 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-all"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{isEn ? 'Complete Task & Finish Session' : 'تم إنجاز المهمة وإنهاء الجلسة'}</span>
          </button>
        )}
      </div>
    </div>
  );
};
