import React, { useState, useEffect, useMemo } from 'react';
import { Task, Goal, ChatMessage, ManagerProfile, UserSubscription, TaskCategory, VacationConfig } from './types';
import { initialTasks, initialGoals, initialChatMessages, initialManager } from './data/initialData';
import { Header } from './components/Header';
import { BottomNav, TabType } from './components/BottomNav';
import { DesktopSidebar } from './components/DesktopSidebar';
import { DashboardTab } from './components/DashboardTab';
import { TasksTab } from './components/TasksTab';
import { CalendarTab } from './components/CalendarTab';
import { MeetingsTab } from './components/MeetingsTab';
import { ChatTab } from './components/ChatTab';
import { GoalsTab } from './components/GoalsTab';
import { EmailTab } from './components/EmailTab';
import { ReportsTab } from './components/ReportsTab';
import { AddTaskModal } from './components/AddTaskModal';
import { FocusTimerModal } from './components/FocusTimerModal';
import { MeetingNotesModal } from './components/MeetingNotesModal';
import { SubscriptionModal } from './components/SubscriptionModal';
import { OnboardingTrialModal } from './components/OnboardingTrialModal';
import { WelcomeAnnouncementModal } from './components/WelcomeAnnouncementModal';
import { LanguageSelectorModal } from './components/LanguageSelectorModal';
import { VacationModal } from './components/VacationModal';
import { VoiceAssistantModal } from './components/VoiceAssistantModal';
import { ManagerProfileModal } from './components/ManagerProfileModal';
import { FounderPanelModal } from './components/FounderPanelModal';
import { ToolsHubTab } from './components/ToolsHubTab';
import { isSoundEnabled, setSoundEnabled } from './utils/soundEffects';
import { getStoredStats, saveStats, UserStats } from './utils/achievements';
import { SupportedLanguage, LANGUAGES, getStoredLanguage, saveLanguage, t } from './utils/i18n';
import { safeJsonParse } from './utils/security';
import { Download, Smartphone, X, Monitor, Laptop, Globe } from 'lucide-react';

const initialSubscription: UserSubscription = {
  tier: 'free',
  planName: 'بانتظار تسجيل الدخول',
  price: 0,
  isOwner: false,
  badge: '🔒 تجربة 7 أيام',
  hasCompletedOnboarding: false,
  isTrialActive: false,
};

export const App: React.FC = () => {
  // One-time migration for devices that visited pre-auth builds (auto-owner & demo tasks)
  const [tasks, setTasks] = useState<Task[]>(() => {
    const migrated = localStorage.getItem('mudeeri_auth_v2');
    const raw = localStorage.getItem('mudeeri_tasks');
    if (!migrated) {
      localStorage.setItem('mudeeri_auth_v2', 'true');
      const parsedOld = safeJsonParse<Task[]>(raw, []);
      const demoIds = new Set(['t-1', 't-2', 't-3', 't-4', 't-5', 't-demo-1', 't-demo-2', 't-demo-3']);
      const keptUserTasks = Array.isArray(parsedOld) ? parsedOld.filter((t) => !demoIds.has(t.id)) : [];
      localStorage.setItem('mudeeri_tasks', JSON.stringify(keptUserTasks));
      return keptUserTasks;
    }
    if (raw === null) return [];
    const parsed = safeJsonParse<Task[]>(raw, []);
    if (!Array.isArray(parsed)) return [];
    const dummyIds = new Set(['t-1', 't-2', 't-3', 't-4', 't-5']);
    return parsed.filter((t) => !dummyIds.has(t.id));
  });

  const [goals, setGoals] = useState<Goal[]>(() => {
    const parsed = safeJsonParse<Goal[]>(localStorage.getItem('mudeeri_goals'), []);
    if (!parsed || !Array.isArray(parsed) || parsed.length === 0) {
      return initialGoals;
    }
    return parsed;
  });

  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    return safeJsonParse<ChatMessage[]>(localStorage.getItem('mudeeri_messages'), initialChatMessages);
  });

  const [manager, setManager] = useState<ManagerProfile>(() => {
    const parsed = safeJsonParse<ManagerProfile>(localStorage.getItem('mudeeri_manager'), initialManager);
    if (!parsed || parsed.name === 'سعود الهاشمي' || !parsed.name) {
      return initialManager;
    }
    return parsed;
  });

  const [subscription, setSubscription] = useState<UserSubscription>(() => {
    const saved = safeJsonParse<UserSubscription | null>(localStorage.getItem('mudeeri_subscription'), null);
    if (!saved) {
      return initialSubscription;
    }
    // Require explicit verification (email OTP, founderVerified, or lifetime promoVerified)
    const isExplicitlyVerified =
      Boolean(saved.userEmail) || Boolean(saved.founderVerified) || Boolean(saved.promoVerified);
    if (!isExplicitlyVerified) {
      return initialSubscription;
    }
    return saved;
  });

  const [stats, setStats] = useState<UserStats>(() => getStoredStats());

  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = localStorage.getItem('mudeeri_theme');
    return saved === 'light' ? 'light' : 'dark';
  });

  const [soundEnabled, setSoundState] = useState<boolean>(() => isSoundEnabled());

  const [currentTab, setCurrentTab] = useState<TabType>('dashboard');
  const [isMobileFrame, setIsMobileFrame] = useState(false);

  // Modals
  const [isAddTaskOpen, setIsAddTaskOpen] = useState(false);
  const [addTaskDate, setAddTaskDate] = useState<string | undefined>();
  const [addTaskCategory, setAddTaskCategory] = useState<TaskCategory | undefined>();
  const [isFocusModalOpen, setIsFocusModalOpen] = useState(false);
  const [focusTask, setFocusTask] = useState<Task | null>(null);
  const [isVoiceModalOpen, setIsVoiceModalOpen] = useState(false);
  const [isMeetingModalOpen, setIsMeetingModalOpen] = useState(false);
  const [isSubscriptionModalOpen, setIsSubscriptionModalOpen] = useState(false);
  const [isFounderPanelOpen, setIsFounderPanelOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isVacationModalOpen, setIsVacationModalOpen] = useState(false);
  const [vacationConfig, setVacationConfig] = useState<VacationConfig>(() => {
    return safeJsonParse<VacationConfig>(localStorage.getItem('mudeeri_vacation'), { isActive: false });
  });
  const [isOnboardingOpen, setIsOnboardingOpen] = useState<boolean>(() => {
    const saved = safeJsonParse<Partial<UserSubscription> | null>(localStorage.getItem('mudeeri_subscription'), null);
    if (!saved) return true;
    const isExplicitlyVerified =
      Boolean(saved.userEmail) || Boolean(saved.founderVerified) || Boolean(saved.promoVerified);
    return !isExplicitlyVerified;
  });
  const [isPreviewOnboarding, setIsPreviewOnboarding] = useState(false);
  const [showInstallBanner, setShowInstallBanner] = useState(true);
  const [showInstallGuide, setShowInstallGuide] = useState(false);
  const [deferredInstallPrompt, setDeferredInstallPrompt] = useState<any>(null);
  const [showAnnouncement, setShowAnnouncement] = useState(false);
  const [language, setLanguage] = useState<SupportedLanguage>(() => getStoredLanguage());
  const [isLanguageModalOpen, setIsLanguageModalOpen] = useState(false);

  const apkDownloadUrl = 'https://github.com/khaled1174/mudeeri/releases/download/v1.0.0/mudeeri.apk';
  const windowsDownloadUrl = 'https://github.com/khaled1174/mudeeri/releases/download/v1.0.0/Mudeeri-PC-Portable.zip';
  const portableDownloadUrl = 'https://github.com/khaled1174/mudeeri/releases/download/v1.0.0/Mudeeri-PC-Portable.zip';

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleNativePwaInstall = async () => {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    try {
      await deferredInstallPrompt.userChoice;
    } catch {}
    setDeferredInstallPrompt(null);
  };

  useEffect(() => {
    saveLanguage(language);
    const langInfo = LANGUAGES[language];
    if (langInfo) {
      document.documentElement.dir = langInfo.dir;
      document.documentElement.lang = language;
    }
  }, [language]);

  const handleSelectLanguage = (newLang: SupportedLanguage) => {
    setLanguage(newLang);
    saveLanguage(newLang);
  };

  const handleCompleteTrial = (newSub: UserSubscription) => {
    setSubscription(newSub);
    if (newSub.userName) {
      setManager((prev) => ({ ...prev, userName: newSub.userName }));
    }
    setIsOnboardingOpen(false);
    setIsPreviewOnboarding(false);
    setShowAnnouncement(true); // Popup advertisement upon completing login/onboarding!
  };

  const handleActivateFounderFromOnboarding = () => {
    setSubscription({
      tier: 'owner',
      planName: 'عضوية المؤسس الذهبية',
      price: 0,
      isOwner: true,
      founderVerified: true,
      badge: '👑 المؤسس (VIP مجاني مدى الحياة)',
      hasCompletedOnboarding: true,
      isTrialActive: false,
    });
    setIsOnboardingOpen(false);
    setIsPreviewOnboarding(false);
    setShowAnnouncement(true); // Popup advertisement upon entering!
  };

  const handleOpenOnboardingTest = () => {
    setIsSubscriptionModalOpen(false);
    setIsPreviewOnboarding(true);
    setIsOnboardingOpen(true);
  };

  const handleLogout = () => {
    localStorage.removeItem('mudeeri_subscription');
    setSubscription(initialSubscription);
    setIsProfileModalOpen(false);
    setIsPreviewOnboarding(false);
    setIsOnboardingOpen(true);
  };

  // Theme synchronization
  useEffect(() => {
    localStorage.setItem('mudeeri_theme', theme);
    if (theme === 'light') {
      document.documentElement.classList.add('light');
    } else {
      document.documentElement.classList.remove('light');
    }
  }, [theme]);

  // Sync with LocalStorage
  useEffect(() => {
    localStorage.setItem('mudeeri_tasks', JSON.stringify(tasks));
  }, [tasks]);

  useEffect(() => {
    localStorage.setItem('mudeeri_goals', JSON.stringify(goals));
  }, [goals]);

  useEffect(() => {
    localStorage.setItem('mudeeri_messages', JSON.stringify(messages));
  }, [messages]);

  useEffect(() => {
    localStorage.setItem('mudeeri_manager', JSON.stringify(manager));
  }, [manager]);

  useEffect(() => {
    localStorage.setItem('mudeeri_subscription', JSON.stringify(subscription));
  }, [subscription]);

  useEffect(() => {
    localStorage.setItem('mudeeri_vacation', JSON.stringify(vacationConfig));
  }, [vacationConfig]);

  useEffect(() => {
    saveStats(stats);
  }, [stats]);

  // Handlers
  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleToggleSound = () => {
    const nextState = !soundEnabled;
    setSoundState(nextState);
    setSoundEnabled(nextState);
  };

  const handleToggleTask = (id: string) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === id ? { ...t, completed: !t.completed, completedAt: !t.completed ? new Date().toLocaleTimeString('ar-SA') : undefined } : t
      )
    );
  };

  const handleDeleteTask = (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  };

  const handleAddTask = (newTask: Task) => {
    setTasks((prev) => [newTask, ...prev]);
  };

  const handleAddMeetingTasks = (newTasks: Task[]) => {
    setTasks((prev) => [...newTasks, ...prev]);
    setStats((prev) => {
      const updated = {
        ...prev,
        meetingMinutesProcessed: prev.meetingMinutesProcessed + 1,
      };
      saveStats(updated);
      return updated;
    });
  };

  const handleCompleteFocusSession = () => {
    setStats((prev) => {
      const updated = {
        ...prev,
        completedFocusSessions: prev.completedFocusSessions + 1,
      };
      saveStats(updated);
      return updated;
    });
  };

  const handleOpenAddTask = (presetDate?: string, presetCategory?: string) => {
    setAddTaskDate(presetDate);
    setAddTaskCategory(presetCategory as TaskCategory | undefined);
    setIsAddTaskOpen(true);
  };

  const handleAddTaskFromChat = (partial: Partial<Task>) => {
    const newTask: Task = {
      id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: partial.title || 'مهمة مجدولة',
      description: partial.description,
      time: partial.time || '14:00',
      date: partial.date || new Date().toISOString().split('T')[0],
      priority: partial.priority || 'high',
      category: partial.category || 'work',
      completed: false,
      estimatedMinutes: partial.estimatedMinutes || 30,
    };
    setTasks((prev) => [newTask, ...prev]);
  };

  const handleUpdateTask = (updatedTask: Task) => {
    setTasks((prev) => prev.map((t) => (t.id === updatedTask.id ? updatedTask : t)));
  };

  const handleToggleMilestone = (goalId: string, index: number) => {
    setGoals((prev) =>
      prev.map((g) => {
        if (g.id !== goalId) return g;
        const newMilestones = [...g.milestones];
        newMilestones[index].done = !newMilestones[index].done;
        const doneCount = newMilestones.filter((m) => m.done).length;
        const newProgress = Math.round((doneCount / newMilestones.length) * 100);
        return { ...g, milestones: newMilestones, progress: newProgress };
      })
    );
  };

  const handleAddGoal = (newGoal: Goal) => {
    setGoals((prev) => [newGoal, ...prev]);
  };

  const handleDeleteGoal = (goalId: string) => {
    setGoals((prev) => prev.filter((g) => g.id !== goalId));
  };

  const handleResetDemoData = () => {
    setTasks(initialTasks);
    setGoals(initialGoals);
    localStorage.setItem('mudeeri_tasks', JSON.stringify(initialTasks));
    localStorage.setItem('mudeeri_goals', JSON.stringify(initialGoals));
  };

  const handleClearTasks = () => {
    setTasks([]);
    localStorage.setItem('mudeeri_tasks', JSON.stringify([]));
  };

  const handleSendMessage = (msg: ChatMessage) => {
    setMessages((prev) => [...prev, msg]);
  };

  const pendingTasksCount = tasks.filter((t) => !t.completed).length;

  const trialDaysRemaining = useMemo(() => {
    if (!subscription.trialEndsAt) return 0;
    const diff = new Date(subscription.trialEndsAt).getTime() - Date.now();
    return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
  }, [subscription.trialEndsAt]);

  return (
    <div className="min-h-dvh bg-marble-dark text-[#F8FAFC] flex flex-col items-center justify-start p-0 md:py-5 selection:bg-[#38BDF8]/30 selection:text-[#BAE6FD] overflow-x-clip">
      {/* Native Edge-to-Edge on Mobile, Centered Executive Workspace on Desktop */}
      <div
        className={`w-full transition-all duration-300 relative flex flex-col bg-[#050814] md:border md:border-[#38BDF8]/20 shadow-2xl ${
          isMobileFrame
            ? 'md:max-w-[420px] min-h-dvh md:min-h-[820px] md:rounded-[40px] md:ring-1 md:ring-[#38BDF8]/30 overflow-hidden md:my-3'
            : 'md:max-w-5xl lg:max-w-6xl min-h-dvh md:min-h-[860px] md:rounded-3xl overflow-hidden'
        }`}
      >
        {/* Phone Frame Speaker Notch (Desktop Preview Mode Only) */}
        {isMobileFrame && (
          <div className="hidden md:flex w-full justify-center pt-2 pb-1 bg-[#070B18] border-b border-[#38BDF8]/20 select-none">
            <div className="w-24 h-4 bg-[#040712] rounded-full flex items-center justify-center">
              <div className="w-10 h-1 bg-[#1E293B] rounded-full" />
            </div>
          </div>
        )}

        {/* Header */}
        <Header
          manager={manager}
          unreadCount={pendingTasksCount}
          isMobileFrame={isMobileFrame}
          theme={theme}
          soundEnabled={soundEnabled}
          streak={stats.streak}
          subscription={subscription}
          vacationConfig={vacationConfig}
          currentLanguage={language}
          onToggleFrame={() => setIsMobileFrame(!isMobileFrame)}
          onOpenFocusModal={() => {
            setFocusTask(null);
            setIsFocusModalOpen(true);
          }}
          onOpenVoiceModal={() => setIsVoiceModalOpen(true)}
          onOpenSubscriptionModal={() => setIsSubscriptionModalOpen(true)}
          onOpenAnnouncement={() => setShowAnnouncement(true)}
          onOpenVacationModal={() => setIsVacationModalOpen(true)}
          onOpenLanguageModal={() => setIsLanguageModalOpen(true)}
          onOpenProfileModal={() => setIsProfileModalOpen(true)}
          onOpenFounderPanel={() => setIsFounderPanelOpen(true)}
          onToggleTheme={handleToggleTheme}
          onToggleSound={handleToggleSound}
        />

        {/* PWA & Multi-Platform Install Strip (Desktop) */}
        {showInstallBanner && (
          <div className="hidden md:flex bg-[#0B1120] border-b border-[#38BDF8]/20 px-4 py-1.5 items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-[#7DD3FC]">
              <Monitor className="w-4 h-4 text-[#38BDF8] shrink-0 hidden md:block" />
              <Smartphone className="w-4 h-4 text-[#38BDF8] shrink-0 md:hidden" />
              <span className="hidden md:inline">
                {language === 'ar'
                  ? 'متاح الآن كنسخة ويب متكاملة، وتطبيق ويندوز (EXE)، ونسخة كمبيوتر محمولة، وأندرويد!'
                  : 'Available as a full Web App, Windows EXE, Portable PC Edition & Android APK!'}
              </span>
              <span className="md:hidden">{t('pwaBannerText', language)}</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <a
                href="./landing.html"
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#38BDF8]/35 text-[#7DD3FC] hover:bg-[#38BDF8]/10 text-[11px] font-bold transition-colors"
              >
                <Globe className="w-3 h-3" />
                <span>{language === 'ar' ? 'الموقع الرسمي' : 'Website'}</span>
              </a>
              {deferredInstallPrompt && (
                <button
                  onClick={handleNativePwaInstall}
                  className="btn-gold font-bold px-2.5 py-1 rounded-lg text-[11px] cursor-pointer"
                >
                  {language === 'ar' ? 'تثبيت على الشاشة' : 'Install Now'}
                </button>
              )}
              <button
                onClick={() => setShowInstallGuide(true)}
                className="btn-gold font-bold px-2.5 py-1 rounded-lg text-[11px] cursor-pointer"
              >
                {language === 'ar' ? 'التحميل والتثبيت' : t('installApp', language)}
              </button>
              <button
                onClick={() => setShowInstallBanner(false)}
                className="text-slate-400 hover:text-slate-200 p-0.5 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Active 7-Day Trial Top Banner */}
        {subscription.isTrialActive && (
          <div className="bg-[#0F172A] border-b border-[#38BDF8]/25 px-3.5 py-1.5 flex items-center justify-between text-xs text-slate-300">
            <div className="flex items-center gap-2 text-[11px]">
              <span className="w-2 h-2 rounded-full bg-[#38BDF8]" />
              <span>
                <strong>{t('trialActiveBanner', language)}:</strong>{' '}
                <span className="font-bold text-[#7DD3FC]">
                  {trialDaysRemaining}
                </span>{' '}
                {t('vipAccess', language)}
              </span>
            </div>
            <button
              onClick={() => setIsSubscriptionModalOpen(true)}
              className="text-[10px] font-bold text-[#7DD3FC] hover:underline cursor-pointer"
            >
              {t('subDetails', language)}
            </button>
          </div>
        )}

        {/* Workspace Body (Desktop Sidebar + Main Tab Content) */}
        <div className="flex flex-1 min-h-0">
          {!isMobileFrame && (
            <DesktopSidebar
              currentTab={currentTab}
              onChangeTab={setCurrentTab}
              pendingTasksCount={pendingTasksCount}
              currentLanguage={language}
              onOpenAddTask={() => handleOpenAddTask()}
              onOpenVoiceModal={() => setIsVoiceModalOpen(true)}
              onOpenInstallGuide={() => setShowInstallGuide(true)}
              isFounder={Boolean(subscription.isOwner || subscription.founderVerified)}
              onOpenFounderPanel={() => setIsFounderPanelOpen(true)}
            />
          )}

          {/* Main Tab Content */}
          <main className="flex-1 min-w-0 w-full px-3 py-3 sm:p-4 md:p-6 overflow-x-clip">
          {currentTab === 'dashboard' && (
            <DashboardTab
              tasks={tasks}
              manager={manager}
              stats={stats}
              vacationConfig={vacationConfig}
              currentLanguage={language}
              isMobileFrame={isMobileFrame}
              onToggleTask={handleToggleTask}
              onDeleteTask={handleDeleteTask}
              onQuickAddTask={handleAddTask}
              onFocusTask={(task) => {
                setFocusTask(task);
                setIsFocusModalOpen(true);
              }}
              onOpenAddTask={() => handleOpenAddTask()}
              onGoToChat={() => setCurrentTab('chat')}
              onGoToTasks={() => setCurrentTab('tasks')}
              onGoToTools={() => setCurrentTab('tools')}
              onGoToEmail={() => setCurrentTab('email')}
              onGoToGoals={() => setCurrentTab('goals')}
              onGoToMeetings={() => setCurrentTab('meetings')}
              onGoToCalendar={() => setCurrentTab('calendar')}
              onGoToReports={() => setCurrentTab('reports')}
              onOpenFocusModal={() => {
                setFocusTask(null);
                setIsFocusModalOpen(true);
              }}
              onOpenVoiceModal={() => setIsVoiceModalOpen(true)}
              onOpenMeetingModal={() => setIsMeetingModalOpen(true)}
              onOpenVacationModal={() => setIsVacationModalOpen(true)}
            />
          )}

          {currentTab === 'calendar' && (
            <CalendarTab
              tasks={tasks}
              currentLanguage={language}
              onToggleTask={handleToggleTask}
              onDeleteTask={handleDeleteTask}
              onOpenAddTask={(presetDate) => handleOpenAddTask(presetDate)}
              onOpenMeetingModal={() => setIsMeetingModalOpen(true)}
              onGoToMeetingsHub={() => setCurrentTab('meetings')}
            />
          )}

          {currentTab === 'meetings' && (
            <MeetingsTab
              tasks={tasks}
              currentLanguage={language}
              onAddTask={handleAddTask}
              onToggleTask={handleToggleTask}
              onDeleteTask={handleDeleteTask}
              onOpenMeetingNotesModal={() => setIsMeetingModalOpen(true)}
              onOpenAddTask={(presetDate, presetCat) => handleOpenAddTask(presetDate, presetCat)}
            />
          )}

          {currentTab === 'tasks' && (
            <TasksTab
              tasks={tasks}
              currentLanguage={language}
              onToggleTask={handleToggleTask}
              onDeleteTask={handleDeleteTask}
              onUpdateTask={handleUpdateTask}
              onOpenAddTask={() => handleOpenAddTask()}
              onOpenMeetingModal={() => setIsMeetingModalOpen(true)}
            />
          )}

          {currentTab === 'chat' && (
            <ChatTab
              manager={manager}
              messages={messages}
              tasks={tasks}
              vacationConfig={vacationConfig}
              currentLanguage={language}
              onSendMessage={handleSendMessage}
              onAddTaskFromChat={handleAddTaskFromChat}
              onOpenVoiceModal={() => setIsVoiceModalOpen(true)}
              onOpenVacationModal={() => setIsVacationModalOpen(true)}
            />
          )}

          {currentTab === 'tools' && (
            <ToolsHubTab currentLanguage={language} />
          )}

          {currentTab === 'email' && (
            <EmailTab
              currentLanguage={language}
              onAddTask={handleAddTask}
              onBack={() => setCurrentTab('dashboard')}
            />
          )}

          {currentTab === 'goals' && (
            <GoalsTab
              goals={goals}
              currentLanguage={language}
              onToggleMilestone={handleToggleMilestone}
              onAddGoal={handleAddGoal}
              onDeleteGoal={handleDeleteGoal}
              onBack={() => setCurrentTab('dashboard')}
            />
          )}

          {currentTab === 'reports' && (
            <ReportsTab
              tasks={tasks}
              goals={goals}
              manager={manager}
              stats={stats}
              currentLanguage={language}
              onBack={() => setCurrentTab('dashboard')}
            />
          )}
          </main>
        </div>

        {/* Floating Voice Assistant Trigger removed so it never covers Chat Send or form actions */}

        {/* Bottom Navigation Bar */}
        <BottomNav
          currentTab={currentTab}
          onChangeTab={setCurrentTab}
          pendingTasksCount={pendingTasksCount}
          currentLanguage={language}
          hideOnDesktop={!isMobileFrame}
        />

        {/* Add Task Modal */}
        <AddTaskModal
          isOpen={isAddTaskOpen}
          initialDate={addTaskDate}
          initialCategory={addTaskCategory}
          currentLanguage={language}
          onClose={() => {
            setIsAddTaskOpen(false);
            setAddTaskDate(undefined);
            setAddTaskCategory(undefined);
          }}
          onAddTask={handleAddTask}
        />

        {/* Focus Timer Modal */}
        <FocusTimerModal
          isOpen={isFocusModalOpen}
          currentLanguage={language}
          activeTask={focusTask}
          onClose={() => {
            setIsFocusModalOpen(false);
            setFocusTask(null);
          }}
          onCompleteSession={handleCompleteFocusSession}
          onMarkTaskComplete={handleToggleTask}
        />

        {/* Meeting Minutes to Tasks Modal */}
        <MeetingNotesModal
          isOpen={isMeetingModalOpen}
          onClose={() => setIsMeetingModalOpen(false)}
          onAddTasks={handleAddMeetingTasks}
        />

        {/* Mandatory Login, Card & Email OTP Onboarding Modal */}
        <OnboardingTrialModal
          isOpen={isOnboardingOpen}
          allowClose={isPreviewOnboarding}
          onClose={() => {
            setIsOnboardingOpen(false);
            setIsPreviewOnboarding(false);
          }}
          onCompleteTrial={handleCompleteTrial}
          onActivateFounder={handleActivateFounderFromOnboarding}
        />

        {/* Welcome Launch Announcement Modal (Pops up right after login / onboarding) */}
        <WelcomeAnnouncementModal
          isOpen={showAnnouncement}
          onClose={() => setShowAnnouncement(false)}
          isOwner={subscription.isOwner}
          currentLanguage={language}
        />

        {/* 10 Languages Selector Modal */}
        <LanguageSelectorModal
          isOpen={isLanguageModalOpen}
          onClose={() => setIsLanguageModalOpen(false)}
          currentLanguage={language}
          onSelectLanguage={handleSelectLanguage}
        />

        {/* Manager Profile & Customization Modal */}
        <ManagerProfileModal
          isOpen={isProfileModalOpen}
          onClose={() => setIsProfileModalOpen(false)}
          manager={manager}
          currentLanguage={language}
          onUpdateManager={setManager}
          onResetDemoData={handleResetDemoData}
          onClearTasks={handleClearTasks}
          onLogout={handleLogout}
        />

        {/* Subscription & Pricing Modal */}
        <SubscriptionModal
          isOpen={isSubscriptionModalOpen}
          onClose={() => setIsSubscriptionModalOpen(false)}
          subscription={subscription}
          onUpdateSubscription={setSubscription}
          onOpenOnboardingTest={handleOpenOnboardingTest}
          onOpenFounderPanel={() => setIsFounderPanelOpen(true)}
        />

        {/* Founder-Only Control Panel & AI API Key Configuration */}
        <FounderPanelModal
          isOpen={isFounderPanelOpen}
          onClose={() => setIsFounderPanelOpen(false)}
          subscription={subscription}
          onUpdateSubscription={setSubscription}
          tasks={tasks}
          goals={goals}
          messages={messages}
          currentLanguage={language}
          onOpenBillingModal={() => setIsSubscriptionModalOpen(true)}
        />

        {/* Executive Vacation Mode Modal */}
        <VacationModal
          isOpen={isVacationModalOpen}
          vacationConfig={vacationConfig}
          currentLanguage={language}
          onClose={() => setIsVacationModalOpen(false)}
          onUpdateVacation={(cfg) => setVacationConfig(cfg)}
        />

        {/* Live Voice AI Assistant Modal (Gemini & Siri Style) */}
        <VoiceAssistantModal
          isOpen={isVoiceModalOpen}
          onClose={() => setIsVoiceModalOpen(false)}
          tasks={tasks}
          manager={manager}
          vacationConfig={vacationConfig}
          currentLanguage={language}
          onAddTask={handleAddTask}
          onSendMessage={handleSendMessage}
        />

        {/* Multi-Platform Download & Install Modal */}
        {showInstallGuide && (
          <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
            <div className="marble-card border border-[#38BDF8]/35 rounded-3xl p-6 w-full max-w-md text-start relative shadow-2xl my-auto max-h-[90vh] overflow-y-auto">
              <button
                onClick={() => setShowInstallGuide(false)}
                className="absolute top-4 left-4 text-slate-400 hover:text-[#7DD3FC] p-1.5 rounded-xl hover:bg-[#1E293B] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="w-12 h-12 rounded-2xl bg-[#38BDF8]/15 text-[#7DD3FC] border border-[#38BDF8]/30 flex items-center justify-center mb-3">
                <Download className="w-6 h-6" />
              </div>

              <h3 className="text-lg font-bold text-[#F8FAFC]">
                {language === 'ar' ? 'مركز تحميل تطبيق مُديري لجميع الأجهزة' : 'Download Mudeeri for All Devices'}
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                {language === 'ar'
                  ? 'اختر النسخة المناسبة لجهازك: ويندوز، الكمبيوتر العادي، الأندرويد، أو المتصفح:'
                  : 'Choose the version for your device: Windows, Portable PC, Android, or Web:'}
              </p>

              <div className="mt-4 space-y-3 text-xs text-slate-300">
                {/* Windows Native EXE */}
                <div className="p-3 rounded-2xl bg-[#0B1120] border border-[#38BDF8]/35">
                  <h4 className="font-bold text-[#7DD3FC] mb-1 flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Monitor className="w-4 h-4 text-[#38BDF8]" />
                      <span>{language === 'ar' ? 'نسخة ويندوز التنفيذية (Windows App)' : 'Windows Desktop App'}</span>
                    </span>
                    <span className="text-[10px] bg-[#38BDF8] text-[#050814] font-bold px-2 py-0.5 rounded-full">EXE</span>
                  </h4>
                  <p className="text-slate-300 text-[11px] leading-relaxed mb-2">
                    {language === 'ar'
                      ? 'برنامج سطح مكتب مستقل لويندوز 10/11 يفتح بنافذة تطبيق خاصة بدون متصفح أو تعقيد.'
                      : 'Standalone Windows 10/11 desktop app launching in its own dedicated window.'}
                  </p>
                  <a
                    href={windowsDownloadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full btn-gold py-2 px-3 rounded-xl text-xs flex items-center justify-center gap-1.5 transition-all"
                  >
                    <Download className="w-4 h-4 stroke-[2.5]" />
                    <span>{language === 'ar' ? 'تحميل نسخة ويندوز (Mudeeri-Windows.exe)' : 'Download Mudeeri-Windows.exe'}</span>
                  </a>
                </div>

                {/* Regular Portable PC Version */}
                <div className="p-3 rounded-2xl bg-[#0B1120] border border-[#38BDF8]/25">
                  <h4 className="font-bold text-[#7DD3FC] mb-1 flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Laptop className="w-4 h-4 text-[#38BDF8]" />
                      <span>{language === 'ar' ? 'النسخة العادية المحمولة للكمبيوتر' : 'Regular Portable PC Edition'}</span>
                    </span>
                    <span className="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold px-2 py-0.5 rounded-full">ZIP</span>
                  </h4>
                  <p className="text-slate-300 text-[11px] leading-relaxed mb-2">
                    {language === 'ar'
                      ? 'حزمة ويب محمولة للكمبيوتر (فك الضغط واضغط تشغيل ليفتح في متصفحك فوراً بدون إنترنت).'
                      : 'Portable web bundle for PC — extract and double-click to launch in your browser offline.'}
                  </p>
                  <a
                    href={portableDownloadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full btn-gold-outline py-2 px-3 rounded-xl text-xs flex items-center justify-center gap-1.5 transition-all"
                  >
                    <Download className="w-4 h-4" />
                    <span>{language === 'ar' ? 'تحميل النسخة العادية للكمبيوتر (ZIP)' : 'Download Mudeeri-PC-Portable.zip'}</span>
                  </a>
                </div>

                {/* Android APK */}
                <div className="p-3 rounded-2xl bg-[#0B1120] border border-[#38BDF8]/25">
                  <h4 className="font-bold text-[#7DD3FC] mb-1 flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Smartphone className="w-4 h-4 text-[#38BDF8]" />
                      <span>{language === 'ar' ? 'تطبيق الأندرويد المباشر' : 'Android Direct APK'}</span>
                    </span>
                    <span className="text-[10px] bg-[#38BDF8]/20 text-[#7DD3FC] border border-[#38BDF8]/30 font-bold px-2 py-0.5 rounded-full">APK</span>
                  </h4>
                  <a
                    href={apkDownloadUrl}
                    download="mudeeri.apk"
                    className="w-full btn-gold-outline py-2 px-3 rounded-xl text-xs flex items-center justify-center gap-1.5 transition-all mt-1.5"
                  >
                    <Download className="w-4 h-4" />
                    <span>{language === 'ar' ? 'تحميل ملف الأندرويد (mudeeri.apk)' : 'Download mudeeri.apk'}</span>
                  </a>
                </div>

                <div className="p-3 rounded-2xl bg-[#111114] border border-slate-800">
                  <h4 className="font-bold text-[#7DD3FC] mb-1 flex items-center gap-1.5">
                    <span>{language === 'ar' ? 'لمستخدمي آيفون (iPhone - Safari):' : 'iPhone (Safari):'}</span>
                  </h4>
                  <p className="text-slate-400 text-[11px] leading-relaxed">
                    {language === 'ar' ? (
                      <>
                        1. افتح رابط التطبيق في متصفح سفاري.<br />
                        2. اضغط على زر المشاركة (Share) في الأسفل.<br />
                        3. اختر <strong>"إضافة إلى الشاشة الرئيسية"</strong>.
                      </>
                    ) : (
                      'Open in Safari → tap Share → choose "Add to Home Screen".'
                    )}
                  </p>
                </div>
              </div>

              <button
                onClick={() => setShowInstallGuide(false)}
                className="w-full mt-4 btn-gold py-2.5 rounded-xl text-xs cursor-pointer"
              >
                {language === 'ar' ? 'إغلاق' : 'Close'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default App;
