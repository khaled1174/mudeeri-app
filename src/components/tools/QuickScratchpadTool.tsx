import React, { useState, useEffect } from 'react';
import { Bookmark, Trash2, Check } from 'lucide-react';
import { playClickSound } from '../../utils/soundEffects';

export const QuickScratchpadTool: React.FC = () => {
  const [note, setNote] = useState(() => {
    return localStorage.getItem('mudeeri_scratchpad') || '• فكرة شراكة جديدة مع موردين الرياض...\n• تجهيز عرض أسعار للمشروع القادم';
  });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    localStorage.setItem('mudeeri_scratchpad', note);
  }, [note]);

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setNote(e.target.value);
    setSaved(true);
    const timer = setTimeout(() => setSaved(false), 1200);
    return () => clearTimeout(timer);
  };

  const handleClear = () => {
    playClickSound();
    setNote('');
    setSaved(false);
  };

  return (
    <div className="marble-card rounded-3xl p-5 space-y-3 text-right border border-[#38BDF8]/25">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-[#0284C7] via-[#38BDF8] to-[#E0F2FE] text-[#050814] flex items-center justify-center font-bold">
            <Bookmark className="w-4 h-4 stroke-[2.2]" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#F8FAFC]">مسودة الأفكار الخاطفة</h3>
            <p className="text-[11px] text-slate-400">تدوين فوري يحفظ تلقائياً بدون تعقيد</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {saved && (
            <span className="text-[10px] text-emerald-400 font-bold flex items-center gap-1">
              <Check className="w-3 h-3" />
              <span>محفوظ</span>
            </span>
          )}
          <button
            onClick={handleClear}
            className="p-1.5 rounded-xl bg-[#050814] hover:bg-[#1E293B] text-slate-400 hover:text-rose-400 transition-colors cursor-pointer border border-[#38BDF8]/20"
            title="مسح المسودة"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <textarea
        rows={4}
        value={note}
        onChange={handleChange}
        placeholder="سجل أفكارك الخاطفة، أرقام هواتف، أو ملاحظات قبل أن تنساها..."
        className="w-full bg-[#050814] border border-[#38BDF8]/25 focus:border-[#38BDF8] rounded-2xl p-3 text-xs sm:text-sm text-[#F8FAFC] placeholder:text-slate-500 outline-none resize-none leading-relaxed"
      />
    </div>
  );
};
