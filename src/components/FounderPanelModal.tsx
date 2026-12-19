import React, { useState } from 'react';
import {
  CheckCircle2,
  Cpu,
  Crown,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Save,
  ShieldCheck,
  Sparkles,
  Users,
  Wand2,
  X,
  Zap,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import {
  ChatMessage,
  Goal,
  SubscriptionTier,
  Task,
  UserSubscription,
} from '../types';
import { isFounderCodeMatch } from '../utils/security';
import {
  FounderAiConfig,
  FounderAiProvider,
  generateFounderExecutiveBriefing,
  getFounderAiConfig,
  saveFounderAiConfig,
  testFounderAiConnection,
} from '../utils/universalAi';
import { getNeuralTtsKeys, saveNeuralTtsKeys } from '../utils/speechSynthesis';
import { getRegisteredContacts } from '../utils/emailOtp';
import { playClickSound, playStreakSound } from '../utils/soundEffects';

interface FounderPanelModalProps {
  isOpen: boolean;
  onClose: () => void;
  subscription: UserSubscription;
  onUpdateSubscription: (sub: UserSubscription) => void;
  tasks: Task[];
  goals: Goal[];
  messages: ChatMessage[];
  currentLanguage: string;
  onOpenBillingModal: () => void;
}

type FounderTab = 'ai' | 'exclusives' | 'users';

export const FounderPanelModal: React.FC<FounderPanelModalProps> = ({
  isOpen,
  onClose,
  subscription,
  onUpdateSubscription,
  tasks,
  goals,
  messages,
  currentLanguage,
  onOpenBillingModal,
}) => {
  const isEn = currentLanguage !== 'ar';
  const isFounderUnlocked = Boolean(subscription.isOwner || subscription.founderVerified);

  const [activeTab, setActiveTab] = useState<FounderTab>('ai');
  const [founderCode, setFounderCode] = useState('');
  const [unlockError, setUnlockError] = useState('');

  const [aiConfig, setAiConfig] = useState<FounderAiConfig>(() => getFounderAiConfig());
  const [openaiTtsKey, setOpenaiTtsKey] = useState(() => getNeuralTtsKeys().openaiApiKey || '');
  const [elevenTtsKey, setElevenTtsKey] = useState(() => getNeuralTtsKeys().elevenlabsApiKey || '');
  const [showKeys, setShowKeys] = useState(false);

  const [saveFeedback, setSaveFeedback] = useState('');
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; providerUsed: string; message: string } | null>(null);

  const [briefingLoading, setBriefingLoading] = useState(false);
  const [briefingText, setBriefingText] = useState('');

  if (!isOpen) return null;

  const handleUnlockFounder = async (e: React.FormEvent) => {
    e.preventDefault();
    setUnlockError('');
    const ok = await isFounderCodeMatch(founderCode);
    if (!ok) {
      setUnlockError(isEn ? 'Invalid Founder Code.' : 'كود المؤسس غير صحيح. هذه اللوحة مخصصة للمؤسس فقط.');
      return;
    }
    playStreakSound();
    confetti({ particleCount: 75, spread: 70, origin: { y: 0.6 }, colors: ['#38BDF8', '#F59E0B', '#10B981'] });
    onUpdateSubscription({
      ...subscription,
      tier: 'owner',
      planName: 'عضوية المؤسس الذهبية',
      price: 0,
      isOwner: true,
      founderVerified: true,
      badge: '👑 المؤسس (VIP مجاني مدى الحياة)',
      hasCompletedOnboarding: true,
      isTrialActive: false,
    });
    setFounderCode('');
  };

  const handleSaveAiSettings = (e: React.FormEvent) => {
    e.preventDefault();
    saveFounderAiConfig(aiConfig);
    saveNeuralTtsKeys({
      openaiApiKey: openaiTtsKey.trim() || undefined,
      elevenlabsApiKey: elevenTtsKey.trim() || undefined,
    });
    playStreakSound();
    setSaveFeedback(
      isEn
        ? 'API Keys and Founder AI settings saved securely in this browser.'
        : 'تم حفظ مفاتيح الـ API وإعدادات ذكاء المؤسس بنجاح!'
    );
    setTimeout(() => setSaveFeedback(''), 3500);
  };

  const handleTestConnection = async () => {
    setTesting(true);
    setTestResult(null);
    saveFounderAiConfig(aiConfig);
    const res = await testFounderAiConnection(aiConfig);
    setTestResult(res);
    setTesting(false);
  };

  const handleGenerateBriefing = async () => {
    setBriefingLoading(true);
    setBriefingText('');
    const text = await generateFounderExecutiveBriefing(tasks, goals, currentLanguage);
    setBriefingText(text);
    setBriefingLoading(false);
  };

  const handleSwitchPreviewTier = (tier: SubscriptionTier) => {
    playClickSound();
    if (tier === 'owner') {
      onUpdateSubscription({
        ...subscription,
        tier: 'owner',
        planName: 'عضوية المؤسس الذهبية',
        price: 0,
        isOwner: true,
        founderVerified: true,
        badge: '👑 المؤسس (VIP مجاني مدى الحياة)',
      });
      return;
    }
    const labels: Record<Exclude<SubscriptionTier, 'owner'>, { name: string; price: number; badge: string }> = {
      vip: { name: 'باقة كبار الشخصيات VIP (معاينة)', price: 15, badge: '👑 VIP' },
      standard: { name: 'باقة رواد الأعمال Pro (معاينة)', price: 10, badge: '⚡ Pro' },
      free: { name: 'الباقة الأساسية المجانية (معاينة)', price: 0, badge: '🎁 مجاني' },
    };
    const meta = labels[tier];
    onUpdateSubscription({
      ...subscription,
      tier,
      planName: meta.name,
      price: meta.price,
      isOwner: false,
      founderVerified: true,
      badge: meta.badge,
    });
  };

  const handleExportBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      app: 'Mudeeri Founder Backup',
      tasks,
      goals,
      messages,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mudeeri-founder-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const contacts = getRegisteredContacts();
  const hasAnyAiKey = Boolean(
    aiConfig.geminiApiKey.trim() || aiConfig.openaiApiKey.trim() || aiConfig.openrouterApiKey.trim()
  );

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-3 sm:p-4">
      <div className="marble-card-accent border border-amber-400/35 rounded-3xl p-5 sm:p-6 w-full max-w-2xl shadow-2xl text-start max-h-[92dvh] overflow-y-auto">
        {/* Top Bar */}
        <div className="flex items-center justify-between pb-3.5 border-b border-amber-400/20 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-400/25 to-sky-500/25 border border-amber-400/40 flex items-center justify-center text-amber-300">
              <Crown className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-white flex items-center gap-2">
                <span>{isEn ? 'Founder Control Panel' : 'لوحة تحكم المؤسس الخاصة'}</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/30">
                  {isEn ? 'Founder Only' : 'للمؤسس فقط'}
                </span>
              </h2>
              <p className="text-[11px] text-slate-400">
                {isEn
                  ? 'Manage AI API keys, Founder-only tools, and subscriber insights'
                  : 'إدارة مفاتيح الذكاء الاصطناعي (API Key)، الميزات الحصرية للمؤسس، ومعاينة الباقات'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1.5 rounded-xl hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Locked Screen if not Founder */}
        {!isFounderUnlocked ? (
          <form onSubmit={handleUnlockFounder} className="py-6 space-y-4 max-w-md mx-auto text-center">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-500/15 border border-amber-400/35 flex items-center justify-center text-amber-300">
              <Lock className="w-7 h-7" />
            </div>
            <h3 className="text-base font-bold text-white">
              {isEn ? 'Founder Verification Required' : 'هذه اللوحة محمية للمؤسس فقط'}
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              {isEn
                ? 'Enter the Founder secret code to unlock API Key configuration and Founder-only tools.'
                : 'أدخل كود المؤسس لفتح لوحة التحكم الخاصة وإضافة مفتاح الـ API واستخدام الميزات الحصرية.'}
            </p>
            <input
              type="password"
              dir="ltr"
              value={founderCode}
              onChange={(e) => setFounderCode(e.target.value)}
              placeholder={isEn ? 'Founder Secret Code...' : 'أدخل كود المؤسس...'}
              className="w-full rounded-xl bg-slate-900 border border-amber-400/40 px-4 py-2.5 text-sm text-white text-center outline-none focus:border-amber-300"
            />
            {unlockError && <p className="text-xs text-rose-400 font-semibold">{unlockError}</p>}
            <button
              type="submit"
              className="w-full btn-gold py-2.5 rounded-xl text-xs font-extrabold cursor-pointer flex items-center justify-center gap-2"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{isEn ? 'Unlock Founder Panel' : 'فتح لوحة المؤسس'}</span>
            </button>
          </form>
        ) : (
          <>
            {/* Navigation Tabs */}
            <div className="grid grid-cols-3 gap-2 mb-5 bg-slate-950/70 p-1.5 rounded-2xl border border-white/10">
              {[
                { id: 'ai' as FounderTab, icon: KeyRound, labelAr: 'الذكاء و الـ API Key', labelEn: 'AI & API Key' },
                { id: 'exclusives' as FounderTab, icon: Wand2, labelAr: 'ميزات المؤسس', labelEn: 'Founder Tools' },
                { id: 'users' as FounderTab, icon: Users, labelAr: 'المشتركون والدفع', labelEn: 'Users & Billing' },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      playClickSound();
                      setActiveTab(tab.id);
                    }}
                    className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
                      active
                        ? 'bg-gradient-to-r from-amber-500/25 to-sky-500/20 text-amber-200 border border-amber-400/40'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{isEn ? tab.labelEn : tab.labelAr}</span>
                  </button>
                );
              })}
            </div>

            {/* TAB 1: AI & API KEY */}
            {activeTab === 'ai' && (
              <form onSubmit={handleSaveAiSettings} className="space-y-4">
                <div className="p-3.5 rounded-2xl bg-slate-950/75 border border-sky-400/25 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <Cpu className="w-5 h-5 text-sky-400" />
                    <div>
                      <div className="text-xs font-bold text-white">
                        {isEn ? 'AI Engine Status' : 'حالة محرك الذكاء الاصطناعي'}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {hasAnyAiKey
                          ? isEn
                            ? `Connected with custom Founder API Key (${aiConfig.model})`
                            : `مربوط بمفتاح API الخاص بك (${aiConfig.model})`
                          : isEn
                            ? 'Using free fallback mode until you add your API Key below'
                            : 'يعمل بالوضع المجاني الاحتياطي — أضف مفتاح الـ API بالأسفل لتفعيل ذكائك المباشر'}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowKeys((s) => !s)}
                    className="px-2.5 py-1.5 rounded-xl bg-slate-900 border border-white/10 text-[11px] text-slate-300 flex items-center gap-1 cursor-pointer hover:text-white"
                  >
                    {showKeys ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    <span>{showKeys ? (isEn ? 'Hide' : 'إخفاء') : isEn ? 'Show' : 'إظهار'}</span>
                  </button>
                </div>

                {/* Provider & Model */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                      {isEn ? 'Preferred AI Provider' : 'مزود الذكاء الاصطناعي النشط'}
                    </label>
                    <select
                      value={aiConfig.provider}
                      onChange={(e) =>
                        setAiConfig((c) => ({ ...c, provider: e.target.value as FounderAiProvider }))
                      }
                      className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white outline-none focus:border-sky-400"
                    >
                      <option value="auto">{isEn ? 'Auto (Detect Saved Key)' : 'تلقائي (حسب المفتاح المحفوظ)'}</option>
                      <option value="gemini">Google Gemini (AIzaSy...)</option>
                      <option value="openai">OpenAI ChatGPT (sk-...)</option>
                      <option value="openrouter">OpenRouter Unified (GPT + Claude + Gemini)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                      {isEn ? 'Model ID' : 'اسم الموديل (Model)'}
                    </label>
                    <input
                      dir="ltr"
                      list="founder-model-presets"
                      value={aiConfig.model}
                      onChange={(e) => setAiConfig((c) => ({ ...c, model: e.target.value }))}
                      placeholder="gemini-2.5-flash"
                      className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white font-mono outline-none focus:border-sky-400"
                    />
                    <datalist id="founder-model-presets">
                      <option value="gemini-2.5-flash" />
                      <option value="gemini-2.5-pro" />
                      <option value="gpt-4o-mini" />
                      <option value="gpt-4o" />
                      <option value="openai/gpt-6.2-sol" />
                      <option value="anthropic/claude-sonnet-5.5" />
                      <option value="google/gemini-4-hydrogen" />
                    </datalist>
                  </div>
                </div>

                {/* API Key Fields */}
                <div className="space-y-2.5 p-3.5 rounded-2xl bg-slate-950/60 border border-white/10">
                  <div>
                    <label className="block text-[11px] font-bold text-sky-300 mb-1">
                      Google Gemini API Key
                    </label>
                    <input
                      type={showKeys ? 'text' : 'password'}
                      dir="ltr"
                      value={aiConfig.geminiApiKey}
                      onChange={(e) => setAiConfig((c) => ({ ...c, geminiApiKey: e.target.value }))}
                      placeholder="AIzaSy..."
                      className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white font-mono outline-none focus:border-sky-400"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-bold text-emerald-300 mb-1">
                        OpenAI API Key (ChatGPT)
                      </label>
                      <input
                        type={showKeys ? 'text' : 'password'}
                        dir="ltr"
                        value={aiConfig.openaiApiKey}
                        onChange={(e) => setAiConfig((c) => ({ ...c, openaiApiKey: e.target.value }))}
                        placeholder="sk-..."
                        className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white font-mono outline-none focus:border-emerald-400"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-amber-300 mb-1">
                        OpenRouter API Key (كل النماذج)
                      </label>
                      <input
                        type={showKeys ? 'text' : 'password'}
                        dir="ltr"
                        value={aiConfig.openrouterApiKey}
                        onChange={(e) => setAiConfig((c) => ({ ...c, openrouterApiKey: e.target.value }))}
                        placeholder="sk-or-v1-..."
                        className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white font-mono outline-none focus:border-amber-400"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 border-t border-slate-800/80">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 mb-1">
                        OpenAI Voice TTS Key ({isEn ? 'Optional' : 'اختياري للصوت'})
                      </label>
                      <input
                        type={showKeys ? 'text' : 'password'}
                        dir="ltr"
                        value={openaiTtsKey}
                        onChange={(e) => setOpenaiTtsKey(e.target.value)}
                        placeholder="sk-..."
                        className="w-full rounded-xl bg-slate-900 border border-slate-800 px-3 py-1.5 text-[11px] text-white font-mono outline-none focus:border-sky-400"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 mb-1">
                        ElevenLabs Voice Key ({isEn ? 'Optional' : 'اختياري للصوت'})
                      </label>
                      <input
                        type={showKeys ? 'text' : 'password'}
                        dir="ltr"
                        value={elevenTtsKey}
                        onChange={(e) => setElevenTtsKey(e.target.value)}
                        placeholder="xi-..."
                        className="w-full rounded-xl bg-slate-900 border border-slate-800 px-3 py-1.5 text-[11px] text-white font-mono outline-none focus:border-sky-400"
                      />
                    </div>
                  </div>
                </div>

                {/* Custom Founder System Prompt & Unrestricted Toggle */}
                <div className="space-y-2">
                  <label className="block text-[11px] font-bold text-slate-300">
                    {isEn ? 'Founder Custom AI Instructions (System Prompt)' : 'تعليمات خاصة للمدير الذكي (توجيه المؤسس)'}
                  </label>
                  <textarea
                    rows={2}
                    value={aiConfig.customSystemPrompt}
                    onChange={(e) => setAiConfig((c) => ({ ...c, customSystemPrompt: e.target.value }))}
                    placeholder={
                      isEn
                        ? 'Example: Answer concisely in bullet points and prioritize business ROI...'
                        : 'مثال: خاطبني بصفتي المؤسس، ورتب الإجابات في نقاط تنفيذية مختصرة...'
                    }
                    className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white outline-none focus:border-sky-400"
                  />
                  <label className="flex items-center gap-2 text-xs text-amber-200 cursor-pointer select-none pt-1">
                    <input
                      type="checkbox"
                      checked={aiConfig.unrestrictedForFounder}
                      onChange={(e) => setAiConfig((c) => ({ ...c, unrestrictedForFounder: e.target.checked }))}
                      className="accent-amber-400 w-4 h-4"
                    />
                    <span>
                      {isEn
                        ? 'Founder Exclusive: Unlock full AI answers (disable coding/topic filters for Founder)'
                        : 'ميزة حصرية للمؤسس: فتح الذكاء الاصطناعي الشامل بدون قيود البرمجة للمؤسس فقط'}
                    </span>
                  </label>
                </div>

                {saveFeedback && (
                  <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 text-xs font-bold flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{saveFeedback}</span>
                  </div>
                )}

                {testResult && (
                  <div
                    className={`p-3 rounded-xl border text-xs leading-relaxed ${
                      testResult.ok
                        ? 'bg-emerald-500/10 border-emerald-400/35 text-emerald-200'
                        : 'bg-rose-500/10 border-rose-400/35 text-rose-200'
                    }`}
                  >
                    <div className="font-bold mb-1">
                      {testResult.ok ? `✅ نجح الاتصال عبر ${testResult.providerUsed}` : '❌ فشل اختبار الاتصال'}
                    </div>
                    <div>{testResult.message}</div>
                  </div>
                )}

                <div className="flex flex-wrap gap-2.5 pt-1">
                  <button
                    type="submit"
                    className="flex-1 btn-gold py-2.5 px-4 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>{isEn ? 'Save API Key & Settings' : 'حفظ مفتاح الـ API والإعدادات'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={testing}
                    onClick={handleTestConnection}
                    className="px-4 py-2.5 rounded-xl border border-sky-400/40 bg-sky-500/15 text-sky-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer hover:bg-sky-500/25 disabled:opacity-50"
                  >
                    <Zap className="w-4 h-4" />
                    <span>{testing ? (isEn ? 'Testing...' : 'جاري الاختبار...') : isEn ? 'Test API Key' : 'اختبار الـ API'}</span>
                  </button>
                </div>
              </form>
            )}

            {/* TAB 2: FOUNDER EXCLUSIVES */}
            {activeTab === 'exclusives' && (
              <div className="space-y-4">
                {/* AI Briefing Card */}
                <div className="p-4 rounded-2xl bg-slate-950/75 border border-amber-400/30 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-amber-300 flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4" />
                        <span>{isEn ? 'Founder AI Executive Briefing' : 'الموجز التنفيذي الذكي للمؤسس'}</span>
                      </h3>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {isEn
                          ? 'Uses your Founder API Key to analyze all pending tasks and strategic goals.'
                          : 'يحلل مهامك وأهدافك الحالية بمفتاحك ويعطيك خطة عمل تنفيذية فورية.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={briefingLoading}
                      onClick={handleGenerateBriefing}
                      className="btn-gold px-3.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer shrink-0 disabled:opacity-50"
                    >
                      {briefingLoading ? (isEn ? 'Analyzing...' : 'جاري التحليل...') : isEn ? 'Generate Brief' : 'توليد الخطة الآن'}
                    </button>
                  </div>

                  {briefingText && (
                    <div className="p-3.5 rounded-xl bg-slate-900/90 border border-white/10 text-xs leading-relaxed text-slate-200 whitespace-pre-wrap">
                      {briefingText}
                    </div>
                  )}
                </div>

                {/* Plan Preview Switcher */}
                <div className="p-4 rounded-2xl bg-slate-950/75 border border-white/10 space-y-2.5">
                  <h3 className="text-xs font-bold text-sky-300">
                    {isEn ? 'Founder Plan Preview Mode' : 'معاينة باقات المشتركين (للمؤسس فقط)'}
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    {isEn
                      ? 'Test how Free, Pro, or VIP subscribers view the app, and return to Owner anytime.'
                      : 'جرّب شكل التطبيق كما يراه المشتركون ثم عد لوضع المؤسس بضغطة واحدة.'}
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {[
                      { id: 'owner' as SubscriptionTier, label: '👑 المؤسس' },
                      { id: 'vip' as SubscriptionTier, label: 'VIP ($15)' },
                      { id: 'standard' as SubscriptionTier, label: 'Pro ($10)' },
                      { id: 'free' as SubscriptionTier, label: 'مجاني' },
                    ].map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => handleSwitchPreviewTier(p.id)}
                        className={`py-2 px-3 rounded-xl text-xs font-bold border cursor-pointer transition-all ${
                          subscription.tier === p.id
                            ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                            : 'bg-slate-900 border-white/10 text-slate-300 hover:border-sky-400/40'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Full JSON Backup */}
                <div className="p-4 rounded-2xl bg-slate-950/75 border border-white/10 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold text-white">
                      {isEn ? 'Export Full Founder Backup' : 'نسخ احتياطي كامل لبيانات التطبيق'}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {isEn
                        ? `${tasks.length} tasks, ${goals.length} goals, ${messages.length} chat messages`
                        : `${tasks.length} مهمة، ${goals.length} هدف، ${messages.length} رسالة محفوظة`}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleExportBackup}
                    className="px-3.5 py-2 rounded-xl border border-emerald-400/40 bg-emerald-500/15 text-emerald-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer hover:bg-emerald-500/25"
                  >
                    <Download className="w-4 h-4" />
                    <span>{isEn ? 'Export JSON' : 'تحميل نسخة JSON'}</span>
                  </button>
                </div>
              </div>
            )}

            {/* TAB 3: USERS & BILLING */}
            {activeTab === 'users' && (
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-2.5">
                  <div className="p-3 rounded-2xl bg-slate-950/75 border border-white/10 text-center">
                    <div className="text-[10px] text-slate-400">{isEn ? 'Tasks' : 'المهام'}</div>
                    <div className="text-lg font-extrabold text-white mt-0.5">{tasks.length}</div>
                  </div>
                  <div className="p-3 rounded-2xl bg-slate-950/75 border border-white/10 text-center">
                    <div className="text-[10px] text-slate-400">{isEn ? 'Goals' : 'الأهداف'}</div>
                    <div className="text-lg font-extrabold text-sky-300 mt-0.5">{goals.length}</div>
                  </div>
                  <div className="p-3 rounded-2xl bg-slate-950/75 border border-white/10 text-center">
                    <div className="text-[10px] text-slate-400">{isEn ? 'Registered' : 'المسجلون'}</div>
                    <div className="text-lg font-extrabold text-amber-300 mt-0.5">{contacts.length}</div>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-950/75 border border-white/10 space-y-2">
                  <div className="text-xs font-bold text-sky-300">
                    {isEn ? 'Local Registered Contacts' : `سجل جهات التواصل المسجلة (${contacts.length})`}
                  </div>
                  {contacts.length === 0 ? (
                    <p className="text-[11px] text-slate-400">
                      {isEn
                        ? 'No subscriber contacts saved on this browser yet.'
                        : 'لا توجد حسابات مشتركين مسجلة على هذا المتصفح حتى الآن.'}
                    </p>
                  ) : (
                    <div className="space-y-1.5 max-h-40 overflow-y-auto">
                      {contacts.map((c) => (
                        <div
                          key={`${c.email}-${c.registeredAt}`}
                          className="p-2 rounded-xl bg-slate-900 border border-white/10 text-[11px] flex items-center justify-between gap-2"
                        >
                          <div className="truncate">
                            <span className="font-bold text-white">{c.name}</span> —{' '}
                            <span className="text-sky-300">{c.email}</span>
                          </div>
                          <span className="text-[10px] text-slate-400 shrink-0" dir="ltr">
                            {c.phone || new Date(c.registeredAt).toLocaleDateString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenBillingModal();
                  }}
                  className="w-full btn-gold-outline py-2.5 rounded-xl text-xs font-bold cursor-pointer"
                >
                  {isEn
                    ? 'Open Payment Gateways (Moyasar / Tap) & EmailJS Setup'
                    : 'فتح إعدادات بوابات الدفع (IBAN / Moyasar) وربط EmailJS'}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
