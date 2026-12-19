import React, { useState } from 'react';
import { Task, Goal, ManagerProfile } from '../types';
import { UserStats, evaluateAchievements } from '../utils/achievements';
import { AchievementsSection } from './AchievementsSection';
import { 
  BarChart3, 
  Award, 
  MessageCircle, 
  Copy, 
  Download, 
  Check 
} from 'lucide-react';
import { playClickSound } from '../utils/soundEffects';

import { SupportedLanguage } from '../utils/i18n';

interface ReportsTabProps {
  tasks: Task[];
  goals: Goal[];
  manager: ManagerProfile;
  stats: UserStats;
  currentLanguage?: SupportedLanguage;
  onBack?: () => void;
}

export const ReportsTab: React.FC<ReportsTabProps> = ({
  tasks,
  goals,
  manager,
  stats,
  currentLanguage = 'ar',
  onBack,
}) => {
  const isEn = currentLanguage !== 'ar';
  const [copied, setCopied] = useState(false);
  const achievements = evaluateAchievements(tasks, stats);

  const completedCount = tasks.filter((t) => t.completed).length;
  const totalCount = tasks.length;
  const completionRate = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const completedMinutes = tasks
    .filter((t) => t.completed)
    .reduce((sum, t) => sum + (t.estimatedMinutes || 30), 0);

  const todayStr = new Date().toLocaleDateString('ar-SA', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const generateReportText = () => {
    const completedTitles = tasks
      .filter((t) => t.completed)
      .map((t) => `  ✓ ${t.title}`)
      .join('\n');

    return isEn
      ? `*Executive Performance Report - Smart Business Manager*\n` +
        `Date: ${new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}\n` +
        `Platform: Smart Business Manager\n` +
        `Commitment Streak: ${stats.streak} days\n` +
        `--------------------------------\n` +
        `Agenda Completion Rate: ${completionRate}% (${completedCount} of ${totalCount} tasks)\n` +
        `Deep Work Hours: ${(completedMinutes / 60).toFixed(1)} hrs\n` +
        `Active Strategic Goals: ${goals.length}\n` +
        `--------------------------------\n` +
        `Key Completed Tasks Today:\n${completedTitles || '  No completed tasks yet'}\n\n` +
        `Executive Recommendation:\n"Finish critical priorities early to maximize daily output and peace of mind."\n\n` +
        `_Generated via Smart Business Manager_`
      : `*التقرير التنفيذي للأداء - تطبيق مدير أعمالي الذكي*\n` +
        `التاريخ: ${todayStr}\n` +
        `المنصة: تطبيق مدير أعمالي الذكي\n` +
        `سلسلة الالتزام: ${stats.streak} أيام متواصلة\n` +
        `--------------------------------\n` +
        `نسبة إنجاز الأجندة: ${completionRate}% (${completedCount} من أصل ${totalCount} مهام)\n` +
        `ساعات العمل المركزة: ${(completedMinutes / 60).toFixed(1)} ساعة\n` +
        `الأهداف الاستراتيجية النشطة: ${goals.length}\n` +
        `--------------------------------\n` +
        `أبرز المهام المنجزة اليوم:\n${completedTitles || '  لا توجد مهام مكتملة بعد'}\n\n` +
        `التوصية المقترحة:\n"احرص على إنهاء أولوياتك الحاسمة مبكراً لضمان أعلى مستويات الإنجاز والراحة."\n\n` +
        `_تم الإنشاء عبر تطبيق مدير أعمالي الذكي_`;
  };

  const handleShareWhatsApp = () => {
    playClickSound();
    const text = generateReportText();
    const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleCopyReport = () => {
    playClickSound();
    const text = generateReportText();
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleDownloadTxt = () => {
    playClickSound();
    const text = generateReportText();
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `تقرير_مدير_اعمالي_الذكي_${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4 pb-24 text-start">
      {/* Header & Back Button */}
      <div>
        {onBack && (
          <button
            onClick={onBack}
            className="text-xs text-[#7DD3FC] hover:text-[#BAE6FD] font-bold mb-1.5 flex items-center gap-1 cursor-pointer"
          >
            <span>{isEn ? '← Back to Dashboard' : '← الرجوع للرئيسية'}</span>
          </button>
        )}
        <h2 className="text-xl font-bold text-[#F8FAFC] flex items-center gap-2">
          <span>{isEn ? 'Executive Performance Report' : 'التقرير التنفيذي للأداء'}</span>
          <BarChart3 className="w-5 h-5 text-[#38BDF8]" />
        </h2>
        <p className="text-xs text-slate-400 mt-0.5">
          {isEn
            ? `Productivity & leadership metrics guided by ${manager.name}`
            : `تحليل إنتاجيتك وإنجازاتك بتوجيه من ${manager.name}`}
        </p>
      </div>

      {/* Main Performance Badge Card */}
      <div className="marble-card-gold rounded-3xl p-5 text-center relative overflow-hidden border border-[#38BDF8]/35 shadow-xl">
        <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-[#0284C7] via-[#38BDF8] to-[#E0F2FE] text-[#050814] flex items-center justify-center mx-auto mb-3 shadow-md">
          <Award className="w-6 h-6 stroke-[2.2]" />
        </div>

        <h3 className="text-lg font-bold text-[#F8FAFC]">
          {completionRate >= 80
            ? (isEn ? 'Exceptional Leadership Execution' : 'أداء قيادي استثنائي')
            : completionRate >= 50
            ? (isEn ? 'Solid & Steady Progress' : 'تقدم ممتاز ومستقر')
            : (isEn ? 'Kickoff & Focus Day' : 'يوم بداية وتركيز')}
        </h3>
        <p className="text-xs text-slate-300 mt-1 max-w-xs mx-auto leading-relaxed">
          {isEn ? (
            <>Completed <span className="text-[#7DD3FC] font-bold">{completedCount} of {totalCount} tasks</span> today.</>
          ) : (
            <>أنجزت <span className="text-[#7DD3FC] font-bold">{completedCount} من أصل {totalCount} مهام</span> اليوم.</>
          )}
        </p>

        {/* Stats Grid */}
        <div className="grid grid-cols-3 gap-2 mt-5 pt-4 border-t border-[#38BDF8]/20">
          <div className="bg-[#0F172A] p-2.5 rounded-xl border border-[#38BDF8]/20">
            <span className="text-xs text-slate-400 block">{isEn ? 'Completion' : 'نسبة الإنجاز'}</span>
            <span className="text-base font-bold text-[#7DD3FC]">{completionRate}%</span>
          </div>
          <div className="bg-[#0F172A] p-2.5 rounded-xl border border-[#38BDF8]/20">
            <span className="text-xs text-slate-400 block">{isEn ? 'Focus Time' : 'ساعات العمل'}</span>
            <span className="text-base font-bold text-slate-200">
              {(completedMinutes / 60).toFixed(1)} {isEn ? 'h' : 'س'}
            </span>
          </div>
          <div className="bg-[#0F172A] p-2.5 rounded-xl border border-[#38BDF8]/20">
            <span className="text-xs text-slate-400 block">{isEn ? 'Streak' : 'سلسلة الالتزام'}</span>
            <span className="text-base font-bold text-[#7DD3FC]">{stats.streak} {isEn ? 'days' : 'أيام'}</span>
          </div>
        </div>
      </div>

      {/* Export Actions Bar */}
      <div className="grid grid-cols-3 gap-2">
        {/* WhatsApp Share */}
        <button
          onClick={handleShareWhatsApp}
          className="marble-card hover:border-emerald-500/50 text-emerald-300 text-xs font-semibold py-3 px-2 rounded-2xl flex flex-col items-center justify-center gap-1 transition-all cursor-pointer"
          title={isEn ? "Share via WhatsApp" : "إرسال التقرير عبر واتساب"}
        >
          <MessageCircle className="w-5 h-5 text-emerald-400" />
          <span>{isEn ? 'WhatsApp' : 'واتساب'}</span>
        </button>

        {/* Copy Report */}
        <button
          onClick={handleCopyReport}
          className="marble-card hover:border-[#38BDF8]/50 text-slate-200 text-xs font-semibold py-3 px-2 rounded-2xl flex flex-col items-center justify-center gap-1 transition-all cursor-pointer"
          title={isEn ? "Copy Report Text" : "نسخ نص التقرير"}
        >
          {copied ? (
            <>
              <Check className="w-5 h-5 text-emerald-400" />
              <span className="text-emerald-400">{isEn ? 'Copied!' : 'تم النسخ!'}</span>
            </>
          ) : (
            <>
              <Copy className="w-5 h-5 text-[#38BDF8]" />
              <span>{isEn ? 'Copy' : 'نسخ التقرير'}</span>
            </>
          )}
        </button>

        {/* Download TXT */}
        <button
          onClick={handleDownloadTxt}
          className="marble-card hover:border-[#38BDF8]/50 text-slate-200 text-xs font-semibold py-3 px-2 rounded-2xl flex flex-col items-center justify-center gap-1 transition-all cursor-pointer"
          title={isEn ? "Download as Text File" : "تحميل كملف نصي"}
        >
          <Download className="w-5 h-5 text-[#7DD3FC]" />
          <span>{isEn ? 'Download' : 'تحميل الملف'}</span>
        </button>
      </div>

      {/* Manager's Advice */}
      <div className="marble-card rounded-2xl p-4 border border-[#38BDF8]/20">
        <div className="flex items-center gap-2 text-[#7DD3FC] text-xs font-bold mb-2">
          <span className="w-1.5 h-1.5 rounded-full bg-[#38BDF8]" />
          <span>{isEn ? `${manager.name}'s Recommendation for Tomorrow` : `توجيه ${manager.name} لجدول الغد`}</span>
        </div>
        <p className="text-xs text-slate-300 leading-relaxed">
          {isEn
            ? `"Based on your momentum today, start tomorrow by tackling your two most critical priorities in total focus before checking messages or calls. This doubles your cognitive impact."`
            : `"بناءً على وتيرة عملك اليوم، أقترح أن تبدأ يومك غداً في الصباح الباكر بإنهاء أهم مهمتين في هدوء تام قبل مراجعة الرسائل والمكالمات. هذا سيضاعف طاقتك الذهنية لباقي اليوم!"`}
        </p>
      </div>

      {/* Streaks & Achievements Section */}
      <AchievementsSection stats={stats} achievements={achievements} />
    </div>
  );
};
