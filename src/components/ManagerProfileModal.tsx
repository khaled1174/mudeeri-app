import React, { useState } from 'react';
import { ManagerProfile, ManagerPersona } from '../types';
import {
  X,
  User,
  Check,
  RotateCcw,
  Trash2,
  LogOut,
  Volume2,
  Music2,
  Mic,
  Mail,
  Phone,
} from 'lucide-react';
import {
  getMessagingPreferences,
  saveMessagingPreferences,
  UserMessagingPrefs,
} from '../utils/emailOtp';
import {
  playClickSound,
  playStreakSound,
  SOUND_PACKS,
  SoundPackId,
  getSoundPack,
  previewSoundPack,
} from '../utils/soundEffects';
import {
  MALE_VOICE_PROFILES,
  MaleVoiceProfileId,
  getSelectedVoiceProfile,
  setSelectedVoiceProfile,
  playVoicePreview,
} from '../utils/speechSynthesis';
import confetti from 'canvas-confetti';
import { SupportedLanguage } from '../utils/i18n';

interface ManagerProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  manager: ManagerProfile;
  currentLanguage?: SupportedLanguage;
  onUpdateManager: (updated: ManagerProfile) => void;
  onResetDemoData?: () => void;
  onClearTasks?: () => void;
  onLogout?: () => void;
}

const AVATAR_OPTIONS = ['💼', '⚡', '👔', '🤖', '🎯', '🚀', '💎', '🦅', '🛡️', '🌐'];

export const ManagerProfileModal: React.FC<ManagerProfileModalProps> = ({
  isOpen,
  onClose,
  manager,
  currentLanguage = 'ar',
  onUpdateManager,
  onResetDemoData,
  onClearTasks,
  onLogout,
}) => {
  const isEn = currentLanguage !== 'ar';

  const [name, setName] = useState(manager.name);
  const [title, setTitle] = useState(manager.title);
  const [avatar, setAvatar] = useState(manager.avatar);
  const [userName, setUserName] = useState(manager.userName || '');
  const [persona, setPersona] = useState<ManagerPersona>(manager.persona || 'executive');
  const [voiceProfile, setVoiceProfile] = useState<MaleVoiceProfileId>(() =>
    getSelectedVoiceProfile()
  );
  const [soundPack, setSoundPackState] = useState<SoundPackId>(() => getSoundPack());
  const [msgPrefs, setMsgPrefs] = useState<UserMessagingPrefs>(() => getMessagingPreferences());

  if (!isOpen) return null;

  const handleSelectVoice = (id: MaleVoiceProfileId) => {
    setVoiceProfile(id);
    setSelectedVoiceProfile(id);
    playClickSound();
    playVoicePreview(id);
  };

  const handleSelectSoundPack = (pack: SoundPackId) => {
    setSoundPackState(pack);
    previewSoundPack(pack);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    playStreakSound();
    confetti({
      particleCount: 45,
      spread: 60,
      colors: ['#38BDF8', '#6366F1', '#22D3EE'],
    });

    saveMessagingPreferences({
      ...msgPrefs,
      preferredChannel:
        msgPrefs.emailAlerts && msgPrefs.phoneAlerts
          ? 'both'
          : msgPrefs.phoneAlerts
          ? 'sms'
          : 'email',
    });

    onUpdateManager({
      name: name.trim() || 'مدير أعمالي الذكي',
      title: title.trim() || 'المستشار التنفيذي الأول',
      avatar,
      persona,
      userName: userName.trim() || undefined,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4">
      <div className="marble-card-accent rounded-3xl p-5 sm:p-6 w-full max-w-md shadow-2xl text-start max-h-[90dvh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-sky-400/15 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-sky-400 via-blue-500 to-indigo-500 text-slate-950 flex items-center justify-center text-xl shadow-md font-bold">
              {avatar}
            </div>
            <div>
              <h3 className="text-base font-black text-white">
                {isEn ? 'Executive Identity & Audio' : 'الهوية القيادية والصوتيات'}
              </h3>
              <p className="text-[11px] text-slate-400">
                {isEn ? 'Personalize manager, male voice & sound pack' : 'تخصيص المدير، الأصوات الرجالية، وحزم التنبيهات'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1.5 rounded-xl hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Executive User Name */}
          <div>
            <label className="text-[11px] font-bold text-sky-300 block mb-1">
              {isEn ? 'Your Executive Name / Title' : 'اسمك أو اللقب القيادي'}
            </label>
            <div className="relative">
              <input
                type="text"
                placeholder={isEn ? 'e.g. CEO, Fahad, Dr. Sultan' : 'مثال: خالد، أبو فهد، المدير التنفيذي'}
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                className="w-full marble-card border border-sky-400/25 focus:border-sky-400 rounded-xl px-3 py-2.5 text-xs text-white placeholder:text-slate-500 outline-none"
              />
              <User className="w-4 h-4 text-slate-500 absolute left-3 top-3 pointer-events-none" />
            </div>
          </div>

          {/* AI Manager Name & Title */}
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-[11px] font-bold text-slate-300 block mb-1">
                {isEn ? 'AI Manager Name' : 'اسم المساعد الذكي'}
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full marble-card border border-sky-400/25 focus:border-sky-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-300 block mb-1">
                {isEn ? 'Manager Title' : 'المسمى الرسمي'}
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full marble-card border border-sky-400/25 focus:border-sky-400 rounded-xl px-3 py-2 text-xs text-white outline-none"
              />
            </div>
          </div>

          {/* Avatar Emoji Selector */}
          <div>
            <label className="text-[11px] font-bold text-slate-300 block mb-1.5">
              {isEn ? 'Choose Manager Icon' : 'أيقونة المدير الذكي'}
            </label>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
              {AVATAR_OPTIONS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => {
                    playClickSound();
                    setAvatar(emoji);
                  }}
                  className={`w-9 h-9 rounded-xl flex items-center justify-center text-lg transition-transform cursor-pointer shrink-0 ${
                    avatar === emoji
                      ? 'bg-gradient-to-tr from-sky-400 to-indigo-500 text-slate-950 scale-110 shadow-md ring-2 ring-sky-200'
                      : 'marble-card text-slate-300 hover:scale-105'
                  }`}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>

          {/* Male-Only Voice Profile Picker */}
          <div className="p-3 rounded-2xl bg-slate-950/60 border border-sky-400/20 space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-bold text-sky-300 flex items-center gap-1.5">
                <Mic className="w-3.5 h-3.5" />
                <span>
                  {isEn ? 'Male Executive Voices (Tap to Preview)' : 'الأصوات الرجالية المتاحة (اضغط للمعاينة)'}
                </span>
              </label>
              <span className="text-[9px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-400/30 font-bold">
                {isEn ? 'Male Only' : 'رجالي فقط 100%'}
              </span>
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {MALE_VOICE_PROFILES.map((vp) => {
                const active = voiceProfile === vp.id;
                return (
                  <button
                    key={vp.id}
                    type="button"
                    onClick={() => handleSelectVoice(vp.id)}
                    className={`p-2 rounded-xl border text-start flex items-center justify-between gap-2 transition-all cursor-pointer ${
                      active
                        ? 'border-sky-400 bg-sky-500/15 text-white'
                        : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-bold">{isEn ? vp.nameEn : vp.nameAr}</div>
                      <div className="text-[10px] text-slate-400">{isEn ? vp.titleEn : vp.titleAr}</div>
                    </div>
                    <Volume2 className={`w-4 h-4 shrink-0 ${active ? 'text-sky-400' : 'text-slate-500'}`} />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sound Effects Pack Picker */}
          <div className="p-3 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-2">
            <label className="text-[11px] font-bold text-slate-200 flex items-center gap-1.5">
              <Music2 className="w-3.5 h-3.5 text-indigo-400" />
              <span>{isEn ? 'UI Sound Effects Style' : 'حزم المؤثرات الصوتية والتنبيهات'}</span>
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {SOUND_PACKS.map((sp) => {
                const active = soundPack === sp.id;
                return (
                  <button
                    key={sp.id}
                    type="button"
                    onClick={() => handleSelectSoundPack(sp.id)}
                    className={`p-2 rounded-xl border text-start transition-all cursor-pointer ${
                      active
                        ? 'border-indigo-400 bg-indigo-500/15 text-white'
                        : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <div className="text-[11px] font-bold leading-tight">
                      {isEn ? sp.nameEn : sp.nameAr}
                    </div>
                    <div className="text-[9px] text-slate-400 mt-0.5 line-clamp-2">
                      {isEn ? sp.descEn : sp.descAr}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* User Messaging Preferences (Email & Number) + Universal AI Key */}
          <div className="p-3 rounded-2xl bg-slate-950/60 border border-sky-400/20 space-y-2.5">
            <label className="text-[11px] font-bold text-sky-300 block">
              {isEn ? 'Message & Alert Channels' : 'خيارات استلام الرسائل والتنبيهات'}
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  playClickSound();
                  setMsgPrefs((p) => ({ ...p, emailAlerts: !p.emailAlerts }));
                }}
                className={`p-2 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                  msgPrefs.emailAlerts
                    ? 'border-sky-400 bg-sky-500/15 text-sky-200'
                    : 'border-slate-800 bg-slate-900/60 text-slate-400'
                }`}
              >
                <Mail className="w-3.5 h-3.5" />
                <span>{isEn ? 'Email Messages' : 'رسائل على البريد'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  playClickSound();
                  setMsgPrefs((p) => ({ ...p, phoneAlerts: !p.phoneAlerts }));
                }}
                className={`p-2 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                  msgPrefs.phoneAlerts
                    ? 'border-emerald-400 bg-emerald-500/15 text-emerald-200'
                    : 'border-slate-800 bg-slate-900/60 text-slate-400'
                }`}
              >
                <Phone className="w-3.5 h-3.5" />
                <span>{isEn ? 'Phone Messages' : 'رسائل على الرقم'}</span>
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="email"
                dir="ltr"
                placeholder="Email (name@example.com)"
                value={msgPrefs.email}
                onChange={(e) => setMsgPrefs((p) => ({ ...p, email: e.target.value }))}
                className="w-full rounded-xl bg-slate-900 border border-slate-800 px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-sky-400"
              />
              <input
                type="tel"
                dir="ltr"
                placeholder="+966 5X XXX XXXX"
                value={msgPrefs.phone}
                onChange={(e) => setMsgPrefs((p) => ({ ...p, phone: e.target.value }))}
                className="w-full rounded-xl bg-slate-900 border border-slate-800 px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-emerald-400"
              />
            </div>
          </div>

          {/* Persona / Tone Selector */}
          <div>
            <label className="text-[11px] font-bold text-slate-300 block mb-1.5">
              {isEn ? 'Executive Advisory Tone' : 'أسلوب التوجيه التنفيذي'}
            </label>
            <div className="grid grid-cols-3 gap-2 text-xs">
              {[
                { id: 'executive' as ManagerPersona, title: '🎯 حاسم', sub: 'تركيز على النتائج' },
                { id: 'diplomatic' as ManagerPersona, title: '⚖️ متزن', sub: 'أسلوب دبلوماسي' },
                { id: 'energetic' as ManagerPersona, title: '⚡ تحفيزي', sub: 'إنجاز سريع' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    playClickSound();
                    setPersona(item.id);
                  }}
                  className={`p-2 rounded-xl border text-center transition-all cursor-pointer ${
                    persona === item.id
                      ? 'border-sky-400 bg-sky-500/15 text-sky-200 font-bold'
                      : 'marble-card text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span className="block font-bold text-[11px]">{item.title}</span>
                  <span className="text-[9px] text-slate-400 block mt-0.5">{item.sub}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Quick Management Helpers */}
          <div className="pt-2 border-t border-slate-800/80 space-y-2">
            <div className="flex items-center gap-2">
              {onResetDemoData && (
                <button
                  type="button"
                  onClick={() => {
                    playClickSound();
                    if (
                      window.confirm(
                        isEn
                          ? 'Reset agenda and goals to sample items?'
                          : 'هل تود تحميل جدول أعمال تجريبي جاهز؟'
                      )
                    ) {
                      onResetDemoData();
                      onClose();
                    }
                  }}
                  className="flex-1 marble-card py-2 px-2.5 rounded-xl text-[11px] text-sky-300 hover:text-sky-200 font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Sample Agenda' : 'تحميل أمثلة'}</span>
                </button>
              )}

              {onClearTasks && (
                <button
                  type="button"
                  onClick={() => {
                    playClickSound();
                    if (
                      window.confirm(
                        isEn
                          ? 'Clear all pending and completed tasks?'
                          : 'هل تود مسح كافة المهام والبدء بجدول فارغ؟'
                      )
                    ) {
                      onClearTasks();
                      onClose();
                    }
                  }}
                  className="flex-1 marble-card py-2 px-2.5 rounded-xl text-[11px] text-slate-400 hover:text-rose-400 font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Clear Tasks' : 'تفريغ المهام'}</span>
                </button>
              )}
            </div>

            {onLogout && (
              <button
                type="button"
                onClick={() => {
                  playClickSound();
                  if (
                    window.confirm(
                      isEn
                        ? 'Sign out and return to login screen?'
                        : 'هل تود تسجيل الخروج والعودة لشاشة الدخول؟'
                    )
                  ) {
                    onLogout();
                  }
                }}
                className="w-full marble-card py-2 px-3 rounded-xl text-[11px] text-rose-300 border border-rose-500/30 font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{isEn ? 'Sign Out' : 'تسجيل الخروج'}</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 marble-card text-slate-300 py-2.5 rounded-xl text-xs font-semibold cursor-pointer"
            >
              {isEn ? 'Cancel' : 'إلغاء'}
            </button>
            <button
              type="submit"
              className="flex-1 btn-accent py-2.5 rounded-xl text-xs cursor-pointer font-bold flex items-center justify-center gap-1"
            >
              <Check className="w-4 h-4 stroke-[2.5]" />
              <span>{isEn ? 'Save Settings' : 'حفظ التعديلات'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
