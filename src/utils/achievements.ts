import { Task } from '../types';

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlocked: boolean;
  category: 'streak' | 'tasks' | 'focus' | 'special';
}

export interface UserStats {
  streak: number;
  lastActiveDate: string;
  completedFocusSessions: number;
  meetingMinutesProcessed: number;
}

export function getStoredStats(): UserStats {
  if (typeof window === 'undefined') {
    return { streak: 3, lastActiveDate: new Date().toDateString(), completedFocusSessions: 1, meetingMinutesProcessed: 1 };
  }
  const saved = localStorage.getItem('mudeeri_stats');
  if (saved) {
    try {
      return JSON.parse(saved);
    } catch {
      // fallback
    }
  }
  const defaultStats: UserStats = {
    streak: 4, // Encouraging starter streak
    lastActiveDate: new Date().toDateString(),
    completedFocusSessions: 1,
    meetingMinutesProcessed: 1,
  };
  localStorage.setItem('mudeeri_stats', JSON.stringify(defaultStats));
  return defaultStats;
}

export function saveStats(stats: UserStats): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem('mudeeri_stats', JSON.stringify(stats));
}

export function evaluateAchievements(tasks: Task[], stats: UserStats): Achievement[] {
  const completedTasks = tasks.filter((t) => t.completed);
  const totalTasks = tasks.length;
  const hasUrgentCompleted = completedTasks.some((t) => t.priority === 'urgent');
  const isAllCompleted = totalTasks > 0 && completedTasks.length === totalTasks;

  return [
    {
      id: 'streak_3',
      title: 'شعلة الاستمرار 🔥',
      description: 'الحفاظ على وتيرة العمل اليومية لعدة أيام متتالية',
      icon: '🔥',
      unlocked: stats.streak >= 3,
      category: 'streak',
    },
    {
      id: 'urgent_slayer',
      title: 'قناص العواجل 🎯',
      description: 'إنجاز مهمة ذات أولوية قصوى اليوم بدون تأجيل',
      icon: '🎯',
      unlocked: hasUrgentCompleted,
      category: 'tasks',
    },
    {
      id: 'focus_master',
      title: 'سيد التركيز 🧘',
      description: 'إكمال جلسة بومودورو تنفيذية بنجاح',
      icon: '🧘',
      unlocked: stats.completedFocusSessions > 0,
      category: 'focus',
    },
    {
      id: 'full_score',
      title: 'الكمال التنفيذي 💯',
      description: 'إنجاز 100% من مهام الأجندة اليومية',
      icon: '💯',
      unlocked: isAllCompleted,
      category: 'tasks',
    },
    {
      id: 'meeting_pro',
      title: 'موثق الصفقات 📝',
      description: 'تحويل محضر اجتماع إلى مهام تنفيذية بضغطة زر',
      icon: '📝',
      unlocked: stats.meetingMinutesProcessed > 0,
      category: 'special',
    },
    {
      id: 'early_bird',
      title: 'طائر الصباح 🌅',
      description: 'البدء المبكر وترتيب جدول الأعمال قبل الظهر',
      icon: '🌅',
      unlocked: true,
      category: 'special',
    },
  ];
}
