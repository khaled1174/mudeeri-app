import React, { useState, useEffect } from 'react';
import { Task, ManagerProfile, VacationConfig } from '../types';
import { UserStats } from '../utils/achievements';
import {
  CheckCircle2,
  Plus,
  Flame,
  Calendar,
  Mail,
  MessageCircle,
  Target,
  BarChart3,
  Briefcase,
  Users,
  Mic,
  Sparkles,
  Play,
  Trash2,
  ArrowUpLeft,
  ArrowUpRight,
  FileText,
  Palmtree,
  Clock,
  Timer,
} from 'lucide-react';
import { playClickSound, playTaskCompleteSound } from '../utils/soundEffects';
import { SupportedLanguage } from '../utils/i18n';
import { getTodayISO, parseMultipleTasksFromSpeech } from '../utils/dateUtils';
import { loadConnectedAccounts } from '../utils/integrations';
import confetti from 'canvas-confetti';

interface DashboardTabProps {
  tasks: Task[];
  manager: ManagerProfile;
  stats?: UserStats;
  vacationConfig?: VacationConfig;
  currentLanguage?: SupportedLanguage;
  isMobileFrame?: boolean;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
  onQuickAddTask?: (task: Task) => void;
  onFocusTask?: (task: Task) => void;
  onOpenAddTask: () => void;
  onGoToChat: () => void;
  onGoToTasks?: () => void;
  onGoToTools?: () => void;
  onGoToEmail?: () => void;
  onGoToGoals?: () => void;
  onGoToMeetings?: () => void;
  onGoToCalendar?: () => void;
  onGoToReports?: () => void;
  onOpenFocusModal?: () => void;
  onOpenVoiceModal?: () => void;
  onOpenMeetingModal?: () => void;
  onOpenVacationModal?: () => void;
}

export const DashboardTab: React.FC<DashboardTabProps> = ({
  tasks,
  manager,
  stats,
  vacationConfig,
  currentLanguage = 'ar',
  onToggleTask,
  onDeleteTask,
  onQuickAddTask,
  onFocusTask,
  onOpenAddTask,
  onGoToChat,
  onGoToTasks,
  onGoToTools,
  onGoToEmail,
  onGoToGoals,
  onGoToMeetings,
  onGoToCalendar,
  onGoToReports,
  onOpenFocusModal,
  onOpenVoiceModal,
  onOpenMeetingModal,
  onOpenVacationModal,
}) => {
  const isEn = currentLanguage !== 'ar';
  const [quickTitle, setQuickTitle] = useState('');
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  const connected = loadConnectedAccounts();

  const pendingTasks = tasks.filter((t) => !t.completed);
  const completedCount = tasks.filter((t) => t.completed).length;
  const totalCount = tasks.length;
  const progressPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const urgentTask =
    pendingTasks.find((t) => t.priority === 'urgent') ||
    pendingTasks.find((t) => t.priority === 'high') ||
    pendingTasks[0];

  const greetingHour = now.getHours();
  const timeGreeting = isEn
    ? greetingHour < 12
      ? 'Good Morning'
      : greetingHour < 17
      ? 'Good Afternoon'
      : 'Good Evening'
    : greetingHour < 12
    ? 'صباح الإنجاز'
    : greetingHour < 17
    ? 'طاب يومك'
    : 'مساء التخطيط';

  const executiveName = manager.userName || (isEn ? 'Executive' : 'يا قائد');
  const liveClockStr = now.toLocaleTimeString(isEn ? 'en-US' : 'ar-SA', {
    hour: '2-digit',
    minute: '2-digit',
  });

  // Compute live countdown to the nearest upcoming task today
  const todayISO = getTodayISO();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const nextTimedToday = pendingTasks
    .filter((t) => (!t.date || t.date === todayISO) && /^\d{1,2}:\d{2}$/.test(t.time || ''))
    .map((t) => {
      const [h, m] = (t.time || '00:00').split(':').map(Number);
      return { task: t, totalMins: h * 60 + m };
    })
    .filter((item) => item.totalMins >= nowMinutes)
    .sort((a, b) => a.totalMins - b.totalMins)[0];

  const countdownLabel = (() => {
    if (!nextTimedToday) return null;
    const diff = nextTimedToday.totalMins - nowMinutes;
    if (diff === 0) return isEn ? 'Starting now' : 'الآن';
    const hrs = Math.floor(diff / 60);
    const mins = diff % 60;
    if (isEn) return hrs > 0 ? `in ${hrs}h ${mins}m` : `in ${mins}m`;
    return hrs > 0 ? `خلال ${hrs} س ${mins} د` : `خلال ${mins} د`;
  })();

  const handleQuickAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim() || !onQuickAddTask) return;
    playTaskCompleteSound();

    const parsedItems = parseMultipleTasksFromSpeech(quickTitle.trim());
    parsedItems.forEach((parsed, idx) => {
      onQuickAddTask({
        id: `task-quick-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
        title: parsed.cleanTitle || quickTitle.trim(),
        priority: parsed.priority || 'medium',
        category: parsed.isMeeting ? 'meeting' : 'work',
        date: parsed.dateISO,
        time: parsed.time,
        completed: false,
        estimatedMinutes: parsed.isMeeting ? 45 : 30,
      });
    });

    confetti({
      particleCount: 28,
      spread: 50,
      origin: { y: 0.35 },
      colors: ['#38BDF8', '#6366F1', '#22D3EE'],
    });
    setQuickTitle('');
  };

  // Architectural Bento Ring Geometry
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progressPercent / 100) * circumference;

  const DirectionArrow = isEn ? ArrowUpRight : ArrowUpLeft;

  const bentoWorkspaces = [
    {
      id: 'tasks',
      title: isEn ? 'Smart Agenda' : 'الأجندة والمهام',
      desc: isEn ? `${pendingTasks.length} active` : `${pendingTasks.length} قيد التنفيذ`,
      badgeColor: 'from-sky-400 to-blue-500',
      icon: CheckCircle2,
      onClick: onGoToTasks,
    },
    {
      id: 'calendar',
      title: isEn ? 'Calendar' : 'التقويم السنوي',
      desc: isEn ? 'Schedule grid' : 'جدول الأيام',
      badgeColor: 'from-indigo-400 to-violet-500',
      icon: Calendar,
      onClick: onGoToCalendar,
    },
    {
      id: 'meetings',
      title: isEn ? 'Meetings Hub' : 'الاجتماعات',
      desc: isEn ? 'Briefings & sync' : 'إدارة اللقاءات',
      badgeColor: 'from-cyan-400 to-teal-500',
      icon: Users,
      onClick: onGoToMeetings,
    },
    {
      id: 'notes',
      title: isEn ? 'Notes → Tasks' : 'محول المحاضر',
      desc: isEn ? 'AI extraction' : 'تحليل ذكي',
      badgeColor: 'from-blue-400 to-indigo-500',
      icon: FileText,
      onClick: onOpenMeetingModal,
    },
    {
      id: 'goals',
      title: isEn ? 'Goals & OKRs' : 'الأهداف',
      desc: isEn ? 'Strategic track' : 'بوصلة النمو',
      badgeColor: 'from-emerald-400 to-teal-500',
      icon: Target,
      onClick: onGoToGoals,
    },
    {
      id: 'reports',
      title: isEn ? 'Reports & Tools' : 'التقارير',
      desc: isEn ? 'KPI analytics' : 'تحليل الأداء',
      badgeColor: 'from-sky-400 to-cyan-500',
      icon: BarChart3,
      onClick: onGoToReports,
    },
  ].filter((w) => typeof w.onClick === 'function');

  return (
    <div className="space-y-4 pb-28 md:pb-10 text-start animate-fadeIn">
      {/* Vacation Guard Pill */}
      {vacationConfig?.isActive && (
        <div className="p-3 rounded-2xl bg-emerald-500/12 border border-emerald-400/35 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Palmtree className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="text-xs font-bold text-emerald-100 truncate">
              {isEn ? 'Vacation Mode Active — Non-urgent alerts paused' : 'وضع الإجازة مفعّل — جدولك محمي'}
            </span>
          </div>
          {onOpenVacationModal && (
            <button
              onClick={onOpenVacationModal}
              className="text-[11px] font-bold text-emerald-300 bg-emerald-950/60 border border-emerald-400/30 px-2.5 py-1 rounded-xl cursor-pointer shrink-0"
            >
              {isEn ? 'Manage' : 'تعديل'}
            </button>
          )}
        </div>
      )}

      {/* BENTO ROW 1: Hero Voice Studio + Omni-Command Input */}
      <div className="bento-card-hero rounded-[28px] p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-sky-400/15 border border-sky-400/30 text-[10px] font-bold text-sky-300">
                <Clock className="w-3 h-3" />
                <span>{liveClockStr}</span>
                <span>•</span>
                <span>{timeGreeting}</span>
              </div>
              {nextTimedToday && countdownLabel && (
                <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/35 text-[10px] font-bold text-amber-300 max-w-full">
                  <Timer className="w-3 h-3 shrink-0" />
                  <span className="truncate">
                    {countdownLabel}: {nextTimedToday.task.title}
                  </span>
                </div>
              )}
            </div>
            <h2 className="text-lg sm:text-2xl font-black text-white leading-tight truncate">
              {isEn ? `Welcome back, ${executiveName}` : `أهلاً ${executiveName}، مركز القيادة جاهز`}
            </h2>
          </div>

          {/* Mini Animated Siri Voice Orb Launcher */}
          {onOpenVoiceModal && (
            <button
              onClick={() => {
                playClickSound();
                onOpenVoiceModal();
              }}
              className="relative w-14 h-14 sm:w-16 sm:h-16 rounded-full flex items-center justify-center shrink-0 cursor-pointer group active:scale-95 transition-transform"
              title={isEn ? 'Talk to Siri AI Voice' : 'تحدث بالصوت (دائرة سيري)'}
            >
              <span className="absolute inset-0 rounded-full bg-gradient-to-tr from-sky-400 via-indigo-500 to-cyan-300 opacity-75 blur-[6px] group-hover:opacity-100 animate-pulse" />
              <span className="relative w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-gradient-to-tr from-sky-400 via-blue-500 to-indigo-500 border border-white/40 flex flex-col items-center justify-center text-slate-950 shadow-xl">
                <Mic className="w-5 h-5 stroke-[2.4]" />
                <span className="text-[8px] font-black leading-none mt-0.5">
                  {isEn ? 'SIRI' : 'تحدث'}
                </span>
              </span>
            </button>
          )}
        </div>

        {/* Omni-Command Instant Add Input */}
        <form onSubmit={handleQuickAddSubmit} className="flex items-center gap-2">
          <div className="flex-1 flex items-center gap-2 rounded-2xl bg-[#050814]/80 border border-white/12 focus-within:border-sky-400 px-3 py-1.5 transition-colors">
            <Sparkles className="w-4 h-4 text-sky-400 shrink-0" />
            <input
              type="text"
              value={quickTitle}
              onChange={(e) => setQuickTitle(e.target.value)}
              placeholder={
                isEn
                  ? 'Quick schedule: e.g. Call Fahad tomorrow 3 PM...'
                  : 'اكتب موعدك أو مهمتك هنا (مثلاً: اجتماع غداً الساعة 3 العصر)...'
              }
              className="flex-1 min-w-0 bg-transparent py-1.5 text-xs sm:text-sm text-white placeholder-slate-400 outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={!quickTitle.trim()}
            className="btn-accent disabled:opacity-40 px-3.5 py-2.5 rounded-2xl text-xs font-black flex items-center gap-1 cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span className="hidden xs:inline">{isEn ? 'Add' : 'جدولة'}</span>
          </button>
        </form>

        {/* Direct Quick Scenario Pills */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-0.5">
          {onGoToEmail && (
            <button
              onClick={() => {
                playClickSound();
                onGoToEmail();
              }}
              className="px-3 py-1.5 rounded-xl bg-emerald-500/12 border border-emerald-400/30 text-emerald-300 text-[11px] font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer hover:bg-emerald-500/20"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>{isEn ? 'Manager Msg / Trip Auto-Reply' : 'جتك رسالة أو رايح مكان؟'}</span>
            </button>
          )}
          <button
            onClick={() => {
              playClickSound();
              onGoToChat();
            }}
            className="px-3 py-1.5 rounded-xl bg-sky-500/12 border border-sky-400/30 text-sky-200 text-[11px] font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer hover:bg-sky-500/20"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isEn ? 'AI Chat Assistant' : 'دردشة المدير الذكي'}</span>
          </button>
          <button
            onClick={() => {
              playClickSound();
              onOpenAddTask();
            }}
            className="px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-slate-300 text-[11px] font-bold flex items-center gap-1 whitespace-nowrap cursor-pointer hover:border-sky-400/40"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isEn ? 'Detailed Task' : 'مهمة تفصيلية'}</span>
          </button>
        </div>
      </div>

      {/* BENTO ROW 2: Asymmetric Executive Radar (Comms Hub + Live Progress Ring) */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
        {/* Card A: Comms & Priority Radar (7 cols) */}
        <div className="md:col-span-7 bento-card rounded-[26px] p-4 flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-[10px] font-bold text-sky-400 uppercase tracking-wider">
                {isEn ? 'Communications & Next Focus' : 'مركز الربط والأولوية القادمة'}
              </span>
              <h3 className="text-sm sm:text-base font-black text-white mt-0.5">
                {isEn ? 'Gmail, Email & WhatsApp Sync' : 'ربط Gmail والبريد وواتساب'}
              </h3>
            </div>
            {onGoToEmail && (
              <button
                onClick={() => {
                  playClickSound();
                  onGoToEmail();
                }}
                className="px-2.5 py-1.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/35 text-sky-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>{isEn ? 'Open Hub' : 'فتح المركز'}</span>
                <DirectionArrow className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* Connection Status Strip */}
          <div className="flex flex-wrap gap-2">
            <span
              className={`text-[11px] px-2.5 py-1 rounded-xl border font-semibold ${
                connected.gmailConnected
                  ? 'bg-emerald-500/12 border-emerald-400/35 text-emerald-300'
                  : 'bg-slate-950/70 border-white/10 text-slate-400'
              }`}
            >
              ● Gmail: {connected.gmailConnected ? connected.gmailEmail : isEn ? 'Ready to link' : 'جاهز للربط'}
            </span>
            <span
              className={`text-[11px] px-2.5 py-1 rounded-xl border font-semibold ${
                connected.whatsappConnected
                  ? 'bg-emerald-500/12 border-emerald-400/35 text-emerald-300'
                  : 'bg-slate-950/70 border-white/10 text-slate-400'
              }`}
            >
              ● WhatsApp: {connected.whatsappConnected ? connected.whatsappNumber : isEn ? 'Ready to link' : 'جاهز للربط'}
            </span>
          </div>

          {/* Urgent Task Focus Card Inside Radar */}
          <div className="p-3 rounded-2xl bg-[#050814]/80 border border-white/10 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[10px] text-slate-400 font-bold">
                {urgentTask
                  ? isEn
                    ? '🔥 Top Priority Now'
                    : '🔥 الأولوية التنفيذية الحالية'
                  : isEn
                  ? '✨ Clear Schedule'
                  : '✨ الأجندة خالية حالياً'}
              </div>
              <div className="text-xs font-bold text-white truncate mt-0.5">
                {urgentTask
                  ? `${urgentTask.title} (${urgentTask.time || 'الآن'})`
                  : isEn
                  ? 'No pending tasks — add or dictate one anytime'
                  : 'لا توجد التزامات معلقة — أضف مهمتك الأولى متى شئت'}
              </div>
            </div>
            {urgentTask && onFocusTask ? (
              <button
                onClick={() => {
                  playClickSound();
                  onFocusTask(urgentTask);
                }}
                className="btn-accent px-2.5 py-1.5 rounded-xl text-[11px] flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Play className="w-3 h-3 fill-current" />
                <span>{isEn ? 'Focus' : 'تركيز'}</span>
              </button>
            ) : (
              onOpenAddTask && (
                <button
                  onClick={() => {
                    playClickSound();
                    onOpenAddTask();
                  }}
                  className="px-2.5 py-1.5 rounded-xl bg-white/8 hover:bg-white/15 border border-white/12 text-sky-300 text-[11px] font-bold cursor-pointer shrink-0"
                >
                  {isEn ? '+ New' : '+ إضافة'}
                </button>
              )
            )}
          </div>
        </div>

        {/* Card B: Daily Momentum Ring & Quick Focus (5 cols) */}
        <div className="md:col-span-5 bento-card rounded-[26px] p-4 flex items-center justify-between gap-3">
          <div className="space-y-2.5 min-w-0">
            <div>
              <span className="text-[10px] font-bold text-indigo-300 uppercase tracking-wider">
                {isEn ? 'Daily Momentum' : 'مؤشر الإنجاز اليومي'}
              </span>
              <div className="text-xl font-black text-white mt-0.5">
                {completedCount} <span className="text-xs font-bold text-slate-400">/ {totalCount}</span>
              </div>
              <p className="text-[11px] text-slate-400">
                {isEn ? `${pendingTasks.length} pending tasks` : `${pendingTasks.length} مهام متبقية`}
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {onOpenFocusModal && (
                <button
                  onClick={() => {
                    playClickSound();
                    onOpenFocusModal();
                  }}
                  className="px-2.5 py-1.5 rounded-xl bg-sky-500/15 border border-sky-400/30 text-sky-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer hover:bg-sky-500/25"
                >
                  <Flame className="w-3.5 h-3.5 text-sky-400" />
                  <span>{isEn ? 'Deep Focus' : 'جلسة تركيز'}</span>
                </button>
              )}
              {onGoToTools && (
                <button
                  onClick={() => {
                    playClickSound();
                    onGoToTools();
                  }}
                  className="px-2.5 py-1.5 rounded-xl bg-white/5 border border-white/10 text-slate-300 text-[11px] font-bold flex items-center gap-1 cursor-pointer hover:border-sky-400/40"
                >
                  <Briefcase className="w-3.5 h-3.5 text-indigo-300" />
                  <span>{isEn ? '5 Pro Tools' : '5 أدوات'}</span>
                </button>
              )}
            </div>
          </div>

          {/* Crisp SVG Completion Ring */}
          <div className="relative w-20 h-20 flex items-center justify-center shrink-0">
            <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80">
              <circle
                cx="40"
                cy="40"
                r={radius}
                stroke="rgba(148, 163, 184, 0.14)"
                strokeWidth="7"
                fill="none"
              />
              <circle
                cx="40"
                cy="40"
                r={radius}
                stroke="url(#bentoRingGrad)"
                strokeWidth="7"
                strokeLinecap="round"
                fill="none"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-700"
              />
              <defs>
                <linearGradient id="bentoRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#38BDF8" />
                  <stop offset="100%" stopColor="#818CF8" />
                </linearGradient>
              </defs>
            </svg>
            <span className="absolute text-sm font-black text-white">{progressPercent}%</span>
          </div>
        </div>
      </div>

      {/* BENTO ROW 2.5: Compact 3-Metric Executive Telemetry Strip */}
      <div className="grid grid-cols-3 gap-2">
        <div className="bento-card rounded-2xl p-2.5 sm:p-3 flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center shrink-0">
            <Flame className="w-4 h-4 text-amber-300" />
          </div>
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-black text-white truncate">
              {stats?.streak ?? 0} {isEn ? 'Days' : 'أيام'}
            </div>
            <div className="text-[10px] text-slate-400 font-semibold truncate">
              {isEn ? 'Streak' : 'سلسلة الإنجاز'}
            </div>
          </div>
        </div>

        <div className="bento-card rounded-2xl p-2.5 sm:p-3 flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-sky-500/15 border border-sky-400/30 flex items-center justify-center shrink-0">
            <Timer className="w-4 h-4 text-sky-300" />
          </div>
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-black text-white truncate">
              {stats?.completedFocusSessions ?? 0} {isEn ? 'Runs' : 'جلسات'}
            </div>
            <div className="text-[10px] text-slate-400 font-semibold truncate">
              {isEn ? 'Deep Focus' : 'جلسات التركيز'}
            </div>
          </div>
        </div>

        <div className="bento-card rounded-2xl p-2.5 sm:p-3 flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-indigo-500/15 border border-indigo-400/30 flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4 text-indigo-300" />
          </div>
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-black text-white truncate">
              {stats?.meetingMinutesProcessed ?? 0} {isEn ? 'Min' : 'دقيقة'}
            </div>
            <div className="text-[10px] text-slate-400 font-semibold truncate">
              {isEn ? 'Briefed' : 'دقائق التنظيم'}
            </div>
          </div>
        </div>
      </div>

      {/* BENTO ROW 3: Workspaces Bento Grid (2-column sleek horizontal strips instead of old uniform icon squares) */}
      <div>
        <div className="flex items-center justify-between px-1 mb-2">
          <h3 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider">
            {isEn ? 'Executive Workspaces' : 'أقسام ومساحات الإدارة'}
          </h3>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5">
          {bentoWorkspaces.map((ws) => {
            const Icon = ws.icon;
            return (
              <button
                key={ws.id}
                onClick={() => {
                  playClickSound();
                  ws.onClick?.();
                }}
                className="bento-card hover:border-sky-400/45 rounded-2xl p-3 flex items-center justify-between gap-2 text-start transition-all cursor-pointer active:scale-[0.98] group"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl bg-gradient-to-tr ${ws.badgeColor} text-slate-950 flex items-center justify-center shrink-0 shadow-md`}
                  >
                    <Icon className="w-4 h-4 stroke-[2.3]" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-black text-white truncate group-hover:text-sky-300 transition-colors">
                      {ws.title}
                    </div>
                    <div className="text-[10px] text-slate-400 truncate">{ws.desc}</div>
                  </div>
                </div>
                <DirectionArrow className="w-3.5 h-3.5 text-slate-500 group-hover:text-sky-300 shrink-0 transition-colors" />
              </button>
            );
          })}
        </div>
      </div>

      {/* BENTO ROW 4: Compact Live Agenda Checklist */}
      <div className="bento-card rounded-[26px] p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs sm:text-sm font-black text-white flex items-center gap-2">
            <span>{isEn ? 'Quick Agenda Snapshot' : 'نظرة سريعة على الأجندة'}</span>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-300 border border-sky-400/25 font-bold">
              {pendingTasks.length}
            </span>
          </h3>
          {onGoToTasks && (
            <button
              onClick={() => {
                playClickSound();
                onGoToTasks();
              }}
              className="text-[11px] font-bold text-sky-300 hover:text-sky-200 cursor-pointer"
            >
              {isEn ? 'View all →' : 'عرض الكل ←'}
            </button>
          )}
        </div>

        {tasks.length === 0 ? (
          <div className="py-5 text-center space-y-2">
            <p className="text-xs text-slate-400">
              {isEn
                ? 'Your agenda starts clean. Type a task above or speak to your AI Assistant.'
                : 'جدولك يبدأ فارغاً ونظيفاً — اكتب مهمتك في الأعلى أو اضغط على زر التحدث الصوتي.'}
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {tasks.slice(0, 4).map((task) => (
              <div
                key={task.id}
                className={`p-2.5 rounded-2xl border flex items-center justify-between gap-2 transition-all ${
                  task.completed
                    ? 'bg-slate-950/40 border-white/5 opacity-60'
                    : 'bg-[#050814]/75 border-white/10 hover:border-sky-400/35'
                }`}
              >
                <button
                  onClick={() => {
                    if (!task.completed) playTaskCompleteSound();
                    else playClickSound();
                    onToggleTask(task.id);
                  }}
                  className="flex items-center gap-2.5 min-w-0 flex-1 text-start cursor-pointer"
                >
                  <span
                    className={`w-5 h-5 rounded-lg border flex items-center justify-center shrink-0 ${
                      task.completed
                        ? 'bg-emerald-500 border-emerald-400 text-slate-950'
                        : 'border-sky-400/50 text-transparent hover:border-sky-400'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  </span>
                  <div className="min-w-0">
                    <div
                      className={`text-xs font-bold truncate ${
                        task.completed ? 'line-through text-slate-500' : 'text-white'
                      }`}
                    >
                      {task.title}
                    </div>
                    <div className="text-[10px] text-slate-400">
                      {task.date} • {task.time || (isEn ? 'Flexible' : 'مرن')}
                    </div>
                  </div>
                </button>

                <button
                  onClick={() => {
                    playClickSound();
                    onDeleteTask(task.id);
                  }}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 cursor-pointer shrink-0"
                  title={isEn ? 'Delete' : 'حذف'}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
