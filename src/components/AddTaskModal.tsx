import React, { useState, useEffect } from 'react';
import { Task, Priority, TaskCategory } from '../types';
import { useSpeechRecognition } from '../utils/useSpeechRecognition';
import { playTaskCompleteSound } from '../utils/soundEffects';
import {
  X,
  Clock,
  Plus,
  Briefcase,
  Users,
  User,
  Compass,
  Mic,
  MicOff,
  Calendar as CalendarIcon,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { SupportedLanguage } from '../utils/i18n';
import { getTodayISO, getTomorrowISO, formatArabicDate } from '../utils/dateUtils';
import { sanitizeInput } from '../utils/security';

interface AddTaskModalProps {
  isOpen: boolean;
  initialDate?: string;
  initialCategory?: TaskCategory;
  currentLanguage?: SupportedLanguage;
  onClose: () => void;
  onAddTask: (task: Task) => void;
}

export const AddTaskModal: React.FC<AddTaskModalProps> = ({
  isOpen,
  initialDate,
  initialCategory,
  currentLanguage = 'ar',
  onClose,
  onAddTask,
}) => {
  const isEn = currentLanguage !== 'ar';
  const todayISO = getTodayISO();
  const tomorrowISO = getTomorrowISO();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(() => initialDate || todayISO);
  const [time, setTime] = useState('11:00');
  const [priority, setPriority] = useState<Priority>('high');
  const [category, setCategory] = useState<TaskCategory>(() => initialCategory || 'work');
  const [estimatedMinutes, setEstimatedMinutes] = useState(30);

  useEffect(() => {
    if (initialDate) setDate(initialDate);
    if (initialCategory) setCategory(initialCategory);
  }, [initialDate, initialCategory, isOpen]);

  const { isListening, startListening, stopListening, isSupported } = useSpeechRecognition(
    (newText) => {
      setTitle((prev) => (prev ? prev + ' ' : '') + newText);
    }
  );

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    if (isListening) stopListening();

    const newTask: Task = {
      id: `task-${Date.now()}`,
      title: sanitizeInput(title),
      description: description.trim() ? sanitizeInput(description) : undefined,
      time,
      date: date || todayISO,
      priority,
      category,
      completed: false,
      estimatedMinutes,
    };

    onAddTask(newTask);
    playTaskCompleteSound();
    confetti({
      particleCount: 40,
      spread: 50,
      origin: { y: 0.7 },
      colors: ['#38BDF8', '#E0F2FE', '#0284C7'],
    });
    setTitle('');
    setDescription('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4 transition-all">
      <div className="marble-card border border-[#38BDF8]/35 rounded-t-3xl sm:rounded-3xl w-full max-w-md p-5 max-h-[90vh] overflow-y-auto shadow-2xl text-start">
        <div className="flex items-center justify-between pb-3 border-b border-[#38BDF8]/20">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl bg-gradient-to-tr from-[#0284C7] via-[#38BDF8] to-[#E0F2FE] text-[#050814] flex items-center justify-center font-bold">
              +
            </span>
            <h3 className="text-base font-bold text-[#F8FAFC]">
              {category === 'meeting'
                ? isEn
                  ? 'Schedule Executive Meeting'
                  : 'جدولة موعد أو اجتماع عمل'
                : isEn
                ? 'Add Task or Appointment'
                : 'إضافة مهمة في الأجندة التنفيذية'}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-[#7DD3FC] p-1.5 rounded-xl hover:bg-[#1E293B] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-slate-300">
                {isEn ? 'Task or Meeting Title *' : 'عنوان المهمة أو الاجتماع *'}
              </label>
              {isSupported && (
                <button
                  type="button"
                  onClick={isListening ? stopListening : startListening}
                  className={`text-[11px] px-2 py-0.5 rounded-lg flex items-center gap-1 transition-all cursor-pointer font-medium ${
                    isListening ? 'bg-rose-600 text-white animate-pulse' : 'marble-card text-[#7DD3FC]'
                  }`}
                >
                  {isListening ? <MicOff className="w-3 h-3" /> : <Mic className="w-3 h-3 text-[#38BDF8]" />}
                  <span>
                    {isListening
                      ? isEn
                        ? 'Listening...'
                        : 'جارِ الاستماع...'
                      : isEn
                      ? 'Voice'
                      : 'إملاء صوتي'}
                  </span>
                </button>
              )}
            </div>
            <input
              type="text"
              required
              placeholder={
                category === 'meeting'
                  ? isEn
                    ? 'e.g., Meeting with partner regarding Q4 expansion'
                    : 'مثال: اجتماع مع فهد لمناقشة العقود والتوسع'
                  : isEn
                  ? 'e.g., Review partner agreement'
                  : 'مثال: مراجعة العقد مع الشركاء'
              }
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full marble-card border border-[#38BDF8]/25 focus:border-[#38BDF8] rounded-xl p-3 text-xs sm:text-sm text-[#F8FAFC] outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              {isEn ? 'Details or Manager Notes (optional)' : 'تفاصيل أو ملاحظات الاجتماع (اختياري)'}
            </label>
            <textarea
              rows={2}
              placeholder={
                isEn
                  ? 'Add any essential details or attendees...'
                  : 'أضف أسماء الحضور، بنود النقاش، أو الأهداف المطلوبة...'
              }
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full marble-card border border-[#38BDF8]/25 focus:border-[#38BDF8] rounded-xl p-3 text-xs sm:text-sm text-[#F8FAFC] outline-none resize-none"
            />
          </div>

          {/* Date Picker & Quick Presets */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-slate-300 flex items-center gap-1">
                <CalendarIcon className="w-3.5 h-3.5 text-[#38BDF8]" />
                <span>{isEn ? 'Date in Calendar' : 'التاريخ في التقويم'}</span>
              </label>
              <span className="text-[10px] text-[#7DD3FC] font-medium">
                {formatArabicDate(date)}
              </span>
            </div>

            <div className="flex items-center gap-2 mb-2">
              <button
                type="button"
                onClick={() => setDate(todayISO)}
                className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  date === todayISO ? 'btn-gold shadow-sm' : 'bg-[#15151B] border border-white/10 text-slate-300'
                }`}
              >
                {isEn ? 'Today' : 'اليوم'}
              </button>
              <button
                type="button"
                onClick={() => setDate(tomorrowISO)}
                className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  date === tomorrowISO ? 'btn-gold shadow-sm' : 'bg-[#15151B] border border-white/10 text-slate-300'
                }`}
              >
                {isEn ? 'Tomorrow' : 'غداً'}
              </button>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="flex-1 marble-card border border-[#38BDF8]/25 focus:border-[#38BDF8] rounded-xl px-2.5 py-1 text-xs text-[#F8FAFC] outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-[#38BDF8]" />
                <span>{isEn ? 'Scheduled Time' : 'الوقت المجدول'}</span>
              </label>
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full marble-card border border-[#38BDF8]/25 focus:border-[#38BDF8] rounded-xl p-2.5 text-xs sm:text-sm text-[#F8FAFC] outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                {isEn ? 'Estimated Duration' : 'المدة التقديرية (دقيقة)'}
              </label>
              <select
                value={estimatedMinutes}
                onChange={(e) => setEstimatedMinutes(Number(e.target.value))}
                className="w-full marble-card border border-[#38BDF8]/25 focus:border-[#38BDF8] rounded-xl p-2.5 text-xs sm:text-sm text-[#F8FAFC] outline-none cursor-pointer"
              >
                <option value={15} className="bg-[#0B1120]">{isEn ? '15 minutes' : '15 دقيقة'}</option>
                <option value={30} className="bg-[#0B1120]">{isEn ? '30 minutes' : '30 دقيقة'}</option>
                <option value={45} className="bg-[#0B1120]">{isEn ? '45 minutes' : '45 دقيقة'}</option>
                <option value={60} className="bg-[#0B1120]">{isEn ? '1 hour' : 'ساعة واحدة'}</option>
                <option value={90} className="bg-[#0B1120]">{isEn ? '1.5 hours' : 'ساعة ونصف'}</option>
              </select>
            </div>
          </div>

          {/* Priority */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-2">
              {isEn ? 'Priority Level' : 'مستوى الأولوية'}
            </label>
            <div className="grid grid-cols-4 gap-2">
              {[
                {
                  id: 'urgent' as Priority,
                  label: isEn ? 'Urgent' : 'طارئ جداً',
                  color: 'border-rose-500 text-rose-300 bg-rose-950/40',
                },
                {
                  id: 'high' as Priority,
                  label: isEn ? 'High' : 'أولوية عالية',
                  color: 'border-[#38BDF8] text-[#7DD3FC] bg-[#38BDF8]/15',
                },
                {
                  id: 'medium' as Priority,
                  label: isEn ? 'Medium' : 'متوسط',
                  color: 'border-slate-600 text-slate-200 bg-[#16161A]',
                },
                {
                  id: 'low' as Priority,
                  label: isEn ? 'Low' : 'منخفض',
                  color: 'border-slate-800 text-slate-400 bg-[#0B1120]',
                },
              ].map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPriority(p.id)}
                  className={`p-2 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                    priority === p.id
                      ? `${p.color} ring-1 ring-[#38BDF8]/40`
                      : 'border-slate-800 text-slate-500 hover:border-slate-700 bg-[#0B1120]'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Category */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-2">
              {isEn ? 'Category' : 'التصنيف'}
            </label>
            <div className="grid grid-cols-4 gap-2">
              {[
                { id: 'work' as TaskCategory, label: isEn ? 'Work' : 'عمل', icon: Briefcase },
                { id: 'meeting' as TaskCategory, label: isEn ? 'Meeting' : 'اجتماع', icon: Users },
                { id: 'strategic' as TaskCategory, label: isEn ? 'Strategy' : 'استراتيجي', icon: Compass },
                { id: 'personal' as TaskCategory, label: isEn ? 'Personal' : 'شخصي', icon: User },
              ].map((cat) => {
                const Icon = cat.icon;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className={`p-2 rounded-xl text-[11px] font-medium border flex flex-col items-center gap-1 transition-all cursor-pointer ${
                      category === cat.id
                        ? 'border-[#38BDF8] bg-[#38BDF8]/15 text-[#7DD3FC]'
                        : 'border-slate-800 text-slate-400 hover:border-slate-700 bg-[#0B1120]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{cat.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            className="w-full btn-gold py-3 rounded-xl text-xs sm:text-sm active:scale-98 transition-all cursor-pointer flex items-center justify-center gap-2 mt-4"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>
              {category === 'meeting'
                ? isEn
                  ? 'Confirm Meeting Schedule'
                  : 'تأكيد وحفظ الاجتماع في الجدول'
                : isEn
                ? 'Save Task to Agenda'
                : 'حفظ المهمة في الأجندة'}
            </span>
          </button>
        </form>
      </div>
    </div>
  );
};
