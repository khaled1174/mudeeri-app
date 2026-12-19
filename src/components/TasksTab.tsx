import React, { useState } from 'react';
import { Task, Priority, TaskCategory } from '../types';
import { 
  CheckCircle2, 
  Circle, 
  Clock, 
  Plus, 
  Trash2, 
  FolderOpen,
  FileText,
  Search,
  Edit3,
  Share2,
  Check,
  X
} from 'lucide-react';
import { playTaskCompleteSound, playClickSound } from '../utils/soundEffects';
import confetti from 'canvas-confetti';
import { SupportedLanguage, t } from '../utils/i18n';
import { formatArabicDate } from '../utils/dateUtils';
import { PromoVideoPlayer } from './PromoVideoPlayer';

interface TasksTabProps {
  tasks: Task[];
  currentLanguage?: SupportedLanguage;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
  onUpdateTask?: (task: Task) => void;
  onOpenAddTask: () => void;
  onOpenMeetingModal?: () => void;
}

export const TasksTab: React.FC<TasksTabProps> = ({
  tasks,
  currentLanguage = 'ar',
  onToggleTask,
  onDeleteTask,
  onUpdateTask,
  onOpenAddTask,
  onOpenMeetingModal,
}) => {
  const isEn = currentLanguage !== 'ar';
  const [filter, setFilter] = useState<'all' | 'pending' | 'completed' | 'urgent'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [copiedAgenda, setCopiedAgenda] = useState(false);
  const [showPromoVideo, setShowPromoVideo] = useState(true);

  const filteredTasks = tasks.filter((task) => {
    if (filter === 'pending' && task.completed) return false;
    if (filter === 'completed' && !task.completed) return false;
    if (filter === 'urgent' && task.priority !== 'urgent') return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = task.title.toLowerCase().includes(q);
      const matchDesc = task.description ? task.description.toLowerCase().includes(q) : false;
      if (!matchTitle && !matchDesc) return false;
    }

    return true;
  });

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

  const handleShareAgenda = () => {
    playClickSound();
    const pending = tasks.filter((t) => !t.completed);
    const dateStr = new Date().toLocaleDateString(isEn ? 'en-US' : 'ar-SA', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
    });

    const lines = pending.map((t, idx) => `${idx + 1}. [${t.time || 'اليوم'}] ${t.title} (${t.priority})`).join('\n');
    const fullText = isEn
      ? `*Executive Agenda (${dateStr})*\n${lines || 'No pending tasks!'}\n\n_Managed by Smart Business Manager_`
      : `*جدول أعمال اليوم التنفيذي (${dateStr})*\n${lines || 'لا توجد مهام معلقة!'}\n\n_مدار عبر تطبيق مدير أعمالي الذكي_`;

    navigator.clipboard.writeText(fullText);
    setCopiedAgenda(true);
    setTimeout(() => setCopiedAgenda(false), 2000);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTask || !onUpdateTask) return;
    onUpdateTask(editingTask);
    playClickSound();
    setEditingTask(null);
  };

  return (
    <div className="space-y-4 pb-24">
      {/* Top Header & Actions */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-[#F8FAFC]">{t('agendaMatrix', currentLanguage)}</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            {t('agendaSub', currentLanguage)}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleShareAgenda}
            className="marble-card flex items-center gap-1.5 text-slate-300 hover:text-[#7DD3FC] font-semibold text-xs px-2.5 py-2 rounded-xl transition-all cursor-pointer"
            title={isEn ? "Copy Today's Agenda" : "نسخ ومشاركة الأجندة"}
          >
            {copiedAgenda ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Share2 className="w-3.5 h-3.5 text-[#38BDF8]" />}
            <span className="hidden xs:inline">{copiedAgenda ? (isEn ? 'Copied' : 'تم النسخ') : (isEn ? 'Share' : 'مشاركة')}</span>
          </button>

          {onOpenMeetingModal && (
            <button
              onClick={() => {
                playClickSound();
                onOpenMeetingModal();
              }}
              className="marble-card flex items-center gap-1.5 text-[#7DD3FC] hover:text-[#BAE6FD] font-semibold text-xs px-3 py-2 rounded-xl transition-all cursor-pointer"
              title={currentLanguage === 'ar' ? "استخراج المهام من محضر اجتماع" : "Extract tasks from meeting notes"}
            >
              <FileText className="w-3.5 h-3.5 text-[#38BDF8]" />
              <span className="hidden sm:inline">{t('meetingConverter', currentLanguage)}</span>
            </button>
          )}

          <button
            onClick={() => {
              playClickSound();
              onOpenAddTask();
            }}
            className="btn-gold flex items-center gap-1.5 text-xs px-3.5 py-2 rounded-xl active:scale-95 cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>{t('newTask', currentLanguage)}</span>
          </button>
        </div>
      </div>

      {/* Announcement Video Banner inside Agenda */}
      {showPromoVideo ? (
        <div className="space-y-1.5">
          <PromoVideoPlayer isEn={isEn} autoPlay={true} compact={true} />
          <div className="flex justify-end">
            <button
              onClick={() => {
                playClickSound();
                setShowPromoVideo(false);
              }}
              className="text-[10px] text-slate-400 hover:text-sky-300 font-semibold cursor-pointer px-2"
            >
              {isEn ? 'Hide Video Announcement' : 'إخفاء فيديو الإعلان مؤقتاً'}
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => {
            playClickSound();
            setShowPromoVideo(true);
          }}
          className="w-full py-2 px-3 rounded-2xl bento-card border border-sky-400/25 text-xs font-bold text-sky-300 hover:border-sky-400 cursor-pointer flex items-center justify-center gap-2"
        >
          <span>{isEn ? '🎬 Show Official Promo Video' : '🎬 عرض فيديو الإعلان الرسمي في الأجندة'}</span>
        </button>
      )}

      {/* Instant Search Bar */}
      <div className="relative">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={isEn ? "Search agenda tasks or keywords..." : "بحث فوري في المهام والكلمات المفتاحية..."}
          className="w-full marble-card border border-[#38BDF8]/25 focus:border-[#38BDF8] rounded-2xl py-2 px-9 text-xs text-[#F8FAFC] placeholder:text-slate-500 outline-none"
        />
        <Search className="w-4 h-4 text-slate-500 absolute top-2.5 right-3 rtl:right-3 ltr:left-3 pointer-events-none" />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery('')}
            className="absolute top-2.5 left-3 rtl:left-3 ltr:right-3 text-slate-400 hover:text-slate-200"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar text-xs">
        <button
          onClick={() => {
            playClickSound();
            setFilter('all');
          }}
          className={`px-3.5 py-1.5 rounded-xl font-bold transition-all cursor-pointer whitespace-nowrap ${
            filter === 'all'
              ? 'btn-gold shadow-sm'
              : 'bg-[#0F172A] border border-[#38BDF8]/20 text-slate-300 hover:text-[#7DD3FC]'
          }`}
        >
          {t('filterAll', currentLanguage)} ({tasks.length})
        </button>
        <button
          onClick={() => {
            playClickSound();
            setFilter('pending');
          }}
          className={`px-3.5 py-1.5 rounded-xl font-bold transition-all cursor-pointer whitespace-nowrap ${
            filter === 'pending'
              ? 'btn-gold shadow-sm'
              : 'bg-[#0F172A] border border-[#38BDF8]/20 text-slate-300 hover:text-[#7DD3FC]'
          }`}
        >
          {t('filterPending', currentLanguage)} ({tasks.filter((t) => !t.completed).length})
        </button>
        <button
          onClick={() => {
            playClickSound();
            setFilter('urgent');
          }}
          className={`px-3.5 py-1.5 rounded-xl font-bold transition-all cursor-pointer whitespace-nowrap ${
            filter === 'urgent'
              ? 'bg-rose-900/60 border border-rose-500/50 text-rose-200 shadow-sm'
              : 'bg-[#0F172A] border border-rose-500/20 text-rose-300/80 hover:text-rose-200'
          }`}
        >
          {t('filterUrgent', currentLanguage)} ({tasks.filter((t) => t.priority === 'urgent').length})
        </button>
        <button
          onClick={() => {
            playClickSound();
            setFilter('completed');
          }}
          className={`px-3.5 py-1.5 rounded-xl font-bold transition-all cursor-pointer whitespace-nowrap ${
            filter === 'completed'
              ? 'bg-emerald-900/60 border border-emerald-500/50 text-emerald-200 shadow-sm'
              : 'bg-[#0F172A] border border-emerald-500/20 text-emerald-300/80 hover:text-emerald-200'
          }`}
        >
          {t('filterCompleted', currentLanguage)} ({tasks.filter((t) => t.completed).length})
        </button>
      </div>

      {/* Task List */}
      {filteredTasks.length === 0 ? (
        <div className="marble-card rounded-3xl p-8 text-center my-6">
          <FolderOpen className="w-10 h-10 text-slate-500 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-slate-300">{t('noTasksInFilter', currentLanguage)}</h3>
          <p className="text-xs text-slate-500 mt-1">
            {t('noTasksSub', currentLanguage)}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredTasks.map((task) => {
            const isUrgent = task.priority === 'urgent';
            return (
              <div
                key={task.id}
                className={`marble-card rounded-2xl p-4 border transition-all duration-200 ${
                  task.completed
                    ? 'opacity-50'
                    : isUrgent
                    ? 'border-rose-500/40 hover:border-rose-500/70'
                    : 'hover:border-[#38BDF8]/50'
                }`}
              >
                <div className="flex items-start gap-3">
                  {/* Completion Toggle */}
                  <button
                    onClick={() => handleToggle(task.id, task.completed)}
                    className="mt-0.5 text-slate-400 hover:text-[#38BDF8] transition-colors cursor-pointer shrink-0"
                    title={task.completed ? (currentLanguage === 'ar' ? 'إعادة المهمة' : 'Reopen task') : (currentLanguage === 'ar' ? 'تم الإنجاز' : 'Mark complete')}
                  >
                    {task.completed ? (
                      <CheckCircle2 className="w-5 h-5 text-[#38BDF8] fill-[#38BDF8]/20" />
                    ) : (
                      <Circle className="w-5 h-5 hover:stroke-[#38BDF8]" />
                    )}
                  </button>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h3
                        className={`text-sm font-semibold leading-tight ${
                          task.completed ? 'line-through text-slate-500' : 'text-[#F8FAFC]'
                        }`}
                      >
                        {task.title}
                      </h3>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {task.date && (
                          <span className="text-[10px] text-slate-300 bg-[#16161C] border border-[#38BDF8]/20 px-2 py-0.5 rounded-md font-sans">
                            {formatArabicDate(task.date)}
                          </span>
                        )}
                        {task.time && (
                          <div className="flex items-center gap-1 text-xs text-[#7DD3FC] bg-[#38BDF8]/10 border border-[#38BDF8]/25 px-2 py-0.5 rounded-md font-mono">
                            <Clock className="w-3 h-3 text-[#38BDF8]" />
                            <span>{task.time}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {task.description && (
                      <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                        {task.description}
                      </p>
                    )}

                    <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-slate-800/80">
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-md ${
                            task.priority === 'urgent'
                              ? 'bg-rose-950/40 text-rose-300 border border-rose-500/30'
                              : task.priority === 'high'
                              ? 'bg-[#38BDF8]/15 text-[#7DD3FC] border border-[#38BDF8]/30'
                              : 'bg-[#1E293B] text-slate-300 border border-slate-800'
                          }`}
                        >
                          {task.priority === 'urgent'
                            ? t('urgentPriority', currentLanguage)
                            : task.priority === 'high'
                            ? t('highPriorityBadge', currentLanguage)
                            : t('normalPriority', currentLanguage)}
                        </span>

                        {task.estimatedMinutes && (
                          <span className="text-[10px] text-slate-500">
                            ⏱ {task.estimatedMinutes} {t('minuteShort', currentLanguage)}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1">
                        {onUpdateTask && (
                          <button
                            onClick={() => {
                              playClickSound();
                              setEditingTask(task);
                            }}
                            className="text-slate-500 hover:text-[#7DD3FC] p-1 rounded-lg hover:bg-[#38BDF8]/10 transition-colors cursor-pointer"
                            title={isEn ? "Edit Task" : "تعديل المهمة"}
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          onClick={() => {
                            playClickSound();
                            onDeleteTask(task.id);
                          }}
                          className="text-slate-500 hover:text-rose-400 p-1 rounded-lg hover:bg-rose-500/10 transition-colors cursor-pointer"
                          title={t('deleteTask', currentLanguage)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Edit Task Modal */}
      {editingTask && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="marble-card border border-[#38BDF8]/35 rounded-3xl p-5 w-full max-w-sm shadow-2xl text-start">
            <div className="flex items-center justify-between pb-3 border-b border-[#38BDF8]/20 mb-3">
              <h3 className="text-sm font-bold text-[#F8FAFC] flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-[#38BDF8]" />
                <span>{isEn ? 'Edit Scheduled Task' : 'تعديل المهمة في الأجندة'}</span>
              </h3>
              <button
                onClick={() => setEditingTask(null)}
                className="text-slate-400 hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-3">
              <div>
                <label className="text-[11px] font-bold text-slate-300 block mb-1">
                  {isEn ? 'Task Title' : 'عنوان المهمة'}
                </label>
                <input
                  type="text"
                  required
                  value={editingTask.title}
                  onChange={(e) => setEditingTask({ ...editingTask, title: e.target.value })}
                  className="w-full marble-card border border-[#38BDF8]/25 focus:border-[#38BDF8] rounded-xl p-2.5 text-xs text-[#F8FAFC] outline-none"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-300 block mb-1">
                  {isEn ? 'Description / Notes' : 'ملاحظات وتفاصيل إضافية'}
                </label>
                <textarea
                  rows={2}
                  value={editingTask.description || ''}
                  onChange={(e) => setEditingTask({ ...editingTask, description: e.target.value })}
                  className="w-full marble-card border border-[#38BDF8]/25 focus:border-[#38BDF8] rounded-xl p-2.5 text-xs text-[#F8FAFC] outline-none resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">
                    {isEn ? 'Time' : 'الوقت'}
                  </label>
                  <input
                    type="time"
                    value={editingTask.time || '12:00'}
                    onChange={(e) => setEditingTask({ ...editingTask, time: e.target.value })}
                    className="w-full marble-card border border-[#38BDF8]/25 focus:border-[#38BDF8] rounded-xl p-2 text-xs text-[#F8FAFC] outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">
                    {isEn ? 'Priority' : 'الأولوية'}
                  </label>
                  <select
                    value={editingTask.priority}
                    onChange={(e) => setEditingTask({ ...editingTask, priority: e.target.value as Priority })}
                    className="w-full marble-card border border-[#38BDF8]/25 focus:border-[#38BDF8] rounded-xl p-2 text-xs text-[#F8FAFC] outline-none"
                  >
                    <option value="urgent" className="bg-[#0F172A] text-rose-300">
                      {isEn ? 'Urgent' : 'عاجل جداً'}
                    </option>
                    <option value="high" className="bg-[#0F172A] text-[#7DD3FC]">
                      {isEn ? 'High' : 'أولوية عالية'}
                    </option>
                    <option value="medium" className="bg-[#0F172A] text-slate-300">
                      {isEn ? 'Medium' : 'متوسطة'}
                    </option>
                    <option value="low" className="bg-[#0F172A] text-slate-400">
                      {isEn ? 'Low' : 'منخفضة'}
                    </option>
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingTask(null)}
                  className="flex-1 marble-card text-slate-300 py-2.5 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  {isEn ? 'Cancel' : 'إلغاء'}
                </button>
                <button
                  type="submit"
                  className="flex-1 btn-gold py-2.5 rounded-xl text-xs cursor-pointer font-bold"
                >
                  {isEn ? 'Save Changes' : 'حفظ التعديلات'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
