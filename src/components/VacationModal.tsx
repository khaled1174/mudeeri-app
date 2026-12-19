import React, { useState, useEffect } from 'react';
import { VacationConfig } from '../types';
import {
  Palmtree,
  X,
  Calendar,
  Check,
  Copy,
  ShieldCheck,
  Plane,
  Sparkles,
  Sun,
  BellOff,
  Briefcase,
} from 'lucide-react';
import { playClickSound, playTaskCompleteSound } from '../utils/soundEffects';
import confetti from 'canvas-confetti';
import { SupportedLanguage } from '../utils/i18n';
import { getTodayISO, formatArabicDate } from '../utils/dateUtils';

interface VacationModalProps {
  isOpen: boolean;
  vacationConfig: VacationConfig;
  currentLanguage?: SupportedLanguage;
  onClose: () => void;
  onUpdateVacation: (config: VacationConfig) => void;
}

export const VacationModal: React.FC<VacationModalProps> = ({
  isOpen,
  vacationConfig,
  currentLanguage = 'ar',
  onClose,
  onUpdateVacation,
}) => {
  const isEn = currentLanguage !== 'ar';
  const todayISO = getTodayISO();

  const [isActive, setIsActive] = useState(vacationConfig.isActive);
  const [startDate, setStartDate] = useState(vacationConfig.startDate || todayISO);
  const [endDate, setEndDate] = useState(vacationConfig.endDate || '');
  const [destination, setDestination] = useState(vacationConfig.destination || 'إجازة سنوية واستجمام');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setIsActive(vacationConfig.isActive);
    setStartDate(vacationConfig.startDate || todayISO);
    setEndDate(vacationConfig.endDate || '');
    setDestination(vacationConfig.destination || 'إجازة سنوية واستجمام');
  }, [vacationConfig, isOpen]);

  if (!isOpen) return null;

  const defaultAutoReply = isEn
    ? `Hello,\nThank you for reaching out. I am currently out of office on executive leave until ${
        endDate || 'further notice'
      }.\nDuring this time, non-critical matters are deferred, and my AI Executive Manager is logging urgent items.\nI will review and reply upon my return.\n\nBest regards.`
    : `السلام عليكم ورحمة الله،\nشكراً لتواصلكم. أنا حالياً في إجازة سنوية واستجمام حتى تاريخ ${
        endDate ? formatArabicDate(endDate) : 'إشعار آخر'
      }.\nخلال هذه الفترة تم تعليق المواعيد غير الطارئة، ويتولى مدير أعمالي الذكي حصر وتوثيق أي بنود عاجلة.\nسأقوم بالاطلاع على رسائلكم والرد عليها فور عودتي.\n\nمع خالص التقدير.`;

  const handleToggle = () => {
    playClickSound();
    const nextState = !isActive;
    setIsActive(nextState);
  };

  const handleSave = () => {
    playClickSound();
    const newConfig: VacationConfig = {
      isActive,
      startDate: isActive ? startDate : undefined,
      endDate: isActive ? endDate : undefined,
      destination: isActive ? destination : undefined,
      autoReplyMessage: defaultAutoReply,
      delegateTasksToManager: true,
    };

    onUpdateVacation(newConfig);

    if (isActive) {
      playTaskCompleteSound();
      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.7 },
        colors: ['#38BDF8', '#10B981', '#E0F2FE'],
      });
    }

    onClose();
  };

  const handleCopyAutoReply = () => {
    playClickSound();
    navigator.clipboard.writeText(defaultAutoReply);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4 transition-all">
      <div className="marble-card border border-[#38BDF8]/35 rounded-t-3xl sm:rounded-3xl w-full max-w-md p-5 max-h-[90vh] overflow-y-auto shadow-2xl text-start">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-[#38BDF8]/20">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#0284C7] via-[#38BDF8] to-[#E0F2FE] text-[#050814] flex items-center justify-center font-bold text-lg shadow-md">
              <Palmtree className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#F8FAFC] flex items-center gap-2">
                <span>{isEn ? 'Executive Vacation Mode' : 'وضع الإجازة التنفيذي'}</span>
                {isActive && (
                  <span className="text-[10px] bg-emerald-500/20 text-emerald-300 font-bold px-2 py-0.5 rounded-full border border-emerald-500/30">
                    {isEn ? 'Active' : 'مفعّل حالياً'}
                  </span>
                )}
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {isEn
                  ? 'Pause work pressure; your AI Manager guards your time'
                  : 'علّق ضغوط العمل واستمتع براحتك بينما يدير الذكاء الاصطناعي الأجندة'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-[#7DD3FC] p-1.5 rounded-xl hover:bg-[#1E293B] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Vacation Active Toggle Hero Card */}
        <div className="mt-4 p-4 rounded-2xl bg-[#0F172A] border border-[#38BDF8]/30 flex items-center justify-between gap-3 shadow-md">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${
                isActive ? 'bg-emerald-500/20 text-emerald-400' : 'bg-[#1D1D24] text-slate-500'
              }`}
            >
              <Sun className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs sm:text-sm font-bold text-[#F8FAFC]">
                {isEn ? 'Activate Vacation Mode' : 'تفعيل وضع الإجازة'}
              </h4>
              <p className="text-[10px] text-slate-400 mt-0.5">
                {isActive
                  ? isEn
                    ? 'Vacation is active. AI Manager is protecting your time.'
                    : 'الإجازة مفعلة، المدير الذكي يعلق الإشعارات ويحفظ وقتك.'
                  : isEn
                  ? 'Switch on to take a break from work and meetings.'
                  : 'قم بالتفعيل لتعليق ضغوط العمل وتأجيل المواعيد غير العاجلة.'}
              </p>
            </div>
          </div>

          {/* Toggle Switch */}
          <button
            onClick={handleToggle}
            className={`w-14 h-8 rounded-full transition-colors p-1 cursor-pointer relative flex items-center ${
              isActive ? 'bg-[#38BDF8]' : 'bg-[#252530]'
            }`}
          >
            <div
              className={`w-6 h-6 rounded-full bg-[#050814] shadow-md transition-transform duration-200 ${
                isActive ? 'translate-x-6 rtl:-translate-x-6' : 'translate-x-0'
              } flex items-center justify-center text-[10px]`}
            >
              {isActive ? '🌴' : '💼'}
            </div>
          </button>
        </div>

        {/* Options when active */}
        {isActive && (
          <div className="mt-4 space-y-3.5">
            {/* Vacation Dates */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-[#38BDF8]" />
                  <span>{isEn ? 'Start Date' : 'تاريخ البداية'}</span>
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full marble-card border border-[#38BDF8]/25 focus:border-[#38BDF8] rounded-xl p-2.5 text-xs text-[#F8FAFC] outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1 flex items-center gap-1">
                  <Plane className="w-3.5 h-3.5 text-[#38BDF8]" />
                  <span>{isEn ? 'Return Date' : 'تاريخ العودة'}</span>
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full marble-card border border-[#38BDF8]/25 focus:border-[#38BDF8] rounded-xl p-2.5 text-xs text-[#F8FAFC] outline-none"
                />
              </div>
            </div>

            {/* Vacation Purpose */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                {isEn ? 'Vacation Label or Destination' : 'مسمى أو وجهة الإجازة'}
              </label>
              <input
                type="text"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder={isEn ? 'e.g., Annual Family Leave' : 'مثال: إجازة سنوية / رحلة استجمام'}
                className="w-full marble-card border border-[#38BDF8]/25 focus:border-[#38BDF8] rounded-xl p-2.5 text-xs text-[#F8FAFC] outline-none"
              />
            </div>

            {/* AI Gatekeeper Perks */}
            <div className="p-3 rounded-2xl bg-[#111116] border border-[#38BDF8]/20 space-y-2 text-[11px] text-slate-300">
              <div className="flex items-center gap-2 text-[#7DD3FC] font-bold">
                <ShieldCheck className="w-4 h-4 text-[#38BDF8]" />
                <span>{isEn ? 'AI Manager Protection Active' : 'حماية المدير الذكي لأوقات راحتك'}</span>
              </div>
              <div className="flex items-start gap-2 text-slate-400">
                <BellOff className="w-3.5 h-3.5 mt-0.5 text-[#38BDF8] shrink-0" />
                <span>
                  {isEn
                    ? 'Non-critical notifications and daily pressure are suspended.'
                    : 'تعليق المهام اليومية غير الحرجة والتنبيهات المزعجة.'}
                </span>
              </div>
              <div className="flex items-start gap-2 text-slate-400">
                <Briefcase className="w-3.5 h-3.5 mt-0.5 text-[#38BDF8] shrink-0" />
                <span>
                  {isEn
                    ? 'Incoming appointment requests will be suggested after your return date.'
                    : 'أي موعد جديد يطلبه الذكاء الاصطناعي سيقترح جدولته بعد تاريخ عودتك.'}
                </span>
              </div>
            </div>

            {/* Auto-Responder Email / Message Template */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-slate-300">
                  {isEn ? 'Out-of-Office Auto Reply (Ready to share)' : 'رسالة الرد التلقائي خارج المكتب'}
                </label>
                <button
                  onClick={handleCopyAutoReply}
                  className="text-[10px] text-[#7DD3FC] hover:text-[#BAE6FD] flex items-center gap-1 cursor-pointer"
                >
                  {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  <span>{copied ? (isEn ? 'Copied!' : 'تم النسخ!') : isEn ? 'Copy' : 'نسخ الرسالة'}</span>
                </button>
              </div>
              <div className="p-3 rounded-xl bg-[#0A0A0E] border border-white/10 text-[11px] text-slate-300 whitespace-pre-line leading-relaxed font-mono">
                {defaultAutoReply}
              </div>
            </div>
          </div>
        )}

        {/* Save / Apply Button */}
        <button
          onClick={handleSave}
          className="w-full btn-gold py-3 rounded-xl text-xs sm:text-sm active:scale-98 transition-all cursor-pointer flex items-center justify-center gap-2 mt-5 shadow-lg"
        >
          <Check className="w-4 h-4 stroke-[3]" />
          <span>
            {isActive
              ? isEn
                ? 'Save & Confirm Vacation Mode'
                : 'حفظ وتفعيل وضع الإجازة 🌴'
              : isEn
              ? 'Save Settings (Work Mode Active)'
              : 'حفظ الإعدادات (الاستمرار في وضع العمل)'}
          </span>
        </button>
      </div>
    </div>
  );
};
