import React from 'react';
import {
  LayoutDashboard,
  CheckSquare,
  Calendar,
  Users,
  MessageSquareText,
  Mail,
  Target,
  BarChart3,
  Briefcase,
  Globe,
  Download,
  Mic,
  Plus,
  Crown,
} from 'lucide-react';
import { TabType } from './BottomNav';
import { SupportedLanguage } from '../utils/i18n';
import { playClickSound } from '../utils/soundEffects';

interface DesktopSidebarProps {
  currentTab: TabType;
  onChangeTab: (tab: TabType) => void;
  pendingTasksCount: number;
  currentLanguage?: SupportedLanguage;
  onOpenAddTask: () => void;
  onOpenVoiceModal: () => void;
  onOpenInstallGuide: () => void;
  isFounder?: boolean;
  onOpenFounderPanel?: () => void;
}

export const DesktopSidebar: React.FC<DesktopSidebarProps> = ({
  currentTab,
  onChangeTab,
  pendingTasksCount,
  currentLanguage = 'ar',
  onOpenAddTask,
  onOpenVoiceModal,
  onOpenInstallGuide,
  isFounder = false,
  onOpenFounderPanel,
}) => {
  const isEn = currentLanguage !== 'ar';

  const navItems: { id: TabType; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }[] = [
    { id: 'dashboard', label: isEn ? 'Executive Home' : 'الرئيسية التنفيذية', icon: LayoutDashboard },
    { id: 'tasks', label: isEn ? 'Smart Agenda' : 'الأجندة والمهام', icon: CheckSquare, badge: pendingTasksCount > 0 ? pendingTasksCount : undefined },
    { id: 'calendar', label: isEn ? 'Annual Calendar' : 'التقويم السنوي', icon: Calendar },
    { id: 'meetings', label: isEn ? 'Meetings Hub' : 'مركز الاجتماعات', icon: Users },
    { id: 'chat', label: isEn ? 'AI Business Manager' : 'المساعد الذكي', icon: MessageSquareText },
    { id: 'email', label: isEn ? 'Gmail & WhatsApp Sync' : 'ربط Gmail وواتساب', icon: Mail },
    { id: 'goals', label: isEn ? 'Strategic Goals' : 'الأهداف الاستراتيجية', icon: Target },
    { id: 'reports', label: isEn ? 'Performance Reports' : 'التقارير التنفيذية', icon: BarChart3 },
    { id: 'tools', label: isEn ? 'Executive Suite (5)' : 'الأدوات التنفيذية', icon: Briefcase },
  ];

  return (
    <aside className="hidden md:flex flex-col w-60 lg:w-64 shrink-0 border-e border-[#38BDF8]/20 bg-[#0A0A0C]/90 p-3.5 justify-between select-none">
      <div className="space-y-4">
        {/* Quick Primary Actions */}
        <div className="space-y-2">
          <button
            onClick={() => {
              playClickSound();
              onOpenAddTask();
            }}
            className="w-full btn-gold py-2.5 px-3 rounded-2xl text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer shadow-md"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>{isEn ? 'New Task / Meeting' : 'إضافة مهمة أو موعد'}</span>
          </button>

          <button
            onClick={() => {
              playClickSound();
              onOpenVoiceModal();
            }}
            className="w-full btn-gold-outline py-2 px-3 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Mic className="w-3.5 h-3.5 text-[#38BDF8]" />
            <span>{isEn ? 'Live Voice AI' : 'المساعد الصوتي الحي'}</span>
          </button>
        </div>

        {/* Navigation Menu */}
        <nav className="space-y-1">
          <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider px-2.5 pb-1">
            {isEn ? 'Workspace Navigation' : 'أقسام الجناح التنفيذي'}
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  playClickSound();
                  onChangeTab(item.id);
                }}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
                  isActive
                    ? 'bg-gradient-to-r from-[#38BDF8]/20 via-[#38BDF8]/10 to-transparent text-[#7DD3FC] border border-[#38BDF8]/40 shadow-sm'
                    : 'text-slate-400 hover:text-[#F8FAFC] hover:bg-[#0F172A] border border-transparent'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#38BDF8]' : 'text-slate-400'}`} />
                  <span className="truncate">{item.label}</span>
                </div>
                {item.badge !== undefined && (
                  <span className="bg-[#38BDF8] text-[#050814] text-[10px] font-extrabold px-1.5 py-0.5 rounded-full min-w-[20px] text-center">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Website & Downloads Footer */}
      <div className="pt-4 mt-4 border-t border-[#38BDF8]/15 space-y-2">
        {isFounder && onOpenFounderPanel && (
          <button
            onClick={() => {
              playClickSound();
              onOpenFounderPanel();
            }}
            className="w-full p-2.5 rounded-2xl flex items-center gap-2.5 text-xs font-extrabold bg-gradient-to-r from-amber-500/20 to-sky-500/15 border border-amber-400/45 text-amber-200 hover:border-amber-300 transition-all cursor-pointer text-start"
          >
            <Crown className="w-4 h-4 text-amber-300 shrink-0" />
            <span className="truncate">{isEn ? 'Founder Panel' : 'لوحة المؤسس والـ API'}</span>
          </button>
        )}

        <a
          href="./landing.html"
          target="_blank"
          rel="noopener noreferrer"
          className="w-full marble-card p-2.5 rounded-2xl flex items-center gap-2.5 text-xs font-bold text-slate-300 hover:text-[#7DD3FC] hover:border-[#38BDF8]/45 transition-all"
        >
          <Globe className="w-4 h-4 text-[#38BDF8] shrink-0" />
          <span className="truncate">{isEn ? 'Official Website' : 'الموقع التعريفي الرسمي'}</span>
        </a>

        <button
          onClick={() => {
            playClickSound();
            onOpenInstallGuide();
          }}
          className="w-full marble-card p-2.5 rounded-2xl flex items-center gap-2.5 text-xs font-bold text-slate-300 hover:text-[#7DD3FC] hover:border-[#38BDF8]/45 transition-all cursor-pointer text-start"
        >
          <Download className="w-4 h-4 text-[#38BDF8] shrink-0" />
          <span className="truncate">{isEn ? 'Windows / PC / Android' : 'تحميل: ويندوز وPC وأندرويد'}</span>
        </button>
      </div>
    </aside>
  );
};
