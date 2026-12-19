import React, { useState } from 'react';
import { Percent } from 'lucide-react';

export const VatCalculatorTool: React.FC = () => {
  const [amount, setAmount] = useState<number>(1000);
  const [vatRate] = useState<number>(15); // 15% default in Saudi Arabia
  const [marginRate] = useState<number>(25); // 25% profit margin

  const vatAmount = (amount * vatRate) / 100;
  const totalWithVat = amount + vatAmount;
  const priceWithMargin = amount * (1 + marginRate / 100);

  return (
    <div className="marble-card rounded-3xl p-5 space-y-3 text-right border border-[#38BDF8]/25">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-[#0284C7] via-[#38BDF8] to-[#E0F2FE] text-[#050814] flex items-center justify-center font-bold">
            <Percent className="w-4 h-4 stroke-[2.2]" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#F8FAFC]">حاسبة الضريبة (15%) وهامش الربح</h3>
            <p className="text-[11px] text-slate-400">احسب ضريبة القيمة المضافة وهوامش عروض الأسعار فورياً</p>
          </div>
        </div>
      </div>

      {/* Input */}
      <div>
        <label className="text-[11px] text-slate-400 block mb-1">المبلغ الأساسي (ريال / $)</label>
        <input
          type="number"
          value={amount || ''}
          onChange={(e) => setAmount(parseFloat(e.target.value) || 0)}
          className="w-full marble-card border border-[#38BDF8]/25 rounded-xl p-2.5 text-sm font-bold text-[#F8FAFC] outline-none focus:border-[#38BDF8]"
          placeholder="أدخل المبلغ..."
        />
      </div>

      {/* Results Grid */}
      <div className="grid grid-cols-3 gap-2 pt-1">
        <div className="bg-[#050814] p-2.5 rounded-xl border border-[#38BDF8]/20 text-center">
          <span className="text-[10px] text-slate-400 block">الضريبة (15%)</span>
          <span className="text-sm font-bold text-[#7DD3FC] font-mono">
            {vatAmount.toLocaleString('en-US', { maximumFractionDigits: 2 })}
          </span>
        </div>

        <div className="bg-[#050814] p-2.5 rounded-xl border border-[#38BDF8]/20 text-center">
          <span className="text-[10px] text-slate-400 block">الإجمالي بالضريبة</span>
          <span className="text-sm font-bold text-emerald-400 font-mono">
            {totalWithVat.toLocaleString('en-US', { maximumFractionDigits: 2 })}
          </span>
        </div>

        <div className="bg-[#050814] p-2.5 rounded-xl border border-[#38BDF8]/20 text-center">
          <span className="text-[10px] text-slate-400 block">بهامش (25%)</span>
          <span className="text-sm font-bold text-slate-200 font-mono">
            {priceWithMargin.toLocaleString('en-US', { maximumFractionDigits: 2 })}
          </span>
        </div>
      </div>
    </div>
  );
};
