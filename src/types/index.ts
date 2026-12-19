export type Priority = 'urgent' | 'high' | 'medium' | 'low';
export type TaskCategory = 'work' | 'meeting' | 'personal' | 'strategic';

export interface Task {
  id: string;
  title: string;
  description?: string;
  time?: string;
  date?: string;
  priority: Priority;
  category: TaskCategory;
  completed: boolean;
  completedAt?: string;
  delegatedTo?: string;
  estimatedMinutes?: number;
}

export interface Goal {
  id: string;
  title: string;
  category: string;
  targetDate: string;
  progress: number; // 0 - 100
  milestones: { title: string; done: boolean }[];
}

export interface ChatMessage {
  id: string;
  sender: 'manager' | 'user';
  text: string;
  timestamp: string;
  draftReply?: string;
  replySubject?: string;
  suggestedAction?: {
    type: 'add_task' | 'reschedule' | 'focus';
    payload?: any;
    label: string;
  };
}

export type ManagerPersona = 'executive' | 'diplomatic' | 'energetic';

export interface ManagerProfile {
  name: string;
  title: string;
  avatar: string;
  persona?: ManagerPersona;
  userName?: string;
}

export type SubscriptionTier = 'free' | 'standard' | 'vip' | 'owner';

export interface UserSubscription {
  tier: SubscriptionTier;
  planName: string;
  price: number;
  isOwner: boolean;
  badge: string;
  isTrialActive?: boolean;
  trialEndsAt?: string;
  userEmail?: string;
  userPhone?: string;
  userName?: string;
  appPasswordHash?: string;
  cardLast4?: string;
  cardBrand?: string;
  hasCompletedOnboarding?: boolean;
  founderVerified?: boolean;
  promoVerified?: boolean;
}

export interface VacationConfig {
  isActive: boolean;
  startDate?: string;
  endDate?: string;
  destination?: string;
  autoReplyMessage?: string;
  delegateTasksToManager?: boolean;
}
