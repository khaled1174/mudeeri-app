import React, { useState, useEffect } from 'react';
import { DollarSign, Play, Square, Clock } from 'lucide-react';
import { playClickSound, playStreakSound } from '../../utils/soundEffects';

export const MeetingCostTool: React.FC = () => {
  const [attendees, setAttendees] = useState(5);
  const [avgHourlyRate, setAvgHourlyRate] = useState(150); // 150 SAR or USD per hour
  const [isRunning, setIsRunning] = useState(false);
  const [secondsElapsed, setSecondsElapsed] = useState(0);

  useEffect(() => {
    let timer: any;
    if (isRunning) {
      timer = setInterval(() => {
        setSecondsElapsed((prev) => prev + 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [isRunning]);

  // Cost per second = (attendees * hourlyRate) / 3600
  const costPerSecond = (attendees * avgHourlyRate) / 3600;
  const currentCost = costPerSecond * secondsElapsed;

  const handleToggle = () => {
    playClickSound();
    if (!isRunning) {
      setSecondsElapsed(0);
    } else {
      playStreakSound();
    }
    setIsRunning(!isRunning);
  };

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const s = secs % 60;
    return `${mins.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="marble-card rounded-3xl p-5 space-y-4 text-right border border-[#38BDF8]/25">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-[#0284C7] via-[#38BDF8] to-[#E0F2FE] text-[#050814] flex items-center justify-center font-bold">
            <DollarSign className="w-4 h-4 stroke-[2.2]" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#F8FAFC]">حاسبة تكلفة الاجتماع الحية</h3>
            <p className="text-[11px] text-slate-400">شاهد عداد تكلفة الاجتماع يحسب بالثانية لاختصار وقت الفريق</p>
          </div>
        </div>
      </div>

      {/* Inputs */}
      <div className="grid grid-cols-2 gap-3 bg-[#050814] p-3 rounded-2xl border border-[#38BDF8]/20">
        <div>
          <label className="text-[10px] text-slate-400 block mb-1">عدد الحاضرين</label>
          <input
            type="number"
            min={1}
            max={100}
            value={attendees}
            onChange={(e) => setAttendees(Math.max(1, parseInt(e.target.value) || 1))}
            disabled={isRunning}
            className="w-full marble-card border border-[#38BDF8]/25 focus:border-[#38BDF8] rounded-xl px-2.5 py-1.5 text-xs text-[#F8FAFC] font-bold outline-none"
          />
        </div>
        <div>
          <label className="text-[10px] text-slate-400 block mb-1">متوسط أجر الساعة للفرد ($)</label>
          <input
            type="number"
            min={10}
            max={5000}
            value={avgHourlyRate}
            onChange={(e) => setAvgHourlyRate(Math.max(1, parseInt(e.target.value) || 1))}
            disabled={isRunning}
            className="w-full marble-card border border-[#38BDF8]/25 focus:border-[#38BDF8] rounded-xl px-2.5 py-1.5 text-xs text-[#F8FAFC] font-bold outline-none"
          />
        </div>
      </div>

      {/* Live Cost Meter */}
      <div className="marble-card-gold rounded-2xl p-4 text-center border border-[#38BDF8]/35">
        <span className="text-[11px] text-slate-400 block mb-1">التكلفة الفعلية للاجتماع الآن</span>
        <div className="text-3xl font-extrabold text-gold-gradient font-mono tracking-tight my-1">
          ${currentCost.toFixed(2)}
        </div>
        <div className="flex items-center justify-center gap-2 text-xs text-slate-400 mt-2 font-mono">
          <Clock className="w-3.5 h-3.5 text-[#38BDF8]" />
          <span>المدة: {formatTime(secondsElapsed)}</span>
        </div>
      </div>

      {/* Toggle Button */}
      <button
        onClick={handleToggle}
        className={`w-full py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md ${
          isRunning
            ? 'bg-rose-900/80 hover:bg-rose-800 text-rose-200 border border-rose-500/50'
            : 'btn-gold'
        }`}
      >
        {isRunning ? (
          <>
            <Square className="w-4 h-4 fill-current" />
            <span>إنهاء الاجتماع وتثبيت التكلفة</span>
          </>
        ) : (
          <>
            <Play className="w-4 h-4 fill-current stroke-[1]" />
            <span>بدء احتساب تكلفة الاجتماع</span>
          </>
        )}
      </button>
    </div>
  );
};
