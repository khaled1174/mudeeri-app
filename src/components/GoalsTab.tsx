import React, { useState } from 'react';
import { Goal } from '../types';
import { Target, Plus, CheckCircle2, Circle, TrendingUp, Calendar, Trophy, Trash2 } from 'lucide-react';
import confetti from 'canvas-confetti';
import { SupportedLanguage } from '../utils/i18n';
import { playClickSound } from '../utils/soundEffects';

interface GoalsTabProps {
  goals: Goal[];
  currentLanguage?: SupportedLanguage;
  onToggleMilestone: (goalId: string, milestoneIndex: number) => void;
  onAddGoal: (goal: Goal) => void;
  onDeleteGoal?: (goalId: string) => void;
  onBack?: () => void;
}

export const GoalsTab: React.FC<GoalsTabProps> = ({
  goals,
  currentLanguage = 'ar',
  onToggleMilestone,
  onAddGoal,
  onDeleteGoal,
  onBack,
}) => {
  const isEn = currentLanguage !== 'ar';
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState(isEn ? 'Business' : 'أعمال');
  const [newDate, setNewDate] = useState(isEn ? 'End of Month' : 'نهاية الشهر');

  const handleAddGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    const goal: Goal = {
      id: `g-${Date.now()}`,
      title: newTitle.trim(),
      category: newCategory,
      targetDate: newDate,
      progress: 0,
      milestones: [
        { title: isEn ? 'Draft initial roadmap' : 'وضع خطة العمل الأساسية', done: false },
        { title: isEn ? 'Execute phase one' : 'تنفيذ المرحلة الأولى', done: false },
        { title: isEn ? 'Final review & evaluation' : 'المراجعة والتقييم النهائي', done: false },
      ],
    };

    onAddGoal(goal);
    setNewTitle('');
    setShowAddModal(false);
  };

  const handleToggle = (goalId: string, index: number, wasDone: boolean) => {
    if (!wasDone) {
      confetti({
        particleCount: 35,
        spread: 45,
        colors: ['#38BDF8', '#E0F2FE', '#0284C7'],
      });
    }
    onToggleMilestone(goalId, index);
  };

  return (
    <div className="space-y-4 pb-24">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <div>
          {onBack && (
            <button
              onClick={onBack}
              className="text-xs text-[#7DD3FC] hover:text-[#BAE6FD] font-bold mb-1 flex items-center gap-1 cursor-pointer"
            >
              <span>{isEn ? '← Back to Dashboard' : '← الرجوع للرئيسية'}</span>
            </button>
          )}
          <h2 className="text-xl font-bold text-[#F8FAFC] flex items-center gap-2">
            <span>{isEn ? 'Strategic Goals & OKRs' : 'الأهداف والمشاريع الاستراتيجية'}</span>
            <Target className="w-5 h-5 text-[#38BDF8]" />
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            {isEn
              ? 'Track your executive vision and milestones step by step'
              : 'متابعة رؤيتك ومشاريعك الاستراتيجية خطوة بخطوة'}
          </p>
        </div>
        <button
          onClick={() => {
            playClickSound();
            setShowAddModal(true);
          }}
          className="btn-gold flex items-center gap-1.5 text-xs px-3.5 py-2 rounded-xl active:scale-95 cursor-pointer"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>{isEn ? 'New Goal' : 'هدف جديد'}</span>
        </button>
      </div>

      {/* Goals List */}
      <div className="space-y-3.5">
        {goals.length === 0 && (
          <div className="marble-card rounded-2xl p-6 text-center text-slate-400 text-xs">
            {isEn ? 'No strategic goals set yet. Add your first goal to track executive progress!' : 'لم تسجل أي أهداف استراتيجية بعد. أضف هدفك الأول لتبدأ تتبعه!'}
          </div>
        )}
        {goals.map((goal) => (
          <div
            key={goal.id}
            className="marble-card rounded-2xl p-4 transition-all hover:border-[#38BDF8]/50 relative group/card"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[10px] font-semibold bg-[#38BDF8]/10 text-[#7DD3FC] border border-[#38BDF8]/25 px-2 py-0.5 rounded-md">
                  {goal.category}
                </span>
                <h3 className="text-sm font-semibold text-[#F8FAFC] mt-2 leading-tight">
                  {goal.title}
                </h3>
              </div>

              <div className="flex items-start gap-2">
                <div className="text-left shrink-0">
                  <div className="flex items-center gap-1 text-xs font-bold text-[#7DD3FC]">
                    <TrendingUp className="w-3.5 h-3.5 text-[#38BDF8]" />
                    <span>{goal.progress}%</span>
                  </div>
                  <div className="text-[10px] text-slate-400 flex items-center gap-1 mt-1">
                    <Calendar className="w-3 h-3" />
                    <span>{goal.targetDate}</span>
                  </div>
                </div>

                {onDeleteGoal && (
                  <button
                    onClick={() => {
                      playClickSound();
                      if (window.confirm(isEn ? 'Delete this goal?' : 'هل تود حذف هذا الهدف؟')) {
                        onDeleteGoal(goal.id);
                      }
                    }}
                    className="text-slate-500 hover:text-rose-400 p-1 rounded-lg transition-colors cursor-pointer"
                    title={isEn ? "Delete Goal" : "حذف الهدف"}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Progress Bar */}
            <div className="w-full bg-[#1E293B] h-1.5 rounded-full overflow-hidden mt-3">
              <div
                className="bg-gradient-to-r from-[#0284C7] via-[#38BDF8] to-[#E0F2FE] h-full rounded-full transition-all duration-500"
                style={{ width: `${goal.progress}%` }}
              />
            </div>

            {/* Milestones list */}
            <div className="mt-4 pt-3 border-t border-slate-800/80 space-y-2">
              <div className="text-[11px] font-semibold text-slate-400">
                {isEn ? 'Milestones & Key Results:' : 'محطات الإنجاز (Milestones):'}
              </div>
              {goal.milestones.map((m, idx) => (
                <div
                  key={idx}
                  onClick={() => handleToggle(goal.id, idx, m.done)}
                  className="flex items-center gap-2 text-xs cursor-pointer group py-0.5"
                >
                  {m.done ? (
                    <CheckCircle2 className="w-4 h-4 text-[#38BDF8] shrink-0" />
                  ) : (
                    <Circle className="w-4 h-4 text-slate-500 group-hover:stroke-[#38BDF8] shrink-0" />
                  )}
                  <span
                    className={`transition-colors ${
                      m.done ? 'line-through text-slate-500' : 'text-slate-300 group-hover:text-[#F8FAFC]'
                    }`}
                  >
                    {m.title}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Add Goal Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="marble-card border border-[#38BDF8]/35 rounded-3xl p-5 w-full max-w-sm shadow-2xl">
            <h3 className="text-base font-bold text-[#F8FAFC] mb-3 flex items-center gap-2">
              <Trophy className="w-5 h-5 text-[#38BDF8]" />
              <span>{isEn ? 'Add New Strategic Goal' : 'إضافة هدف استراتيجي جديد'}</span>
            </h3>

            <form onSubmit={handleAddGoal} className="space-y-3">
              <div>
                <label className="text-xs text-slate-400 font-medium block mb-1">
                  {isEn ? 'Goal Title' : 'عنوان الهدف'}
                </label>
                <input
                  type="text"
                  required
                  placeholder={isEn ? "e.g. Expand store sales by 20%" : "مثال: زيادة مبيعات المتجر 20%"}
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full marble-card border border-[#38BDF8]/25 focus:border-[#38BDF8] rounded-xl p-2.5 text-xs text-[#F8FAFC] outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs text-slate-400 font-medium block mb-1">
                    {isEn ? 'Category' : 'التصنيف'}
                  </label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="w-full marble-card border border-[#38BDF8]/25 focus:border-[#38BDF8] rounded-xl p-2.5 text-xs text-[#F8FAFC] outline-none"
                  >
                    <option value={isEn ? 'Business' : 'أعمال'} className="bg-[#0B1120]">
                      {isEn ? 'Business & Strategy' : 'أعمال ومشاريع'}
                    </option>
                    <option value={isEn ? 'Financial' : 'مالي'} className="bg-[#0B1120]">
                      {isEn ? 'Financial & Profit' : 'مالي وأرباح'}
                    </option>
                    <option value={isEn ? 'Personal' : 'شخصي'} className="bg-[#0B1120]">
                      {isEn ? 'Personal Growth' : 'تطوير شخصي'}
                    </option>
                  </select>
                </div>
                <div>
                  <label className="text-xs text-slate-400 font-medium block mb-1">
                    {isEn ? 'Target Timeline' : 'الموعد المستهدف'}
                  </label>
                  <input
                    type="text"
                    value={newDate}
                    onChange={(e) => setNewDate(e.target.value)}
                    placeholder={isEn ? "e.g. End of Quarter" : "مثال: نهاية الشهر"}
                    className="w-full marble-card border border-[#38BDF8]/25 focus:border-[#38BDF8] rounded-xl p-2.5 text-xs text-[#F8FAFC] outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 marble-card text-slate-300 py-2 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  {isEn ? 'Cancel' : 'إلغاء'}
                </button>
                <button
                  type="submit"
                  className="flex-1 btn-gold py-2 rounded-xl text-xs cursor-pointer"
                >
                  {isEn ? 'Save Goal' : 'حفظ الهدف'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
