import React, { useState } from 'react';
import { ArrowLeftRight, TrendingUp } from 'lucide-react';
import { playClickSound } from '../../utils/soundEffects';

const RATES_TO_SAR: Record<string, { label: string; rate: number }> = {
  SAR: { label: 'ريال سعودي (SAR)', rate: 1 },
  USD: { label: 'دولار أمريكي (USD)', rate: 3.75 },
  AED: { label: 'درهم إماراتي (AED)', rate: 1.021 },
  KWD: { label: 'دينار كويتي (KWD)', rate: 12.22 },
  EUR: { label: 'يورو (EUR)', rate: 4.05 },
};

export const CurrencyNetTool: React.FC = () => {
  const [amount, setAmount] = useState('1000');
  const [fromCurr, setFromCurr] = useState('USD');
  const [toCurr, setToCurr] = useState('SAR');
  const [marginPct, setMarginPct] = useState('20');

  const numAmount = Math.max(0, Number(amount) || 0);
  const inSar = numAmount * (RATES_TO_SAR[fromCurr]?.rate || 1);
  const converted = inSar / (RATES_TO_SAR[toCurr]?.rate || 1);

  const pct = Math.max(0, Math.min(100, Number(marginPct) || 0));
  const profitVal = (converted * pct) / 100;
  const netAfter = converted - profitVal;

  const handleSwap = () => {
    playClickSound();
    setFromCurr(toCurr);
    setToCurr(fromCurr);
  };

  return (
    <div className="bento-card rounded-3xl p-4 sm:p-5 space-y-3.5 text-start border border-sky-400/25">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-400 to-sky-500 text-slate-950 flex items-center justify-center font-bold shrink-0">
            <TrendingUp className="w-4 h-4 stroke-[2.3]" />
          </div>
          <div>
            <h3 className="text-sm font-black text-white">محول العملات وحاسبة الصافي</h3>
            <p className="text-[11px] text-slate-400">تحويل فوري للعملات الخليجية والدولية وحساب هامش العمولة</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <div>
          <label className="block text-[10px] font-bold text-slate-400 mb-1">المبلغ</label>
          <input
            type="number"
            min="0"
            dir="ltr"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full rounded-xl bg-[#040712] border border-white/15 focus:border-sky-400 px-3 py-2 text-xs font-mono text-white outline-none"
          />
        </div>

        <div>
          <label className="block text-[10px] font-bold text-slate-400 mb-1">من عملة</label>
          <select
            value={fromCurr}
            onChange={(e) => setFromCurr(e.target.value)}
            className="w-full rounded-xl bg-[#040712] border border-white/15 focus:border-sky-400 px-2.5 py-2 text-xs text-white outline-none"
          >
            {Object.entries(RATES_TO_SAR).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[10px] font-bold text-slate-400 mb-1">إلى عملة</label>
          <div className="flex items-center gap-1.5">
            <select
              value={toCurr}
              onChange={(e) => setToCurr(e.target.value)}
              className="flex-1 min-w-0 rounded-xl bg-[#040712] border border-white/15 focus:border-sky-400 px-2.5 py-2 text-xs text-white outline-none"
            >
              {Object.entries(RATES_TO_SAR).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleSwap}
              className="p-2 rounded-xl bg-sky-500/15 border border-sky-400/35 text-sky-300 hover:bg-sky-500/25 cursor-pointer shrink-0"
              title="تبديل العملات"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Result Showcase */}
      <div className="p-3 rounded-2xl bg-[#040712]/90 border border-sky-400/25 flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="text-[10px] text-slate-400 block">القيمة المحولة التقريبية</span>
          <span className="text-lg font-black text-accent-gradient" dir="ltr">
            {converted.toLocaleString('en-US', { maximumFractionDigits: 2 })} {toCurr}
          </span>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <div className="text-end">
            <span className="text-[10px] text-slate-400 block">نسبة الخصم/العمولة (%)</span>
            <input
              type="number"
              min="0"
              max="100"
              dir="ltr"
              value={marginPct}
              onChange={(e) => setMarginPct(e.target.value)}
              className="w-16 rounded-lg bg-slate-900 border border-white/15 px-2 py-1 text-xs font-mono text-white text-center outline-none"
            />
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-emerald-500/12 border border-emerald-400/30 text-end">
            <span className="text-[9px] text-emerald-300 block font-bold">الصافي بعد النسبة</span>
            <span className="text-xs font-black text-white font-mono" dir="ltr">
              {netAfter.toLocaleString('en-US', { maximumFractionDigits: 2 })} {toCurr}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
