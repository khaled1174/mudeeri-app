import React, { useState } from 'react';
import { Briefcase, Lightbulb, Layers, Globe, ArrowUpRight, Headphones } from 'lucide-react';
import { MeetingCostTool } from './tools/MeetingCostTool';
import { VatCalculatorTool } from './tools/VatCalculatorTool';
import { CurrencyNetTool } from './tools/CurrencyNetTool';
import { QuickScratchpadTool } from './tools/QuickScratchpadTool';
import { AmbientSoundTool } from './tools/AmbientSoundTool';
import { playClickSound } from '../utils/soundEffects';
import { SupportedLanguage } from '../utils/i18n';

type ToolCategory = 'all' | 'business' | 'ideas' | 'focus';

interface ToolsHubTabProps {
  currentLanguage?: SupportedLanguage;
}

export const ToolsHubTab: React.FC<ToolsHubTabProps> = ({ currentLanguage = 'ar' }) => {
  const isEn = currentLanguage !== 'ar';
  const [activeCategory, setActiveCategory] = useState<ToolCategory>('all');

  const categories = [
    { id: 'all' as ToolCategory, label: isEn ? 'All Executive Tools' : 'كافة الأدوات التنفيذية', icon: Layers },
    { id: 'business' as ToolCategory, label: isEn ? 'Finance & ROI' : 'المالية والاجتماعات 💼', icon: Briefcase },
    { id: 'ideas' as ToolCategory, label: isEn ? 'Executive Notes' : 'المفكرة السريعة 💡', icon: Lightbulb },
    { id: 'focus' as ToolCategory, label: isEn ? 'Focus Audio' : 'أصوات التركيز 🎧', icon: Headphones },
  ];

  return (
    <div className="space-y-4 pb-28 text-start">
      {/* Top Banner */}
      <div className="marble-card-accent relative overflow-hidden rounded-3xl p-4 sm:p-5">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-sky-400 via-blue-500 to-indigo-500 text-slate-950 flex items-center justify-center shadow-lg font-bold shrink-0">
            <Briefcase className="w-5 h-5 stroke-[2.2]" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
              <span>{isEn ? 'Executive Suite Tools' : 'الأدوات التنفيذية العملية'}</span>
              <span className="text-[10px] badge-accent font-bold px-2 py-0.5 rounded-full">
                PRO
              </span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {isEn
                ? 'High-impact business suite: Meeting ROI, Currency & Net Profit, VAT 15%, Quick Notes, Focus Audio.'
                : 'أدوات الأعمال التنفيذية: تكلفة الاجتماعات، محول العملات والصافي، ضريبة القيمة المضافة 15%، المفكرة، وأصوات التركيز.'}
            </p>
          </div>
        </div>
      </div>

      {/* Official Website Banner */}
      <a
        href="./landing.html"
        target="_blank"
        rel="noopener noreferrer"
        className="marble-card p-4 rounded-3xl flex items-center justify-between hover:border-sky-400/50 transition-all group cursor-pointer"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-sky-400 to-indigo-500 text-slate-950 flex items-center justify-center shrink-0">
            <Globe className="w-5 h-5 stroke-[2.2]" />
          </div>
          <div className="min-w-0">
            <h3 className="text-xs sm:text-sm font-bold text-white group-hover:text-sky-300 transition-colors flex items-center gap-1.5">
              <span>{isEn ? 'Official Portal & Downloads' : 'الموقع الرسمي وروابط التحميل'}</span>
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5 truncate">
              {isEn ? 'Android APK, Windows PC App, and web access' : 'نسخة الأندرويد، حزمة الكمبيوتر، وصفحة التعريف'}
            </p>
          </div>
        </div>
        <ArrowUpRight className="w-4 h-4 text-sky-400 shrink-0" />
      </a>

      {/* Categories Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar text-xs">
        {categories.map((cat) => {
          const isActive = activeCategory === cat.id;
          return (
            <button
              key={cat.id}
              onClick={() => {
                playClickSound();
                setActiveCategory(cat.id);
              }}
              className={`px-3.5 py-1.5 rounded-xl font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                isActive ? 'btn-accent' : 'marble-card text-slate-300 hover:text-sky-300'
              }`}
            >
              <span>{cat.label}</span>
            </button>
          );
        })}
      </div>

      {/* Essential Tools */}
      <div className="space-y-4">
        {(activeCategory === 'all' || activeCategory === 'business') && (
          <>
            <CurrencyNetTool />
            <MeetingCostTool />
            <VatCalculatorTool />
          </>
        )}

        {(activeCategory === 'all' || activeCategory === 'ideas') && <QuickScratchpadTool />}

        {(activeCategory === 'all' || activeCategory === 'focus') && <AmbientSoundTool />}
      </div>
    </div>
  );
};
