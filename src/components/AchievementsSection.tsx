import React from 'react';
import { Achievement, UserStats } from '../utils/achievements';
import { Flame, Award, Lock } from 'lucide-react';

interface AchievementsSectionProps {
  stats: UserStats;
  achievements: Achievement[];
}

export const AchievementsSection: React.FC<AchievementsSectionProps> = ({
  stats,
  achievements,
}) => {
  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  return (
    <div className="marble-card rounded-3xl p-5 space-y-4 border border-[#38BDF8]/25">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-[#0284C7] via-[#38BDF8] to-[#E0F2FE] text-[#050814] flex items-center justify-center font-bold">
            <Award className="w-4 h-4 stroke-[2.2]" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#F8FAFC]">الأوسمة وسلسلة الإنجاز التنفيذي</h3>
            <p className="text-[11px] text-slate-400">
              فتحت {unlockedCount} من أصل {achievements.length} أوسمة
            </p>
          </div>
        </div>

        {/* Streak Pill */}
        <div className="flex items-center gap-1.5 bg-[#0F172A] border border-[#38BDF8]/30 px-3 py-1 rounded-full">
          <Flame className="w-4 h-4 text-[#38BDF8]" />
          <span className="text-xs font-bold text-[#7DD3FC]">{stats.streak} أيام متواصلة</span>
        </div>
      </div>

      {/* Badges Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        {achievements.map((item) => (
          <div
            key={item.id}
            className={`p-3 rounded-2xl border text-right transition-all flex flex-col justify-between ${
              item.unlocked
                ? 'border-[#38BDF8]/40 bg-[#16161A] shadow-sm'
                : 'marble-card opacity-50'
            }`}
          >
            <div className="flex items-start justify-between mb-2">
              <span className="text-2xl">{item.icon}</span>
              {item.unlocked ? (
                <span className="text-[10px] bg-[#38BDF8]/15 text-[#7DD3FC] border border-[#38BDF8]/30 px-1.5 py-0.5 rounded-full font-bold">
                  مكتمل
                </span>
              ) : (
                <Lock className="w-3.5 h-3.5 text-slate-500" />
              )}
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-200 leading-tight">
                {item.title}
              </h4>
              <p className="text-[10px] text-slate-400 mt-1 leading-normal line-clamp-2">
                {item.description}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
