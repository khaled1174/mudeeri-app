import React from 'react';
import {
  LayoutGrid,
  CheckSquare,
  Sparkles,
  Mail,
  Briefcase,
} from 'lucide-react';
import { SupportedLanguage } from '../utils/i18n';

export type TabType =
  | 'dashboard'
  | 'tasks'
  | 'calendar'
  | 'meetings'
  | 'chat'
  | 'tools'
  | 'reports'
  | 'email'
  | 'goals';

interface BottomNavProps {
  currentTab: TabType;
  onChangeTab: (tab: TabType) => void;
  pendingTasksCount: number;
  currentLanguage?: SupportedLanguage;
  hideOnDesktop?: boolean;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  currentTab,
  onChangeTab,
  pendingTasksCount,
  currentLanguage = 'ar',
  hideOnDesktop = false,
}) => {
  const isEn = currentLanguage !== 'ar';

  const tabs = [
    {
      id: 'dashboard' as TabType,
      label: isEn ? 'Hub' : 'الرئيسية',
      icon: LayoutGrid,
    },
    {
      id: 'tasks' as TabType,
      label: isEn ? 'Agenda' : 'الأجندة',
      icon: CheckSquare,
      badge: pendingTasksCount > 0 ? pendingTasksCount : undefined,
    },
    {
      id: 'chat' as TabType,
      label: isEn ? 'AI Chat' : 'المساعد',
      icon: Sparkles,
      isCenter: true,
    },
    {
      id: 'email' as TabType,
      label: isEn ? 'Comms' : 'واتساب وبريد',
      icon: Mail,
    },
    {
      id: 'tools' as TabType,
      label: isEn ? 'Suite' : 'الأدوات',
      icon: Briefcase,
    },
  ];

  return (
    <div
      className={`fixed bottom-2 inset-x-2.5 z-40 pointer-events-none select-none pb-[env(safe-area-inset-bottom)] ${
        hideOnDesktop ? 'md:hidden' : ''
      }`}
    >
      <nav className="pointer-events-auto max-w-md mx-auto rounded-[28px] bg-[#090F22]/92 backdrop-blur-2xl border border-white/12 shadow-[0_12px_36px_rgba(2,6,23,0.85)] px-2 py-1.5">
        <div className="flex items-center justify-between gap-1">
          {tabs.map((tab) => {
            const isActive = currentTab === tab.id;
            const Icon = tab.icon;

            if (tab.isCenter) {
              return (
                <button
                  key={tab.id}
                  onClick={() => onChangeTab(tab.id)}
                  className="flex flex-col items-center justify-center -mt-3 px-2 cursor-pointer transition-transform active:scale-95 group shrink-0"
                >
                  <div
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-200 ${
                      isActive
                        ? 'bg-gradient-to-tr from-sky-400 via-blue-500 to-indigo-500 text-slate-950 shadow-lg shadow-sky-500/40 scale-105 ring-4 ring-[#050814]'
                        : 'bg-gradient-to-tr from-slate-800 to-slate-900 border border-sky-400/40 text-sky-300 ring-4 ring-[#050814] hover:border-sky-300'
                    }`}
                  >
                    <Icon className="w-5 h-5 stroke-[2.2]" />
                  </div>
                  <span
                    className={`text-[9px] mt-1 font-bold ${
                      isActive ? 'text-sky-300' : 'text-slate-400'
                    }`}
                  >
                    {tab.label}
                  </span>
                </button>
              );
            }

            return (
              <button
                key={tab.id}
                onClick={() => onChangeTab(tab.id)}
                className={`flex-1 flex flex-col items-center justify-center py-1.5 px-1 rounded-2xl transition-all cursor-pointer relative ${
                  isActive
                    ? 'bg-sky-500/12 text-sky-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <div className="relative">
                  <Icon
                    className={`w-4 h-4 sm:w-[18px] sm:h-[18px] transition-transform ${
                      isActive ? 'text-sky-400 scale-110 stroke-[2.3]' : 'stroke-[1.9]'
                    }`}
                  />
                  {tab.badge && (
                    <span className="absolute -top-1.5 -right-2 bg-sky-400 text-slate-950 text-[9px] font-black rounded-full min-w-[15px] h-[15px] px-1 flex items-center justify-center shadow">
                      {tab.badge}
                    </span>
                  )}
                </div>
                <span
                  className={`text-[9px] sm:text-[10px] mt-0.5 truncate max-w-full ${
                    isActive ? 'text-sky-200 font-black' : 'font-semibold'
                  }`}
                >
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
