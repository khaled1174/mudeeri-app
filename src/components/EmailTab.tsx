import React, { useState, useEffect } from 'react';
import {
  Mail,
  Send,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
  MessageCircle,
  Link2,
  MapPin,
  UserPlus,
  Trash2,
  Copy,
  RefreshCw,
  CalendarPlus,
  ExternalLink,
  Check,
  ArrowUpRight,
} from 'lucide-react';
import { Task } from '../types';
import confetti from 'canvas-confetti';
import { SupportedLanguage } from '../utils/i18n';
import { playClickSound, playTaskCompleteSound } from '../utils/soundEffects';
import { safeJsonParse, sanitizeInput } from '../utils/security';
import {
  ConnectedAccountsState,
  ExecutiveContact,
  AnalyzedCommResult,
  LiveGmailMessage,
  loadConnectedAccounts,
  saveConnectedAccounts,
  smartAnalyzeMessageOrRoute,
  buildWhatsAppUrl,
  buildGmailComposeUrl,
  buildMailtoUrl,
  fetchLiveGmailMessagesWithGIS,
} from '../utils/integrations';

interface EmailItem {
  id: string;
  senderName: string;
  senderEmail: string;
  channel: 'gmail' | 'email' | 'whatsapp';
  subject: string;
  preview: string;
  time: string;
  category: 'urgent' | 'action_needed' | 'travel_route' | 'info';
  managerSummary: string;
  suggestedAction?: {
    taskTitle: string;
    taskDate: string;
    taskTime: string;
    priority: 'urgent' | 'high' | 'medium';
    category: 'meeting' | 'work' | 'personal';
  };
  draftReply: string;
  handled?: boolean;
}

interface EmailTabProps {
  currentLanguage?: SupportedLanguage;
  onAddTask: (task: Task) => void;
  onBack?: () => void;
}

const STORAGE_KEY = 'mudeeri_smart_inbox_v2';

export const EmailTab: React.FC<EmailTabProps> = ({ currentLanguage = 'ar', onAddTask }) => {
  const isEn = currentLanguage !== 'ar';

  const [accounts, setAccounts] = useState<ConnectedAccountsState>(() => loadConnectedAccounts());
  const [showAccountsPanel, setShowAccountsPanel] = useState<boolean>(
    () => !loadConnectedAccounts().gmailConnected && !loadConnectedAccounts().whatsappConnected
  );

  // Saved inbox feed (starts clean for new users, no fake clutter)
  const [items, setItems] = useState<EmailItem[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return safeJsonParse<EmailItem[]>(saved, []);
  });

  // Smart Message + Route Analyzer state
  const [channel, setChannel] = useState<'whatsapp' | 'gmail' | 'email'>('whatsapp');
  const [senderName, setSenderName] = useState('');
  const [senderTarget, setSenderTarget] = useState('');
  const [rawMessage, setRawMessage] = useState('');
  const [routeContext, setRouteContext] = useState('');
  const [analysis, setAnalysis] = useState<AnalyzedCommResult | null>(null);
  const [selectedTone, setSelectedTone] = useState<'diplomatic' | 'concise' | 'reschedule'>('diplomatic');
  const [editableReply, setEditableReply] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Contact quick add
  const [newContactName, setNewContactName] = useState('');
  const [newContactRole, setNewContactRole] = useState('');
  const [newContactPhone, setNewContactPhone] = useState('');
  const [newContactEmail, setNewContactEmail] = useState('');
  const [showAddContact, setShowAddContact] = useState(false);

  // Live Gmail OAuth sync state
  const [gmailSyncLoading, setGmailSyncLoading] = useState(false);
  const [gmailSyncMessage, setGmailSyncMessage] = useState<string | null>(null);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  const updateAccounts = (patch: Partial<ConnectedAccountsState>) => {
    const updated = { ...accounts, ...patch };
    setAccounts(updated);
    saveConnectedAccounts(updated);
  };

  const handleSelectContact = (c: ExecutiveContact) => {
    playClickSound();
    setSenderName(c.name);
    if (channel === 'whatsapp' && c.whatsapp) {
      setSenderTarget(c.whatsapp);
    } else if (c.email) {
      setSenderTarget(c.email);
    } else if (c.whatsapp) {
      setChannel('whatsapp');
      setSenderTarget(c.whatsapp);
    }
  };

  const handleAddContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newContactName.trim()) return;
    playClickSound();
    const contact: ExecutiveContact = {
      id: `c-${Date.now()}`,
      name: sanitizeInput(newContactName.trim()),
      role: sanitizeInput(newContactRole.trim()) || (isEn ? 'VIP Contact' : 'جهة عمل'),
      whatsapp: sanitizeInput(newContactPhone.trim()),
      email: sanitizeInput(newContactEmail.trim()),
    };
    updateAccounts({ contacts: [...accounts.contacts, contact] });
    setNewContactName('');
    setNewContactRole('');
    setNewContactPhone('');
    setNewContactEmail('');
    setShowAddContact(false);
  };

  const handleDeleteContact = (id: string) => {
    playClickSound();
    updateAccounts({ contacts: accounts.contacts.filter((c) => c.id !== id) });
  };

  const handleAnalyzeAndOrganize = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!rawMessage.trim() && !routeContext.trim()) return;
    playClickSound();

    const result = smartAnalyzeMessageOrRoute({
      senderName: senderName || (isEn ? 'Direct Manager' : 'المدير المباشر'),
      channel,
      rawMessage,
      userPlanContext: routeContext,
      isEnglish: isEn,
    });

    setAnalysis(result);
    setSelectedTone('diplomatic');
    setEditableReply(result.replies.diplomatic);

    const newItem: EmailItem = {
      id: `msg-${Date.now()}`,
      senderName: result.senderName,
      senderEmail: senderTarget || (channel === 'whatsapp' ? accounts.whatsappNumber : accounts.gmailEmail),
      channel,
      subject: result.subjectSuggestion,
      preview: rawMessage.trim() || routeContext.trim(),
      time: isEn ? 'Just now' : 'الآن',
      category: result.category,
      managerSummary: result.managerSummary,
      suggestedAction: {
        taskTitle: result.suggestedTask.title,
        taskDate: result.suggestedTask.date,
        taskTime: result.suggestedTask.time,
        priority: result.suggestedTask.priority,
        category: result.suggestedTask.category,
      },
      draftReply: result.replies.diplomatic,
    };

    setItems((prev) => [newItem, ...prev.slice(0, 19)]);

    if (accounts.autoScheduleFromMessages) {
      onAddTask({
        id: Date.now().toString(),
        title: result.suggestedTask.title,
        priority: result.suggestedTask.priority,
        category: result.suggestedTask.category,
        date: result.suggestedTask.date,
        time: result.suggestedTask.time,
        completed: false,
        estimatedMinutes: result.suggestedTask.estimatedMinutes,
      });
      playTaskCompleteSound();
      confetti({
        particleCount: 28,
        spread: 55,
        origin: { y: 0.7 },
        colors: ['#38BDF8', '#6366F1', '#22D3EE'],
      });
    }
  };

  const handleToneChange = (tone: 'diplomatic' | 'concise' | 'reschedule') => {
    playClickSound();
    setSelectedTone(tone);
    if (analysis) {
      setEditableReply(analysis.replies[tone]);
    }
  };

  const handleConvertItemToTask = (item: EmailItem) => {
    if (!item.suggestedAction || item.handled) return;
    playTaskCompleteSound();
    onAddTask({
      id: Date.now().toString(),
      title: item.suggestedAction.taskTitle,
      priority: item.suggestedAction.priority,
      category: item.suggestedAction.category,
      date: item.suggestedAction.taskDate,
      time: item.suggestedAction.taskTime,
      completed: false,
      estimatedMinutes: 30,
    });
    setItems((prev) => prev.map((it) => (it.id === item.id ? { ...it, handled: true } : it)));
    confetti({ particleCount: 25, spread: 50, origin: { y: 0.7 }, colors: ['#38BDF8', '#818CF8'] });
  };

  const handleCopyText = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    playClickSound();
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleSyncLiveGmail = async () => {
    playClickSound();
    if (!accounts.googleClientId.trim()) {
      setGmailSyncMessage(
        isEn
          ? 'Enter your Google OAuth Client ID below to pull live Gmail threads, OR connect your Gmail address for instant 1-tap Smart Compose & Scheduling.'
          : 'لقراءة صندوق الوارد تلقائياً عبر Google API أدخل Google OAuth Client ID، أو اربط بريدك فوراً لاستخدام التحليل الذكي والإرسال المباشر عبر Gmail.'
      );
      return;
    }

    setGmailSyncLoading(true);
    setGmailSyncMessage(null);
    try {
      const res = await fetchLiveGmailMessagesWithGIS(accounts.googleClientId, 5);
      if (res.error) {
        setGmailSyncMessage(
          isEn ? `Gmail sync note: ${res.error}` : `تعذر السحب التلقائي من Gmail (${res.error}). تأكد من إعدادات OAuth.`
        );
      } else {
        if (res.email) {
          updateAccounts({ gmailEmail: res.email, gmailConnected: true });
        }
        const mapped: EmailItem[] = res.messages.map((m: LiveGmailMessage) => {
          const parsed = smartAnalyzeMessageOrRoute({
            senderName: m.senderName,
            channel: 'gmail',
            rawMessage: `${m.subject} ${m.snippet}`,
            isEnglish: isEn,
          });
          return {
            id: `gmail-${m.id}`,
            senderName: m.senderName,
            senderEmail: m.senderEmail,
            channel: 'gmail',
            subject: m.subject,
            preview: m.snippet,
            time: m.date ? m.date.slice(0, 16) : 'Gmail',
            category: parsed.category,
            managerSummary: parsed.managerSummary,
            suggestedAction: {
              taskTitle: parsed.suggestedTask.title,
              taskDate: parsed.suggestedTask.date,
              taskTime: parsed.suggestedTask.time,
              priority: parsed.suggestedTask.priority,
              category: parsed.suggestedTask.category,
            },
            draftReply: parsed.replies.diplomatic,
          };
        });
        setItems((prev) => [...mapped, ...prev].slice(0, 20));
        setGmailSyncMessage(
          isEn
            ? `Synced ${mapped.length} Gmail threads successfully.`
            : `تم استيراد وتحليل ${mapped.length} رسائل من Gmail بنجاح!`
        );
      }
    } catch (err) {
      setGmailSyncMessage(
        isEn ? `Gmail OAuth error: ${String(err)}` : `خطأ في ربط Google OAuth: ${String(err)}`
      );
    } finally {
      setGmailSyncLoading(false);
    }
  };

  const applyQuickScenario = (type: 'manager' | 'travel') => {
    playClickSound();
    if (type === 'manager') {
      setChannel('whatsapp');
      setSenderName(isEn ? 'Direct Manager' : 'المدير المباشر');
      setRawMessage(
        isEn
          ? 'Please send the Q3 operations report before 3 PM today and confirm tomorrow 11 AM board meeting.'
          : 'أرجو تجهيز ملخص الأعمال قبل الساعة 3 العصر وتأكيد اجتماع الغد الساعة 11 صباحاً.'
      );
      setRouteContext('');
    } else {
      setChannel('gmail');
      setSenderName(isEn ? 'Client / Partner' : 'شريك الأعمال');
      setRawMessage(
        isEn
          ? 'Can we meet today around 5 PM to review the agreement?'
          : 'هل يناسبكم عقد اجتماع اليوم الساعة 5 مساءً لمراجعة الاتفاقية؟'
      );
      setRouteContext(isEn ? 'Heading to Airport / Riyadh branch' : 'رايح المطار ومتجه لفرع الرياض');
    }
  };

  return (
    <div className="space-y-4 pb-28 animate-fadeIn">
      {/* Header Banner */}
      <div className="marble-card-accent p-4 sm:p-5 rounded-3xl relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 relative z-10">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sky-500/15 border border-sky-400/30 text-sky-300 text-[11px] font-bold mb-2">
              <Link2 className="w-3.5 h-3.5" />
              <span>{isEn ? 'Unified Executive Comms Sync' : 'مركز الربط الذكي: Gmail • البريد • واتساب'}</span>
            </div>
            <h2 className="text-lg sm:text-xl font-black text-white">
              {isEn ? 'Smart Schedule & Auto-Reply Hub' : 'نظم وقتك ورد على مدرائك بأرقى أسلوب'}
            </h2>
            <p className="text-xs text-slate-400 mt-1 max-w-2xl leading-relaxed">
              {isEn
                ? 'Connect Gmail, Email & WhatsApp. Paste any incoming message or share where you are heading — AI schedules your day and writes the ideal reply ready to send.'
                : 'اربط بريدك وحساب Gmail وواتساب. ضع أي رسالة من المدير أو أخبرني أين أنت متجه الآن، وسيرتب المدير جدولك ويصيغ أفضل رد احترافي وجاهز للإرسال فوراً.'}
            </p>
          </div>

          <button
            onClick={() => {
              playClickSound();
              setShowAccountsPanel(!showAccountsPanel);
            }}
            className="btn-accent-outline px-3.5 py-2.5 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 shrink-0 cursor-pointer"
          >
            <Link2 className="w-4 h-4" />
            <span>
              {showAccountsPanel
                ? isEn
                  ? 'Hide Account Settings'
                  : 'إخفاء إعدادات الربط'
                : isEn
                ? 'Connected Accounts'
                : 'الحسابات المربوطة'}
            </span>
          </button>
        </div>

        {/* Status Chips */}
        <div className="flex flex-wrap items-center gap-2 mt-3.5 pt-3 border-t border-slate-800/70">
          <span
            className={`text-[11px] px-2.5 py-1 rounded-xl border flex items-center gap-1.5 font-semibold ${
              accounts.gmailConnected
                ? 'bg-emerald-500/10 border-emerald-400/30 text-emerald-300'
                : 'bg-slate-900/70 border-slate-700/60 text-slate-400'
            }`}
          >
            <Mail className="w-3 h-3" />
            Gmail: {accounts.gmailConnected ? accounts.gmailEmail : isEn ? 'Not Linked' : 'غير مربوط'}
          </span>
          <span
            className={`text-[11px] px-2.5 py-1 rounded-xl border flex items-center gap-1.5 font-semibold ${
              accounts.whatsappConnected
                ? 'bg-emerald-500/10 border-emerald-400/30 text-emerald-300'
                : 'bg-slate-900/70 border-slate-700/60 text-slate-400'
            }`}
          >
            <MessageCircle className="w-3 h-3" />
            WhatsApp:{' '}
            {accounts.whatsappConnected ? accounts.whatsappNumber : isEn ? 'Not Linked' : 'غير مربوط'}
          </span>
          <span
            className={`text-[11px] px-2.5 py-1 rounded-xl border flex items-center gap-1.5 font-semibold ${
              accounts.customEmailConnected
                ? 'bg-sky-500/10 border-sky-400/30 text-sky-300'
                : 'bg-slate-900/70 border-slate-700/60 text-slate-400'
            }`}
          >
            <ShieldCheck className="w-3 h-3" />
            {isEn ? 'Work Mail:' : 'البريد الرسمي:'}{' '}
            {accounts.customEmailConnected ? accounts.customEmail : isEn ? 'Optional' : 'اختياري'}
          </span>
        </div>
      </div>

      {/* Connected Accounts Setup Drawer */}
      {showAccountsPanel && (
        <div className="marble-card p-4 sm:p-5 rounded-3xl space-y-4 animate-fadeIn">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-sky-300 flex items-center gap-2">
              <Link2 className="w-4 h-4" />
              <span>{isEn ? 'Link Gmail, Email & WhatsApp' : 'ربط حساباتك التنفيذية'}</span>
            </h3>
            <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={accounts.autoScheduleFromMessages}
                onChange={(e) => updateAccounts({ autoScheduleFromMessages: e.target.checked })}
                className="rounded accent-sky-400"
              />
              <span>{isEn ? 'Auto-add extracted tasks to calendar' : 'إضافة المواعيد تلقائياً للتقويم'}</span>
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {/* Gmail Link */}
            <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800/90 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-rose-400" />
                  Gmail
                </span>
                {accounts.gmailConnected && (
                  <span className="text-[10px] text-emerald-400 font-bold">● {isEn ? 'Linked' : 'مربوط'}</span>
                )}
              </div>
              <input
                type="email"
                dir="ltr"
                value={accounts.gmailEmail}
                onChange={(e) =>
                  updateAccounts({
                    gmailEmail: e.target.value,
                    gmailConnected: e.target.value.includes('@'),
                  })
                }
                placeholder="yourname@gmail.com"
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700/80 text-xs text-white focus:border-sky-400 focus:outline-none"
              />
              <input
                type="text"
                dir="ltr"
                value={accounts.googleClientId}
                onChange={(e) => updateAccounts({ googleClientId: e.target.value })}
                placeholder={isEn ? 'Optional Google OAuth Client ID' : 'اختياري: Google OAuth Client ID'}
                className="w-full px-3 py-1.5 rounded-xl bg-slate-900/70 border border-slate-800 text-[11px] text-slate-300 focus:border-sky-400 focus:outline-none"
              />
              <button
                onClick={handleSyncLiveGmail}
                disabled={gmailSyncLoading}
                className="w-full py-1.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/30 text-sky-300 text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className={`w-3 h-3 ${gmailSyncLoading ? 'animate-spin' : ''}`} />
                <span>{isEn ? 'Sync Live Gmail Inbox' : 'مزامنة صندوق Gmail'}</span>
              </button>
            </div>

            {/* WhatsApp Link */}
            <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800/90 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white flex items-center gap-1.5">
                  <MessageCircle className="w-3.5 h-3.5 text-emerald-400" />
                  WhatsApp
                </span>
                {accounts.whatsappConnected && (
                  <span className="text-[10px] text-emerald-400 font-bold">● {isEn ? 'Linked' : 'مربوط'}</span>
                )}
              </div>
              <input
                type="tel"
                dir="ltr"
                value={accounts.whatsappNumber}
                onChange={(e) =>
                  updateAccounts({
                    whatsappNumber: e.target.value,
                    whatsappConnected: e.target.value.replace(/[^\d]/g, '').length >= 9,
                  })
                }
                placeholder="+966 5X XXX XXXX"
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700/80 text-xs text-white focus:border-emerald-400 focus:outline-none"
              />
              <p className="text-[10px] text-slate-400 leading-relaxed">
                {isEn
                  ? 'Used for 1-tap instant replies & sharing your organized schedule via WhatsApp.'
                  : 'يُستخدم للرد المباشر على المدراء والعملاء ومشاركة جدولك عبر واتساب بضغطة زر.'}
              </p>
            </div>

            {/* Work Email Link */}
            <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800/90 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-sky-400" />
                  {isEn ? 'Executive / Corporate Email' : 'بريد العمل الرسمي'}
                </span>
                {accounts.customEmailConnected && (
                  <span className="text-[10px] text-emerald-400 font-bold">● {isEn ? 'Linked' : 'مربوط'}</span>
                )}
              </div>
              <input
                type="email"
                dir="ltr"
                value={accounts.customEmail}
                onChange={(e) =>
                  updateAccounts({
                    customEmail: e.target.value,
                    customEmailConnected: e.target.value.includes('@'),
                  })
                }
                placeholder="exec@company.com"
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700/80 text-xs text-white focus:border-sky-400 focus:outline-none"
              />
              <p className="text-[10px] text-slate-400 leading-relaxed">
                {isEn
                  ? 'Supports Outlook, iCloud, and corporate IMAP via system mail composer.'
                  : 'يدعم Outlook وبريد الشركات الرسمي لفتح المسودات الجاهزة وإرسالها فوراً.'}
              </p>
            </div>
          </div>

          {gmailSyncMessage && (
            <div className="p-3 rounded-2xl bg-sky-500/10 border border-sky-400/30 text-sky-200 text-xs leading-relaxed">
              {gmailSyncMessage}
            </div>
          )}

          {/* VIP Contacts Bar */}
          <div className="pt-2 border-t border-slate-800/70">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-300">
                {isEn ? 'Saved VIP Contacts (Manager / Clients)' : 'جهات الاتصال السريعة (المدير، الشركاء، العملاء)'}
              </span>
              <button
                onClick={() => setShowAddContact(!showAddContact)}
                className="text-[11px] text-sky-300 hover:text-sky-200 font-bold flex items-center gap-1 cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>{isEn ? 'Add Contact' : 'إضافة جهة اتصال'}</span>
              </button>
            </div>

            {showAddContact && (
              <form
                onSubmit={handleAddContact}
                className="grid grid-cols-1 sm:grid-cols-4 gap-2 p-3 rounded-2xl bg-slate-950/70 border border-slate-800 mb-2.5"
              >
                <input
                  type="text"
                  required
                  value={newContactName}
                  onChange={(e) => setNewContactName(e.target.value)}
                  placeholder={isEn ? 'Name (e.g. Boss)' : 'الاسم (مثلاً: أ. فهد - المدير)'}
                  className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none"
                />
                <input
                  type="text"
                  value={newContactRole}
                  onChange={(e) => setNewContactRole(e.target.value)}
                  placeholder={isEn ? 'Role' : 'الصفة (مثلاً: المدير المباشر)'}
                  className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none"
                />
                <input
                  type="tel"
                  dir="ltr"
                  value={newContactPhone}
                  onChange={(e) => setNewContactPhone(e.target.value)}
                  placeholder="WhatsApp (+966...)"
                  className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none"
                />
                <div className="flex gap-1.5">
                  <input
                    type="email"
                    dir="ltr"
                    value={newContactEmail}
                    onChange={(e) => setNewContactEmail(e.target.value)}
                    placeholder="Email"
                    className="flex-1 min-w-0 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="btn-accent px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 cursor-pointer"
                  >
                    {isEn ? 'Save' : 'حفظ'}
                  </button>
                </div>
              </form>
            )}

            <div className="flex flex-wrap gap-2">
              {accounts.contacts.map((c) => (
                <div
                  key={c.id}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900/90 border border-slate-800 text-xs"
                >
                  <button
                    onClick={() => handleSelectContact(c)}
                    className="text-slate-200 hover:text-sky-300 font-semibold cursor-pointer"
                  >
                    {c.name} <span className="text-[10px] text-slate-400">({c.role})</span>
                  </button>
                  <button
                    onClick={() => handleDeleteContact(c.id)}
                    className="text-slate-500 hover:text-rose-400 cursor-pointer"
                    title={isEn ? 'Remove' : 'حذف'}
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Main Powerhouse: AI Message Organizer & Diplomatic Auto-Responder */}
      <form onSubmit={handleAnalyzeAndOrganize} className="marble-card p-4 sm:p-5 rounded-3xl space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-sky-400 to-indigo-500 flex items-center justify-center text-slate-950 shadow-lg shadow-sky-500/20">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-black text-white">
                {isEn
                  ? 'Analyze Message or Trip & Generate Best Reply'
                  : 'وصلتك رسالة أو رايح مكان؟ خل المدير يرتبها ويرد بأفضل أسلوب'}
              </h3>
            </div>
          </div>

          {/* Quick Scenario Chips */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => applyQuickScenario('manager')}
              className="text-[11px] px-2.5 py-1 rounded-xl bg-slate-900 border border-slate-700/80 text-slate-300 hover:border-sky-400/50 hover:text-sky-300 cursor-pointer"
            >
              {isEn ? 'Sample: Manager Msg' : 'مثال: رسالة من المدير'}
            </button>
            <button
              type="button"
              onClick={() => applyQuickScenario('travel')}
              className="text-[11px] px-2.5 py-1 rounded-xl bg-slate-900 border border-slate-700/80 text-slate-300 hover:border-sky-400/50 hover:text-sky-300 cursor-pointer"
            >
              {isEn ? 'Sample: Going Out' : 'مثال: رايح مشوار'}
            </button>
          </div>
        </div>

        {/* Channel Switcher */}
        <div className="grid grid-cols-3 gap-2">
          {[
            { id: 'whatsapp' as const, label: 'WhatsApp', icon: MessageCircle },
            { id: 'gmail' as const, label: 'Gmail', icon: Mail },
            { id: 'email' as const, label: isEn ? 'Email' : 'البريد', icon: Send },
          ].map((ch) => {
            const Icon = ch.icon;
            const active = channel === ch.id;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => {
                  playClickSound();
                  setChannel(ch.id);
                }}
                className={`py-2 px-3 rounded-2xl text-xs font-bold flex items-center justify-center gap-1.5 border transition-all cursor-pointer ${
                  active
                    ? 'bg-sky-500/20 border-sky-400/60 text-sky-200 shadow-sm'
                    : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{ch.label}</span>
              </button>
            );
          })}
        </div>

        {/* Sender & Target Fields */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <input
            type="text"
            value={senderName}
            onChange={(e) => setSenderName(e.target.value)}
            placeholder={isEn ? 'Sender name (e.g. Manager / Client)' : 'اسم المرسل (مثلاً: المدير المباشر / العميل)'}
            className="px-3.5 py-2.5 rounded-2xl bg-slate-950/80 border border-slate-800 text-xs text-white focus:border-sky-400 focus:outline-none"
          />
          <input
            type="text"
            dir="ltr"
            value={senderTarget}
            onChange={(e) => setSenderTarget(e.target.value)}
            placeholder={
              channel === 'whatsapp'
                ? '+966 5X XXX XXXX (WhatsApp)'
                : 'sender@gmail.com'
            }
            className="px-3.5 py-2.5 rounded-2xl bg-slate-950/80 border border-slate-800 text-xs text-white focus:border-sky-400 focus:outline-none"
          />
        </div>

        {/* Incoming Message Input */}
        <textarea
          rows={3}
          value={rawMessage}
          onChange={(e) => setRawMessage(e.target.value)}
          placeholder={
            isEn
              ? 'Paste the message/email you received here (e.g. from your manager)...'
              : 'الصق هنا رسالة الواتساب أو الإيميل اللي وصلك (مثلاً من المدير أو العميل)...'
          }
          className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-950/80 border border-slate-800 text-xs text-white focus:border-sky-400 focus:outline-none resize-none leading-relaxed"
        />

        {/* Where are you going / Context Input */}
        <div className="relative">
          <MapPin className="w-4 h-4 text-sky-400 absolute top-3 right-3.5 pointer-events-none" />
          <input
            type="text"
            value={routeContext}
            onChange={(e) => setRouteContext(e.target.value)}
            placeholder={
              isEn
                ? 'Optional: Where are you going or your current situation? (e.g. Going to airport at 4 PM)'
                : 'اختياري: رايح مكان أو عندك ظرف؟ اكتب الموضوع هنا (مثلاً: رايح المطار، طالع مشوار، عندي اجتماع بالرياض)...'
            }
            className="w-full pr-10 pl-3.5 py-2.5 rounded-2xl bg-slate-950/80 border border-slate-800 text-xs text-white focus:border-sky-400 focus:outline-none"
          />
        </div>

        <button
          type="submit"
          className="w-full btn-accent py-3 rounded-2xl text-xs sm:text-sm font-black flex items-center justify-center gap-2 cursor-pointer"
        >
          <Sparkles className="w-4 h-4" />
          <span>
            {isEn
              ? 'Organize Schedule & Craft Executive Reply'
              : 'تنظيم الجدول والموعد + صياغة أفضل رد احترافي'}
          </span>
        </button>
      </form>

      {/* AI Output Card: Organized Schedule + Ready-to-Send Reply */}
      {analysis && (
        <div className="marble-card-accent p-4 sm:p-5 rounded-3xl space-y-4 animate-fadeIn">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
            <div>
              <span className="text-[11px] font-bold text-sky-300">
                {isEn ? 'AI Executive Summary & Schedule Plan' : 'خلاصة المدير وتنظيم الموعد'}
              </span>
              <p className="text-xs sm:text-sm text-white font-semibold mt-1 leading-relaxed">
                {analysis.managerSummary}
              </p>
            </div>
            <span className="text-[11px] px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 font-bold shrink-0 self-start">
              📅 {analysis.suggestedTask.dateDisplay} • {analysis.suggestedTask.time}
            </span>
          </div>

          {/* Tone Selector */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] text-slate-400 font-semibold">
              {isEn ? 'Reply Style:' : 'أسلوب الرد:'}
            </span>
            {[
              { id: 'diplomatic' as const, label: isEn ? 'Diplomatic Formal' : 'رسمي دبلوماسي (للمدراء)' },
              { id: 'concise' as const, label: isEn ? 'Direct Executive' : 'مباشر ومختصر' },
              { id: 'reschedule' as const, label: isEn ? 'Reschedule / Route' : 'اعتذار/تنسيق لمشوار' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => handleToneChange(t.id)}
                className={`text-[11px] px-3 py-1.5 rounded-xl border font-bold transition-all cursor-pointer ${
                  selectedTone === t.id
                    ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Editable Crafted Reply */}
          <textarea
            rows={4}
            value={editableReply}
            onChange={(e) => setEditableReply(e.target.value)}
            className="w-full p-3.5 rounded-2xl bg-slate-950/90 border border-sky-400/30 text-xs sm:text-sm text-slate-100 leading-relaxed focus:border-sky-400 focus:outline-none"
          />

          {/* 1-Tap Direct Send Action Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <a
              href={buildWhatsAppUrl(channel === 'whatsapp' ? senderTarget : undefined, editableReply)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => playClickSound()}
              className="py-2.5 px-3 rounded-2xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 text-emerald-300 text-xs font-bold flex items-center justify-center gap-1.5 transition-all"
            >
              <MessageCircle className="w-4 h-4" />
              <span>{isEn ? 'Send WhatsApp' : 'إرسال واتساب'}</span>
              <ArrowUpRight className="w-3 h-3" />
            </a>

            <a
              href={buildGmailComposeUrl(
                channel !== 'whatsapp' ? senderTarget : '',
                analysis.subjectSuggestion,
                editableReply
              )}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => playClickSound()}
              className="py-2.5 px-3 rounded-2xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/40 text-rose-300 text-xs font-bold flex items-center justify-center gap-1.5 transition-all"
            >
              <Mail className="w-4 h-4" />
              <span>{isEn ? 'Open Gmail' : 'إرسال بـ Gmail'}</span>
              <ExternalLink className="w-3 h-3" />
            </a>

            <a
              href={buildMailtoUrl(
                channel !== 'whatsapp' ? senderTarget : '',
                analysis.subjectSuggestion,
                editableReply
              )}
              onClick={() => playClickSound()}
              className="py-2.5 px-3 rounded-2xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/40 text-sky-300 text-xs font-bold flex items-center justify-center gap-1.5 transition-all"
            >
              <Send className="w-4 h-4" />
              <span>{isEn ? 'Mail App' : 'تطبيق البريد'}</span>
            </a>

            <button
              type="button"
              onClick={() => handleCopyText(editableReply, 'main-reply')}
              className="py-2.5 px-3 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {copiedId === 'main-reply' ? (
                <>
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span className="text-emerald-300">{isEn ? 'Copied!' : 'تم النسخ'}</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>{isEn ? 'Copy Reply' : 'نسخ الرد'}</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* History of Analyzed & Linked Threads */}
      {items.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              {isEn ? `Processed Communications (${items.length})` : `سجل المراسلات المنظمة (${items.length})`}
            </h3>
            <button
              onClick={() => setItems([])}
              className="text-[11px] text-slate-500 hover:text-rose-400 cursor-pointer"
            >
              {isEn ? 'Clear history' : 'مسح السجل'}
            </button>
          </div>

          {items.map((item) => (
            <div key={item.id} className="marble-card p-3.5 sm:p-4 rounded-2xl space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] px-2 py-0.5 rounded-lg bg-sky-500/15 border border-sky-400/30 text-sky-300 font-bold uppercase">
                      {item.channel}
                    </span>
                    <span className="text-xs font-bold text-white truncate">{item.senderName}</span>
                    <span className="text-[10px] text-slate-500">{item.time}</span>
                  </div>
                  <p className="text-xs text-slate-300 mt-1 line-clamp-2">{item.preview}</p>
                </div>

                {item.suggestedAction && !item.handled && (
                  <button
                    onClick={() => handleConvertItemToTask(item)}
                    className="px-2.5 py-1.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/30 text-sky-300 text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <CalendarPlus className="w-3.5 h-3.5" />
                    <span>{isEn ? 'Add Task' : 'جدولة'}</span>
                  </button>
                )}
                {item.handled && (
                  <span className="text-[11px] text-emerald-400 flex items-center gap-1 shrink-0 font-bold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {isEn ? 'Scheduled' : 'مُجدولة'}
                  </span>
                )}
              </div>

              <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800/80 flex items-center justify-between gap-2">
                <p className="text-[11px] text-slate-400 line-clamp-2 flex-1">{item.draftReply}</p>
                <div className="flex items-center gap-1.5 shrink-0">
                  <a
                    href={buildWhatsAppUrl(
                      item.channel === 'whatsapp' ? item.senderEmail : undefined,
                      item.draftReply
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-1.5 rounded-lg bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
                    title="WhatsApp"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                  </a>
                  <button
                    onClick={() => handleCopyText(item.draftReply, item.id)}
                    className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
                    title={isEn ? 'Copy' : 'نسخ'}
                  >
                    {copiedId === item.id ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
