import React, { useState } from 'react';
import { Task } from '../types';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Plus,
  Clock,
  CheckCircle2,
  Circle,
  Trash2,
  Users,
  CalendarDays,
} from 'lucide-react';
import {
  ARABIC_MONTHS,
  ARABIC_WEEKDAYS,
  ENGLISH_MONTHS,
  getTodayISO,
  normalizeDate,
  formatArabicDate,
  getDaysInMonth,
  getFirstDayOfWeek,
  formatDayOfWeek,
} from '../utils/dateUtils';
import { playTaskCompleteSound, playClickSound } from '../utils/soundEffects';
import confetti from 'canvas-confetti';
import { SupportedLanguage } from '../utils/i18n';

interface CalendarTabProps {
  tasks: Task[];
  currentLanguage?: SupportedLanguage;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
  onOpenAddTask: (presetDate?: string) => void;
  onOpenMeetingModal?: () => void;
  onGoToMeetingsHub?: () => void;
}

export const CalendarTab: React.FC<CalendarTabProps> = ({
  tasks,
  currentLanguage = 'ar',
  onToggleTask,
  onDeleteTask,
  onOpenAddTask,
  onOpenMeetingModal: _onOpenMeetingModal,
  onGoToMeetingsHub,
}) => {
  const isEn = currentLanguage !== 'ar';
  const todayISO = getTodayISO();

  const [currentYear, setCurrentYear] = useState<number>(() => {
    return new Date().getFullYear();
  });

  const [currentMonthIndex, setCurrentMonthIndex] = useState<number>(() => {
    return new Date().getMonth();
  });

  const [selectedDate, setSelectedDate] = useState<string>(() => {
    return todayISO;
  });

  const [viewMode, setViewMode] = useState<'day' | 'month'>('day');

  const monthNames = isEn ? ENGLISH_MONTHS : ARABIC_MONTHS;
  const currentMonthName = monthNames[currentMonthIndex];

  // Helper to get formatted string for any day in current month
  const getDayISO = (dayNumber: number): string => {
    const mm = String(currentMonthIndex + 1).padStart(2, '0');
    const dd = String(dayNumber).padStart(2, '0');
    return `${currentYear}-${mm}-${dd}`;
  };

  // Days in selected month
  const daysInCurrentMonth = getDaysInMonth(currentYear, currentMonthIndex);
  const firstDayOffset = getFirstDayOfWeek(currentYear, currentMonthIndex);

  // Group tasks by date
  const tasksByDate = React.useMemo(() => {
    const map: Record<string, Task[]> = {};
    tasks.forEach((t) => {
      const cleanDate = normalizeDate(t.date);
      if (!map[cleanDate]) map[cleanDate] = [];
      map[cleanDate].push(t);
    });
    return map;
  }, [tasks]);

  // Tasks in currently viewed month
  const currentMonthPrefix = `${currentYear}-${String(currentMonthIndex + 1).padStart(2, '0')}`;
  const monthTasks = tasks.filter((t) => {
    const cleanDate = normalizeDate(t.date);
    return cleanDate.startsWith(currentMonthPrefix);
  });

  // Selected date tasks
  const selectedDayTasks = tasksByDate[selectedDate] || [];

  const handlePrevMonth = () => {
    playClickSound();
    if (currentMonthIndex === 0) {
      setCurrentMonthIndex(11);
      setCurrentYear((y) => y - 1);
    } else {
      setCurrentMonthIndex((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    playClickSound();
    if (currentMonthIndex === 11) {
      setCurrentMonthIndex(0);
      setCurrentYear((y) => y + 1);
    } else {
      setCurrentMonthIndex((m) => m + 1);
    }
  };

  const handleToggle = (id: string, completed: boolean) => {
    if (!completed) {
      playTaskCompleteSound();
      confetti({
        particleCount: 40,
        spread: 50,
        origin: { y: 0.8 },
        colors: ['#38BDF8', '#E0F2FE', '#0284C7'],
      });
    } else {
      playClickSound();
    }
    onToggleTask(id);
  };

  // Quick years selector
  const availableYears = [currentYear - 1, currentYear, currentYear + 1, currentYear + 2];

  return (
    <div className="space-y-4 pb-24 text-start">
      {/* 1. Header Banner */}
      <div className="marble-card-gold relative overflow-hidden rounded-3xl p-5 border border-[#38BDF8]/35 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-[#0284C7] via-[#38BDF8] to-[#E0F2FE] text-[#050814] flex items-center justify-center text-lg shadow-md font-bold">
              <CalendarIcon className="w-6 h-6 stroke-[2.2]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-[#F8FAFC]">
                  {isEn ? 'Executive Annual & Monthly Matrix' : 'التقويم السنوي والشهري للأعمال'}
                </h2>
                <span className="text-[10px] bg-[#38BDF8]/15 text-[#7DD3FC] font-bold px-2 py-0.5 rounded-full border border-[#38BDF8]/30">
                  {currentYear}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                {isEn
                  ? 'Plan & schedule your entire year, months, meetings, and agendas'
                  : 'جدولة ومتابعة أعمالك لشهور وسنة كاملة مع ذكاء المواعيد والاجتماعات'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            {onGoToMeetingsHub && (
              <button
                onClick={() => {
                  playClickSound();
                  onGoToMeetingsHub();
                }}
                className="marble-card text-[#7DD3FC] hover:text-[#BAE6FD] font-semibold text-xs px-3 py-2 rounded-xl transition-all cursor-pointer flex items-center gap-1.5"
              >
                <Users className="w-3.5 h-3.5 text-[#38BDF8]" />
                <span>{isEn ? 'Meetings Hub' : 'مركز الاجتماعات'}</span>
              </button>
            )}

            <button
              onClick={() => {
                playClickSound();
                onOpenAddTask(selectedDate);
              }}
              className="btn-gold flex items-center gap-1.5 text-xs px-3.5 py-2 rounded-xl active:scale-95 cursor-pointer shadow-md"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>{isEn ? 'Add Task' : 'إضافة موعد/مهمة'}</span>
            </button>
          </div>
        </div>

        {/* Quick Month Stats Strip */}
        <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-[#38BDF8]/20 text-center">
          <div className="p-2 rounded-xl bg-[#0F172A]/60 border border-[#38BDF8]/15">
            <span className="text-[10px] text-slate-400 block">{isEn ? 'Month Tasks' : 'مهام الشهر'}</span>
            <span className="text-sm font-extrabold text-[#7DD3FC]">{monthTasks.length}</span>
          </div>
          <div className="p-2 rounded-xl bg-[#0F172A]/60 border border-[#38BDF8]/15">
            <span className="text-[10px] text-slate-400 block">{isEn ? 'Selected Day' : 'مواعيد اليوم المحدد'}</span>
            <span className="text-sm font-extrabold text-[#F8FAFC]">{selectedDayTasks.length}</span>
          </div>
          <div className="p-2 rounded-xl bg-[#0F172A]/60 border border-[#38BDF8]/15">
            <span className="text-[10px] text-slate-400 block">{isEn ? 'Month Completed' : 'إنجاز الشهر'}</span>
            <span className="text-sm font-extrabold text-emerald-400">
              {monthTasks.length > 0
                ? `${Math.round((monthTasks.filter((t) => t.completed).length / monthTasks.length) * 100)}%`
                : '100%'}
            </span>
          </div>
        </div>
      </div>

      {/* 2. Year Selector Bar */}
      <div className="flex items-center justify-between marble-card p-2.5 rounded-2xl border border-[#38BDF8]/20">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <span className="text-xs font-bold text-slate-400 px-2">{isEn ? 'Year:' : 'السنة:'}</span>
          {availableYears.map((y) => (
            <button
              key={y}
              onClick={() => {
                playClickSound();
                setCurrentYear(y);
              }}
              className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                currentYear === y
                  ? 'btn-gold shadow-sm scale-105'
                  : 'bg-[#18181F] text-slate-300 hover:text-[#7DD3FC]'
              }`}
            >
              {y}
            </button>
          ))}
        </div>

        {/* View mode toggle */}
        <div className="flex items-center gap-1 bg-[#101014] p-1 rounded-xl border border-[#38BDF8]/20">
          <button
            onClick={() => {
              playClickSound();
              setViewMode('day');
            }}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
              viewMode === 'day' ? 'bg-[#38BDF8] text-[#050814]' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {isEn ? 'Day' : 'اليوم المحدد'}
          </button>
          <button
            onClick={() => {
              playClickSound();
              setViewMode('month');
            }}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
              viewMode === 'month' ? 'bg-[#38BDF8] text-[#050814]' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {isEn ? 'All Month' : 'جدول الشهر'}
          </button>
        </div>
      </div>

      {/* 3. 12 Months Navigation Strip */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar text-xs">
        {monthNames.map((mName, idx) => {
          const isCurrent = idx === currentMonthIndex;
          const monthKey = `${currentYear}-${String(idx + 1).padStart(2, '0')}`;
          const count = tasks.filter((t) => normalizeDate(t.date).startsWith(monthKey)).length;

          return (
            <button
              key={mName}
              onClick={() => {
                playClickSound();
                setCurrentMonthIndex(idx);
                // Also update selectedDate to first day or today of that month
                if (idx === new Date().getMonth() && currentYear === new Date().getFullYear()) {
                  setSelectedDate(todayISO);
                } else {
                  setSelectedDate(`${currentYear}-${String(idx + 1).padStart(2, '0')}-01`);
                }
              }}
              className={`px-3.5 py-2 rounded-2xl font-bold transition-all cursor-pointer whitespace-nowrap flex flex-col items-center gap-0.5 shrink-0 ${
                isCurrent
                  ? 'btn-gold shadow-md scale-105 ring-1 ring-[#BAE6FD]/40'
                  : 'marble-card text-slate-300 hover:text-[#7DD3FC] hover:border-[#38BDF8]/40'
              }`}
            >
              <span>{mName}</span>
              <span
                className={`text-[9px] px-1.5 py-0.2 rounded-full font-extrabold ${
                  isCurrent ? 'bg-[#050814]/20 text-[#050814]' : 'bg-[#1D1D24] text-slate-400'
                }`}
              >
                {count > 0 ? `${count} موعد` : isEn ? 'Empty' : 'شاغر'}
              </span>
            </button>
          );
        })}
      </div>

      {/* 4. Calendar Month Grid Card */}
      <div className="marble-card rounded-3xl p-4 sm:p-5 border border-[#38BDF8]/25 shadow-2xl">
        {/* Month Header & Prev/Next Arrows */}
        <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#38BDF8]/20">
          <button
            onClick={handlePrevMonth}
            className="w-8 h-8 rounded-xl bg-[#181820] border border-[#38BDF8]/25 text-[#7DD3FC] flex items-center justify-center hover:bg-[#38BDF8]/15 transition-colors cursor-pointer"
            title={isEn ? 'Previous Month' : 'الشهر السابق'}
          >
            <ChevronRight className="w-4 h-4 rtl:rotate-0 ltr:rotate-180" />
          </button>

          <div className="text-center">
            <h3 className="text-base sm:text-lg font-extrabold text-[#F8FAFC] flex items-center justify-center gap-2">
              <span>{currentMonthName}</span>
              <span className="text-[#38BDF8] font-serif">{currentYear}</span>
            </h3>
            <span className="text-[11px] text-slate-400">
              {isEn ? `${daysInCurrentMonth} days` : `${daysInCurrentMonth} يوماً`}
            </span>
          </div>

          <button
            onClick={handleNextMonth}
            className="w-8 h-8 rounded-xl bg-[#181820] border border-[#38BDF8]/25 text-[#7DD3FC] flex items-center justify-center hover:bg-[#38BDF8]/15 transition-colors cursor-pointer"
            title={isEn ? 'Next Month' : 'الشهر القادم'}
          >
            <ChevronLeft className="w-4 h-4 rtl:rotate-0 ltr:rotate-180" />
          </button>
        </div>

        {/* Days of the Week Row */}
        <div className="grid grid-cols-7 gap-1 text-center mb-2">
          {ARABIC_WEEKDAYS.map((wd) => (
            <div key={wd} className="text-[11px] font-bold text-slate-400 py-1">
              {wd.slice(0, 3)}
            </div>
          ))}
        </div>

        {/* Days Grid */}
        <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
          {/* Empty cells before month begins */}
          {Array.from({ length: firstDayOffset }).map((_, i) => (
            <div key={`offset-${i}`} className="h-11 sm:h-12 rounded-xl opacity-0 pointer-events-none" />
          ))}

          {/* Month Day Buttons */}
          {Array.from({ length: daysInCurrentMonth }).map((_, i) => {
            const dayNum = i + 1;
            const dayISO = getDayISO(dayNum);
            const isToday = dayISO === todayISO;
            const isSelected = dayISO === selectedDate;

            const dayTasks = tasksByDate[dayISO] || [];
            const hasMeetings = dayTasks.some((t) => t.category === 'meeting');
            const hasUrgent = dayTasks.some((t) => t.priority === 'urgent');
            const hasTasks = dayTasks.length > 0;

            return (
              <button
                key={`day-${dayNum}`}
                onClick={() => {
                  playClickSound();
                  setSelectedDate(dayISO);
                  setViewMode('day');
                }}
                className={`h-11 sm:h-12 rounded-xl sm:rounded-2xl flex flex-col items-center justify-center p-1 relative transition-all cursor-pointer font-medium ${
                  isSelected
                    ? 'bg-gradient-to-tr from-[#0284C7] via-[#38BDF8] to-[#E0F2FE] text-[#050814] font-extrabold shadow-lg shadow-[#38BDF8]/30 scale-105 z-10'
                    : isToday
                    ? 'bg-[#1E1E26] border-2 border-[#38BDF8] text-[#BAE6FD] font-bold'
                    : hasTasks
                    ? 'bg-[#16161C] border border-[#38BDF8]/35 text-[#F8FAFC] hover:border-[#38BDF8]'
                    : 'bg-[#121216]/60 border border-white/5 text-slate-400 hover:bg-[#181820] hover:text-slate-200'
                }`}
              >
                <span className="text-xs sm:text-sm">{dayNum}</span>

                {/* Day status indicators */}
                <div className="flex items-center gap-0.5 mt-0.5">
                  {hasMeetings && (
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isSelected ? 'bg-[#050814]' : 'bg-[#7DD3FC] shadow-sm'
                      }`}
                      title="اجتماع مجدول"
                    />
                  )}
                  {hasUrgent && (
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isSelected ? 'bg-red-900' : 'bg-rose-500 shadow-sm'
                      }`}
                      title="مهمة عاجلة"
                    />
                  )}
                  {!hasMeetings && !hasUrgent && hasTasks && (
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isSelected ? 'bg-[#050814]' : 'bg-emerald-400'
                      }`}
                      title="مهام مجدولة"
                    />
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Legend */}
        <div className="flex items-center justify-center gap-4 mt-4 pt-3 border-t border-[#38BDF8]/15 text-[10px] text-slate-400">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full border border-[#38BDF8] bg-[#1E1E26]" />
            <span>{isEn ? 'Today' : 'اليوم الحالي'}</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#7DD3FC]" />
            <span>{isEn ? 'Meeting' : 'اجتماع'}</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-rose-500" />
            <span>{isEn ? 'Urgent' : 'عاجل'}</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span>{isEn ? 'Task' : 'مهمة عمل'}</span>
          </span>
        </div>
      </div>

      {/* 5. Agenda for Selected Date OR Full Month List */}
      <div className="space-y-3">
        {/* Section Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-[#38BDF8]" />
            <h3 className="text-sm font-bold text-[#F8FAFC]">
              {viewMode === 'day'
                ? `${formatDayOfWeek(selectedDate)}، ${formatArabicDate(selectedDate)}`
                : `${isEn ? 'All Schedule for' : 'كافة مواعيد شهر'} ${currentMonthName} ${currentYear}`}
            </h3>
            <span className="text-[10px] bg-[#38BDF8]/15 text-[#7DD3FC] font-bold px-2 py-0.5 rounded-full">
              {viewMode === 'day' ? `${selectedDayTasks.length} موعد` : `${monthTasks.length} موعد`}
            </span>
          </div>

          <button
            onClick={() => {
              playClickSound();
              onOpenAddTask(selectedDate);
            }}
            className="text-[11px] font-bold text-[#7DD3FC] hover:text-[#BAE6FD] flex items-center gap-1 cursor-pointer bg-[#181820] border border-[#38BDF8]/25 px-2.5 py-1 rounded-xl transition-all"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isEn ? 'Add for this day' : 'إضافة لهذا اليوم'}</span>
          </button>
        </div>

        {/* List of Tasks */}
        {viewMode === 'day' ? (
          selectedDayTasks.length === 0 ? (
            <div className="marble-card rounded-2xl p-6 text-center border border-dashed border-[#38BDF8]/25">
              <CalendarIcon className="w-10 h-10 mx-auto text-slate-500 mb-2 opacity-50" />
              <h4 className="text-xs font-bold text-slate-300">
                {isEn
                  ? 'No tasks or meetings scheduled for this day'
                  : 'لا توجد مواعيد أو مهام مسجلة لهذا اليوم'}
              </h4>
              <p className="text-[11px] text-slate-400 mt-1 max-w-xs mx-auto">
                {isEn
                  ? 'Use the button below or speak with your AI Manager to schedule your appointments'
                  : 'يمكنك إضافة موعد الآن، أو إخبار المدير الذكي في الشات لجدولة أعمالك واجتماعاتك فوراً'}
              </p>
              <button
                onClick={() => {
                  playClickSound();
                  onOpenAddTask(selectedDate);
                }}
                className="btn-gold text-xs px-4 py-2 rounded-xl mt-4 inline-flex items-center gap-1.5 cursor-pointer shadow-md"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>{isEn ? 'Schedule Task / Meeting' : 'جدولة مهمة أو اجتماع الآن'}</span>
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {selectedDayTasks.map((task) => (
                <TaskCalendarCard
                  key={task.id}
                  task={task}
                  isEn={isEn}
                  onToggle={handleToggle}
                  onDelete={onDeleteTask}
                />
              ))}
            </div>
          )
        ) : monthTasks.length === 0 ? (
          <div className="marble-card rounded-2xl p-6 text-center border border-dashed border-[#38BDF8]/25">
            <CalendarIcon className="w-10 h-10 mx-auto text-slate-500 mb-2 opacity-50" />
            <h4 className="text-xs font-bold text-slate-300">
              {isEn ? 'This month is completely free' : `شهر ${currentMonthName} شاغر بالكامل`}
            </h4>
            <p className="text-[11px] text-slate-400 mt-1">
              {isEn
                ? 'Select any day from the calendar above to schedule your workload'
                : 'اختر أي يوم من التقويم أعلاه لإضافة مواعيدك ومشاريعك لهذا الشهر'}
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {monthTasks.map((task) => (
              <TaskCalendarCard
                key={task.id}
                task={task}
                isEn={isEn}
                onToggle={handleToggle}
                onDelete={onDeleteTask}
                showDateBadge
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

interface TaskCalendarCardProps {
  task: Task;
  isEn: boolean;
  showDateBadge?: boolean;
  onToggle: (id: string, completed: boolean) => void;
  onDelete: (id: string) => void;
}

const TaskCalendarCard: React.FC<TaskCalendarCardProps> = ({
  task,
  isEn,
  showDateBadge,
  onToggle,
  onDelete,
}) => {
  const isMeeting = task.category === 'meeting';

  return (
    <div
      className={`marble-card rounded-2xl p-3.5 flex items-start justify-between gap-3 transition-all border ${
        task.completed
          ? 'opacity-60 border-emerald-500/30'
          : isMeeting
          ? 'border-[#38BDF8]/45 shadow-sm'
          : task.priority === 'urgent'
          ? 'border-rose-500/40'
          : 'border-[#38BDF8]/20'
      }`}
    >
      <div className="flex items-start gap-3 min-w-0 flex-1">
        <button
          onClick={() => onToggle(task.id, task.completed)}
          className="mt-0.5 text-slate-400 hover:text-[#38BDF8] transition-colors cursor-pointer shrink-0"
        >
          {task.completed ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-400 fill-emerald-400/20" />
          ) : (
            <Circle className="w-5 h-5 text-slate-400 hover:text-[#38BDF8]" />
          )}
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <h4
              className={`text-xs sm:text-sm font-bold text-[#F8FAFC] truncate ${
                task.completed ? 'line-through text-slate-400' : ''
              }`}
            >
              {task.title}
            </h4>

            {isMeeting && (
              <span className="text-[9px] bg-[#38BDF8]/20 text-[#7DD3FC] font-bold px-1.5 py-0.2 rounded-md border border-[#38BDF8]/35 flex items-center gap-1">
                <Users className="w-2.5 h-2.5" />
                <span>{isEn ? 'Meeting' : 'اجتماع'}</span>
              </span>
            )}

            {task.priority === 'urgent' && (
              <span className="text-[9px] bg-rose-500/20 text-rose-300 font-bold px-1.5 py-0.2 rounded-md border border-rose-500/30">
                {isEn ? 'Urgent' : 'عاجل'}
              </span>
            )}
          </div>

          {task.description && (
            <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">{task.description}</p>
          )}

          <div className="flex items-center gap-3 mt-2 text-[10px] text-slate-400 flex-wrap">
            {showDateBadge && (
              <span className="text-[#7DD3FC] font-semibold flex items-center gap-1">
                <CalendarIcon className="w-3 h-3 text-[#38BDF8]" />
                <span>{formatArabicDate(task.date)}</span>
              </span>
            )}

            {task.time && (
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3 text-[#38BDF8]" />
                <span>{task.time}</span>
              </span>
            )}

            {task.estimatedMinutes && (
              <span className="text-slate-400">{task.estimatedMinutes} دقيقة</span>
            )}
          </div>
        </div>
      </div>

      <button
        onClick={() => {
          playClickSound();
          onDelete(task.id);
        }}
        className="text-slate-500 hover:text-rose-400 p-1.5 rounded-xl hover:bg-rose-500/10 transition-colors cursor-pointer shrink-0"
        title={isEn ? 'Delete' : 'حذف'}
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
