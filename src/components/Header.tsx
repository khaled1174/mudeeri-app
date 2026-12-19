import React, { useState } from 'react';
import { ManagerProfile, UserSubscription, VacationConfig } from '../types';
import {
  Moon,
  Sun,
  Smartphone,
  Monitor,
  Flame,
  Volume2,
  VolumeX,
  Crown,
  Megaphone,
  Timer,
  Palmtree,
  Mic,
  SlidersHorizontal,
  X,
  UserCheck,
} from 'lucide-react';
import { playClickSound } from '../utils/soundEffects';
import { SupportedLanguage, LANGUAGES, t } from '../utils/i18n';

interface HeaderProps {
  manager: ManagerProfile;
  unreadCount?: number;
  isMobileFrame: boolean;
  theme: 'dark' | 'light';
  soundEnabled: boolean;
  streak: number;
  subscription: UserSubscription;
  vacationConfig?: VacationConfig;
  currentLanguage: SupportedLanguage;
  onToggleFrame: () => void;
  onOpenFocusModal: () => void;
  onOpenVoiceModal?: () => void;
  onOpenSubscriptionModal: () => void;
  onOpenAnnouncement?: () => void;
  onOpenVacationModal?: () => void;
  onOpenLanguageModal: () => void;
  onOpenProfileModal?: () => void;
  onOpenFounderPanel?: () => void;
  onToggleTheme: () => void;
  onToggleSound: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  manager,
  isMobileFrame,
  theme,
  soundEnabled,
  streak,
  subscription,
  vacationConfig,
  currentLanguage,
  onToggleFrame,
  onOpenFocusModal,
  onOpenVoiceModal,
  onOpenSubscriptionModal,
  onOpenAnnouncement,
  onOpenVacationModal,
  onOpenLanguageModal,
  onOpenProfileModal,
  onOpenFounderPanel,
  onToggleTheme,
  onToggleSound,
}) => {
  const isEn = currentLanguage !== 'ar';
  const [controlsOpen, setControlsOpen] = useState(false);

  const getTrialDays = () => {
    if (!subscription.trialEndsAt) return 7;
    const diff = new Date(subscription.trialEndsAt).getTime() - Date.now();
    return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
  };

  const badgeLabel =
    subscription.tier === 'owner'
      ? t('founderBadge', currentLanguage)
      : subscription.isTrialActive
      ? `${t('trialDaysBadge', currentLanguage)} (${getTrialDays()})`
      : subscription.tier === 'vip'
      ? 'VIP'
      : 'Pro';

  return (
    <header className="sticky top-0 z-30 bg-[#050814]/88 backdrop-blur-xl border-b border-white/10 px-3 sm:px-5 py-2.5 transition-colors safe-top">
      {/* Sleek Single-Row App Header */}
      <div className="flex items-center justify-between gap-2 w-full">
        {/* Identity Pill (Opens Profile, Male Voices & Sound Packs) */}
        <button
          onClick={() => {
            playClickSound();
            onOpenProfileModal?.();
          }}
          className="flex items-center gap-2.5 rounded-2xl py-1 px-1.5 -ms-1.5 hover:bg-white/5 transition-all cursor-pointer text-start min-w-0 flex-1"
          title={isEn ? 'Identity, Voices & Sound Settings' : 'الهوية، الأصوات الرجالية، وحزم التنبيهات'}
        >
          <div className="relative shrink-0">
            <img
              src="./app-avatar.svg"
              alt="Mudeeri"
              className="w-9 h-9 rounded-xl shadow-md border border-sky-400/35"
            />
            <span className="absolute -bottom-0.5 -left-0.5 w-2.5 h-2.5 bg-emerald-400 border-2 border-[#050814] rounded-full" />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h1 className="font-black text-white text-xs sm:text-sm leading-tight truncate">
                {manager.userName ? manager.userName : t('appName', currentLanguage)}
              </h1>
              <span className="hidden xs:inline-flex items-center text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-sky-500/15 text-sky-300 border border-sky-400/25 shrink-0">
                {badgeLabel}
              </span>
            </div>
            <p className="text-[10px] text-slate-400 truncate mt-0.5">
              {manager.title || (isEn ? 'AI Executive Hub' : 'مركز القيادة التنفيذية')}
            </p>
          </div>
        </button>

        {/* Compact Action Cluster */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Founder-Only Panel Button */}
          {(subscription.isOwner || subscription.founderVerified) && onOpenFounderPanel && (
            <button
              onClick={() => {
                playClickSound();
                onOpenFounderPanel();
              }}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-2xl text-[11px] font-black transition-all cursor-pointer active:scale-95 bg-gradient-to-r from-amber-500/25 to-amber-400/15 text-amber-200 border border-amber-400/45 hover:border-amber-300"
              title={isEn ? 'Founder Control Panel & API Keys' : 'لوحة المؤسس وإعدادات الـ API Key'}
            >
              <Crown className="w-3.5 h-3.5 text-amber-300" />
              <span className="hidden sm:inline">{isEn ? 'Founder' : 'المؤسس'}</span>
            </button>
          )}

          {/* Direct Siri Voice Orb Trigger */}
          {onOpenVoiceModal && (
            <button
              onClick={() => {
                playClickSound();
                onOpenVoiceModal();
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-2xl text-[11px] font-black transition-all cursor-pointer active:scale-95 bg-gradient-to-r from-sky-400/20 to-indigo-500/20 text-sky-200 border border-sky-400/40 hover:border-sky-300"
              title={isEn ? 'Open Siri Voice Assistant' : 'المساعد الصوتي التفاعلي'}
            >
              <Mic className="w-3.5 h-3.5 text-sky-400 animate-pulse" />
              <span>{isEn ? 'Siri AI' : 'تحدث'}</span>
            </button>
          )}

          {/* Focus Timer Quick Action */}
          <button
            onClick={() => {
              playClickSound();
              onOpenFocusModal();
            }}
            className="btn-accent flex items-center gap-1 px-2.5 py-1.5 rounded-2xl text-[11px] cursor-pointer active:scale-95"
            title={isEn ? 'Focus Session' : 'جلسة تركيز'}
          >
            <Timer className="w-3.5 h-3.5 stroke-[2.3]" />
            <span className="hidden sm:inline">{isEn ? 'Focus' : 'تركيز'}</span>
          </button>

          {/* Desktop Quick Inline Badges (optional on wide screens) */}
          <button
            onClick={() => {
              playClickSound();
              onOpenLanguageModal();
            }}
            className="hidden lg:flex items-center gap-1 bg-slate-900/90 hover:bg-slate-800 text-slate-200 border border-white/10 px-2.5 py-1.5 rounded-2xl text-[11px] font-bold cursor-pointer"
          >
            <span>{LANGUAGES[currentLanguage]?.flag || '🌐'}</span>
            <span>{LANGUAGES[currentLanguage]?.nativeName || 'Lang'}</span>
          </button>

          {/* Control Center Drawer Trigger */}
          <button
            onClick={() => {
              playClickSound();
              setControlsOpen(!controlsOpen);
            }}
            aria-label={isEn ? 'Executive Control Center' : 'لوحة التحكم السريعة'}
            className={`p-2 rounded-2xl border transition-all cursor-pointer relative ${
              controlsOpen
                ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                : 'bg-slate-900/80 border-white/10 text-slate-300 hover:border-sky-400/40'
            }`}
          >
            {controlsOpen ? (
              <X className="w-4 h-4" />
            ) : (
              <SlidersHorizontal className="w-4 h-4" />
            )}
            {vacationConfig?.isActive && !controlsOpen && (
              <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-400" />
            )}
          </button>
        </div>
      </div>

      {/* Sleek Slide-Down Bento Control Center (Language, Voices, Sound, Theme, Leave, Plan) */}
      {controlsOpen && (
        <div className="mt-2.5 p-3 rounded-3xl bento-card border border-sky-400/25 shadow-2xl animate-fadeIn">
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 text-[11px] font-bold">
            {/* Language */}
            <button
              onClick={() => {
                playClickSound();
                setControlsOpen(false);
                onOpenLanguageModal();
              }}
              className="p-2.5 rounded-2xl bg-slate-950/75 border border-white/10 hover:border-sky-400/50 text-slate-200 flex flex-col items-center gap-1 cursor-pointer"
            >
              <span className="text-base leading-none">{LANGUAGES[currentLanguage]?.flag || '🌐'}</span>
              <span>{LANGUAGES[currentLanguage]?.nativeName || 'اللغة'}</span>
            </button>

            {/* Male Voices & Sound Packs */}
            <button
              onClick={() => {
                playClickSound();
                setControlsOpen(false);
                onOpenProfileModal?.();
              }}
              className="p-2.5 rounded-2xl bg-slate-950/75 border border-white/10 hover:border-sky-400/50 text-sky-300 flex flex-col items-center gap-1 cursor-pointer"
            >
              <UserCheck className="w-4 h-4" />
              <span>{isEn ? 'Male Voices' : 'الأصوات والصوتيات'}</span>
            </button>

            {/* Sound Mute Toggle */}
            <button
              onClick={() => {
                playClickSound();
                onToggleSound();
              }}
              className="p-2.5 rounded-2xl bg-slate-950/75 border border-white/10 hover:border-sky-400/50 text-slate-200 flex flex-col items-center gap-1 cursor-pointer"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-sky-400" />
              ) : (
                <VolumeX className="w-4 h-4 text-slate-500" />
              )}
              <span>{soundEnabled ? (isEn ? 'Sound: ON' : 'الصوت: مفعّل') : isEn ? 'Muted' : 'صامت'}</span>
            </button>

            {/* Theme Toggle */}
            <button
              onClick={() => {
                playClickSound();
                onToggleTheme();
              }}
              className="p-2.5 rounded-2xl bg-slate-950/75 border border-white/10 hover:border-sky-400/50 text-slate-200 flex flex-col items-center gap-1 cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-sky-300" />
              ) : (
                <Moon className="w-4 h-4 text-indigo-400" />
              )}
              <span>{theme === 'dark' ? (isEn ? 'Light Mode' : 'الوضع النهاري') : isEn ? 'Dark Mode' : 'الوضع الليلي'}</span>
            </button>

            {/* Vacation Mode */}
            {onOpenVacationModal && (
              <button
                onClick={() => {
                  playClickSound();
                  setControlsOpen(false);
                  onOpenVacationModal();
                }}
                className={`p-2.5 rounded-2xl border flex flex-col items-center gap-1 cursor-pointer ${
                  vacationConfig?.isActive
                    ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                    : 'bg-slate-950/75 border-white/10 text-slate-200 hover:border-sky-400/50'
                }`}
              >
                <Palmtree className="w-4 h-4 text-emerald-400" />
                <span>{isEn ? 'Vacation' : 'وضع الإجازة'}</span>
              </button>
            )}

            {/* Subscription / VIP */}
            <button
              onClick={() => {
                playClickSound();
                setControlsOpen(false);
                onOpenSubscriptionModal();
              }}
              className="p-2.5 rounded-2xl bg-slate-950/75 border border-white/10 hover:border-sky-400/50 text-sky-300 flex flex-col items-center gap-1 cursor-pointer"
            >
              <Crown className="w-4 h-4" />
              <span className="truncate max-w-full">{badgeLabel}</span>
            </button>

            {/* Founder Console (Founder Only) */}
            {(subscription.isOwner || subscription.founderVerified) && onOpenFounderPanel && (
              <button
                onClick={() => {
                  playClickSound();
                  setControlsOpen(false);
                  onOpenFounderPanel();
                }}
                className="p-2.5 rounded-2xl bg-amber-500/15 border border-amber-400/40 hover:border-amber-300 text-amber-200 flex flex-col items-center gap-1 cursor-pointer"
              >
                <Crown className="w-4 h-4 text-amber-300" />
                <span>{isEn ? 'Founder Panel' : 'لوحة المؤسس'}</span>
              </button>
            )}

            {/* Announcement */}
            {onOpenAnnouncement && (
              <button
                onClick={() => {
                  playClickSound();
                  setControlsOpen(false);
                  onOpenAnnouncement();
                }}
                className="p-2.5 rounded-2xl bg-slate-950/75 border border-white/10 hover:border-sky-400/50 text-slate-200 flex flex-col items-center gap-1 cursor-pointer"
              >
                <Megaphone className="w-4 h-4 text-indigo-400" />
                <span>{isEn ? 'Updates' : 'التحديثات'}</span>
              </button>
            )}

            {/* Streak & View Toggle */}
            <button
              onClick={() => {
                playClickSound();
                onToggleFrame();
              }}
              className="p-2.5 rounded-2xl bg-slate-950/75 border border-white/10 hover:border-sky-400/50 text-slate-200 flex flex-col items-center gap-1 cursor-pointer"
            >
              {isMobileFrame ? (
                <Monitor className="w-4 h-4 text-sky-400" />
              ) : (
                <Smartphone className="w-4 h-4 text-sky-400" />
              )}
              <span>
                <Flame className="w-3 h-3 inline text-amber-400 mr-0.5" />
                {streak}d • {isMobileFrame ? (isEn ? 'Wide' : 'كامل') : isEn ? 'Frame' : 'إطار'}
              </span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
