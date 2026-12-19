import React, { useState, useRef, useEffect } from 'react';
import { Task } from '../types';
import {
  Users,
  Clock,
  Plus,
  Send,
  Sparkles,
  FileText,
  CheckCircle2,
  Circle,
  HelpCircle,
  Mic,
  MicOff,
  Bot,
  Trash2,
  Volume2,
  Square,
} from 'lucide-react';
import { speakText, stopSpeaking } from '../utils/speechSynthesis';
import {
  formatArabicDate,
  normalizeDate,
  getTodayISO,
  parseNaturalLanguageDateTime,
} from '../utils/dateUtils';
import { useSpeechRecognition } from '../utils/useSpeechRecognition';
import { playClickSound, playTaskCompleteSound } from '../utils/soundEffects';
import confetti from 'canvas-confetti';
import { SupportedLanguage } from '../utils/i18n';

interface MeetingMessage {
  id: string;
  sender: 'ai' | 'user';
  text: string;
  timestamp: string;
  suggestedAction?: {
    type: 'meeting_created' | 'open_notes';
    task?: Partial<Task>;
  };
}

interface MeetingsTabProps {
  tasks: Task[];
  currentLanguage?: SupportedLanguage;
  onAddTask: (task: Task) => void;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
  onOpenMeetingNotesModal?: () => void;
  onOpenAddTask?: (presetDate?: string, presetCategory?: string) => void;
}

export const MeetingsTab: React.FC<MeetingsTabProps> = ({
  tasks,
  currentLanguage = 'ar',
  onAddTask,
  onToggleTask,
  onDeleteTask,
  onOpenMeetingNotesModal,
  onOpenAddTask,
}) => {
  const isEn = currentLanguage !== 'ar';
  const todayISO = getTodayISO();

  // Filter only meetings
  const meetingTasks = tasks.filter((t) => t.category === 'meeting');
  const todayMeetings = meetingTasks.filter((t) => normalizeDate(t.date) === todayISO);
  const upcomingMeetings = meetingTasks.filter((t) => {
    const clean = normalizeDate(t.date);
    return clean > todayISO;
  });
  const pastMeetings = meetingTasks.filter((t) => {
    const clean = normalizeDate(t.date);
    return clean < todayISO || t.completed;
  });

  const [activeTab, setActiveTab] = useState<'today' | 'upcoming' | 'past'>('today');
  const [inputText, setInputText] = useState('');
  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => {
    return () => stopSpeaking();
  }, []);

  // AI Meeting Co-Pilot Chat State
  const [messages, setMessages] = useState<MeetingMessage[]>([
    {
      id: 'm-init',
      sender: 'ai',
      text: isEn
        ? "Welcome to your Executive Meetings Co-Pilot. I can help you prepare agendas, simulate tough client questions, draft follow-up notes, or schedule meetings directly. Tell me: who are you meeting with or what would you like to prepare?"
        : "أهلاً بك في المساعد الذكي للاجتماعات التنفيذية 🤝. أنا جاهز لتحضيرك لأي اجتماع، محاكاة أسئلة العملاء والشركاء، صياغة إيميلات المتابعة، أو تسجيل أي موعد فوراً في جدولك. قل لي: من هو اجتماعك القادم وماذا تريد أن نحضر له؟",
      timestamp: new Date().toLocaleTimeString(isEn ? 'en-US' : 'ar-SA', { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const { isListening, startListening, stopListening, isSupported } = useSpeechRecognition((newText) => {
    setInputText((prev) => (prev ? prev + ' ' : '') + newText);
  });

  // Handle asking / commanding the Meeting AI
  const handleSendMessage = (textToSend?: string) => {
    const query = (textToSend || inputText).trim();
    if (!query) return;

    if (isListening) stopListening();

    playClickSound();

    const userMsg: MeetingMessage = {
      id: `msg-${Date.now()}`,
      sender: 'user',
      text: query,
      timestamp: new Date().toLocaleTimeString(isEn ? 'en-US' : 'ar-SA', { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText('');

    // Generate specialized Meeting AI Response
    setTimeout(() => {
      const lower = query.toLowerCase();

      // Check if user is asking to schedule a meeting
      const isScheduleCommand =
        lower.includes('سجل') ||
        lower.includes('حط') ||
        lower.includes('عندي') ||
        lower.includes('أضف') ||
        lower.includes('ضيف') ||
        lower.includes('موعد') ||
        lower.includes('بكره') ||
        lower.includes('غدا') ||
        lower.includes('schedule') ||
        lower.includes('book');

      if (isScheduleCommand) {
        const parsed = parseNaturalLanguageDateTime(query);
        const newTask: Task = {
          id: `task-${Date.now()}`,
          title: parsed.cleanTitle.startsWith('اجتماع') ? parsed.cleanTitle : `اجتماع: ${parsed.cleanTitle}`,
          description: parsed.attendee ? `اجتماع عمل رسمي مع ${parsed.attendee}` : 'اجتماع عمل مجدول عبر مساعد الاجتماعات',
          time: parsed.time,
          date: parsed.dateISO,
          priority: 'high',
          category: 'meeting',
          completed: false,
          estimatedMinutes: 45,
        };

        onAddTask(newTask);
        playTaskCompleteSound();
        confetti({
          particleCount: 35,
          spread: 60,
          origin: { y: 0.8 },
          colors: ['#38BDF8', '#E0F2FE', '#0284C7'],
        });

        const reply: MeetingMessage = {
          id: `ai-${Date.now()}`,
          sender: 'ai',
          text: isEn
            ? `Meeting scheduled successfully! 🎯\n📌 Title: "${newTask.title}"\n📅 Date: ${parsed.dateDisplay}\n⏰ Time: ${parsed.timeDisplay}\nAdded to your Agenda and Calendar. Would you like me to prepare talking points or simulate discussion questions?`
            : `تمت جدولة الاجتماع بنجاح في جدولك والتقويم السنوي! 🎯\n\n📌 العنوان: "${newTask.title}"\n📅 التاريخ: ${parsed.dateDisplay}\n⏰ الوقت: ${parsed.timeDisplay}\n\nهل ترغب بأن أحضر لك الآن نقاط النقاش الأساسية أو الأسئلة المتوقعة للاجتماع؟`,
          timestamp: new Date().toLocaleTimeString(isEn ? 'en-US' : 'ar-SA', { hour: '2-digit', minute: '2-digit' }),
          suggestedAction: {
            type: 'meeting_created',
            task: newTask,
          },
        };
        setMessages((prev) => [...prev, reply]);
        return;
      }

      // Check for preparation request: "حضرني", "نقاط", "خطة"
      if (
        lower.includes('حضرني') ||
        lower.includes('تحضير') ||
        lower.includes('نقاط') ||
        lower.includes('أجندة') ||
        lower.includes('اجندة') ||
        lower.includes('prepare') ||
        lower.includes('agenda')
      ) {
        const reply: MeetingMessage = {
          id: `ai-${Date.now()}`,
          sender: 'ai',
          text: isEn
            ? `Here is your Executive Meeting Strategy:\n\n1. Objective: Align on the core deliverables and define clear next steps.\n2. Icebreaker (2 mins): Acknowledge recent company milestones or mutual progress.\n3. Core Pitch & Value (15 mins): Focus on ROI, time-to-market, and risk reduction.\n4. Q&A & Objection Handling (10 mins): Be prepared for budget and timeline inquiries.\n5. Closing Action (3 mins): Confirm decision deadline and agree on written follow-up today.\n\nWould you like me to simulate their toughest objection now?`
            : `خطة التحضير التنفيذي لاجتماعك القادم 🎯:\n\n1. الهدف الأساسي (The Objective):\nحدد هدفاً واحداً واضحاً (إغلاق الصفقة، توقيع الاتفاقية، أو الاتفاق على الخطوات التالية).\n\n2. الافتتاحية والمقدمة (أول 3 دقائق):\nابدأ بتقدير وقت الطرف الآخر واذكر نقطة نجاح مشتركة أو أثر الشراكة.\n\n3. عرض القيمة والحلول (15 دقيقة):\nركز على الأرقام، خفض التكاليف، وزيادة العائد الاستثماري (ROI)، وتجنب الإسهاب الفني الممل.\n\n4. معالجة التردد والاعتراضات:\nإذا تردد في السعر، أكد على القيمة والضمانات، واعرض شروط سداد مرنة.\n\n5. الإغلاق والتنفيذ (Closing):\nلا تخرج من الاجتماع بدون تحديد تاريخ استلام القرار أو إرسال العقد التنفيذي.\n\nهل ودك نحاكي الأسئلة الصعبة المتوقعة الآن؟ 🤝`,
          timestamp: new Date().toLocaleTimeString(isEn ? 'en-US' : 'ar-SA', { hour: '2-digit', minute: '2-digit' }),
        };
        setMessages((prev) => [...prev, reply]);
        return;
      }

      // Check for questions simulation: "اسئلة", "أسئلة", "توقع", "questions"
      if (
        lower.includes('أسئلة') ||
        lower.includes('اسئلة') ||
        lower.includes('سؤال') ||
        lower.includes('توقع') ||
        lower.includes('متوقعة') ||
        lower.includes('questions')
      ) {
        const reply: MeetingMessage = {
          id: `ai-${Date.now()}`,
          sender: 'ai',
          text: isEn
            ? `Top 3 Tough Questions Expected:\n\n1. "Why should we choose your solution over competitors?"\n👉 Best Response: Highlight your speed of execution, localized support, and proven track record with zero downtime.\n\n2. "What if we don't see results within the first quarter?"\n👉 Best Response: Walk them through our weekly milestones, risk-reversal guarantees, and early pivot checkpoints.\n\n3. "Is there any room for price negotiation?"\n👉 Best Response: Anchor to scope—offer to adjust the tier or deliver in phases rather than discounting the core value.\n\nWould you like a simulation roleplay?`
            : `أبرز 3 أسئلة صعبة متوقعة في الاجتماع وكيف ترد عليها باحترافية:\n\n1. "ليش نختاركم تحديداً والبدائل أرخص في السوق؟"\n👉 الرد الذكي: ركز على الجودة، سرعة التنفيذ، والدعم المباشر، ووضّح أن التكلفة الحقيقية لأي خطأ في البدائل تكلف أضعاف الفرق.\n\n2. "ما هي الضمانات إذا لم نحقق النتائج المطلوبة في المدة المحددة؟"\n👉 الرد الذكي: اشرح مراحل العمل الشفافة والتقارير الأسبوعية مع إمكانية مراجعة مؤشرات الأداء (KPIs) باستمرار.\n\n3. "هل الميزانية قابلة للتفاوض؟"\n👉 الرد الذكي: لا تخفض السعر مجاناً؛ اعرض تعديل نطاق العمل (Scope) أو تجزئة الدفعات مقابل الحفاظ على قيمة الخدمة.\n\nهل ترغب في صياغة إيميل متابعة جاهز بعد الاجتماع؟ ✉️`,
          timestamp: new Date().toLocaleTimeString(isEn ? 'en-US' : 'ar-SA', { hour: '2-digit', minute: '2-digit' }),
        };
        setMessages((prev) => [...prev, reply]);
        return;
      }

      // Check for follow-up email / message: "ايميل", "رسالة", "متابعة", "follow-up"
      if (
        lower.includes('ايميل') ||
        lower.includes('إيميل') ||
        lower.includes('متابعة') ||
        lower.includes('رسالة') ||
        lower.includes('email') ||
        lower.includes('follow')
      ) {
        const reply: MeetingMessage = {
          id: `ai-${Date.now()}`,
          sender: 'ai',
          text: isEn
            ? `Here is an Executive Follow-Up Email template ready to copy:\n\nSubject: Follow-up & Next Steps - Today's Executive Meeting\n\nDear [Partner/Client Name],\nThank you for the productive discussion today. It was a pleasure exploring opportunities for collaboration. As agreed, our next steps are:\n1. We will share the finalized proposal and scope by [Day/Time].\n2. Awaiting your team's feedback by [Date].\n\nPlease let me know if you need any further clarifications.\n\nBest regards,\n[Your Name]`
            : `صيغة إيميل متابعة تنفيذي احترافي (Follow-Up Email) جاهز للنسخ:\n\nالموضوع: متابعة ومخرجات اجتماعنا اليوم - خطوات العمل القادمة\n\nالسلام عليكم ورحمة الله،\nسعدت جداً بلقائكم اليوم والنقاش المثمر حول المشروع. تلخيصاً لأبرز ما تم الاتفاق عليه:\n1. سنقوم بإرسال العرض المحدث ونطاق العمل المفصل قبل نهاية يوم [اليوم].\n2. ننتظر مرئيات فريقكم الكريم لاعتماد المسودة الأولى بحلول [التاريخ].\n\nأرفق لكم كامل الاستعداد لأي استفسار، ونتطلع لتعاون ناجح ومثمر بإذن الله.\nمع خالص التقدير،\n[اسمك]`,
          timestamp: new Date().toLocaleTimeString(isEn ? 'en-US' : 'ar-SA', { hour: '2-digit', minute: '2-digit' }),
        };
        setMessages((prev) => [...prev, reply]);
        return;
      }

      // Default Executive Meeting Consulting Response
      const reply: MeetingMessage = {
        id: `ai-${Date.now()}`,
        sender: 'ai',
        text: isEn
          ? `I'm fully focused on your meeting success. You can ask me to:
1. Schedule any upcoming meeting with dates and times.
2. Outline an agenda and negotiation points.
3. Simulate tricky partner questions.
4. Draft formal follow-up emails and minutes.
What would you like to tackle right now?`
          : `أنا معك خطوة بخطوة لضمان نجاح اجتماعاتك وصفقاتك. يمكنك أن تطلب مني أي شيء:
1. "سجل اجتماع مع فلان يوم كذا الساعة كذا" (جدولة فورية).
2. "حضرني لنقاش موضوع معين" (خطة وأجندة).
3. "وش الأسئلة المتوقعة" (محاكاة وردود ذكية).
4. "صغ لي إيميل متابعة" (صياغة رسمية).
ما هو الأمر الذي ترغب بأن نبدأ به الآن؟ 🤝`,
        timestamp: new Date().toLocaleTimeString(isEn ? 'en-US' : 'ar-SA', { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, reply]);
    }, 400);
  };

  const handleToggle = (id: string, completed: boolean) => {
    if (!completed) {
      playTaskCompleteSound();
      confetti({
        particleCount: 40,
        spread: 50,
        origin: { y: 0.8 },
        colors: ['#38BDF8', '#E0F2FE', '#0284C7'],
      });
    } else {
      playClickSound();
    }
    onToggleTask(id);
  };

  // Quick suggestion prompts for user
  const quickPrompts = [
    { label: '💼 حضرني لاجتماع تفاوض مع عميل', query: 'حضرني لاجتماع تفاوض مع عميل متردد في السعر' },
    { label: '❓ ما هي الأسئلة الصعبة المتوقعة؟', query: 'وش الأسئلة الصعبة المتوقعة من الطرف الآخر وكيف أرد عليها؟' },
    { label: '📅 سجل اجتماع مع فهد بكره الساعة 2 الظهر', query: 'بكره عندي اجتماع مع فهد الساعة 2 الظهر' },
    { label: '✉️ صغ لي إيميل متابعة بعد الاجتماع', query: 'صغ لي إيميل متابعة رسمي بعد الاجتماع' },
  ];

  return (
    <div className="space-y-4 pb-24 text-start">
      {/* 1. Header Banner */}
      <div className="marble-card-gold relative overflow-hidden rounded-3xl p-5 border border-[#38BDF8]/35 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-[#0284C7] via-[#38BDF8] to-[#E0F2FE] text-[#050814] flex items-center justify-center text-lg shadow-md font-bold">
              <Users className="w-6 h-6 stroke-[2.2]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-[#F8FAFC]">
                  {isEn ? 'Executive Meetings & AI Co-Pilot' : 'مركز الاجتماعات والمساعد الذكي'}
                </h2>
                <span className="text-[10px] bg-[#38BDF8]/15 text-[#7DD3FC] font-bold px-2 py-0.5 rounded-full border border-[#38BDF8]/30">
                  {meetingTasks.length} {isEn ? 'Meetings' : 'اجتماع'}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                {isEn
                  ? 'Interactive conversational AI for meeting preparation, simulation & scheduling'
                  : 'مساعد حواري ذكي للتحضير، محاكاة أسئلة الشركاء، وجدولة المواعيد فوراً'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            {onOpenMeetingNotesModal && (
              <button
                onClick={() => {
                  playClickSound();
                  onOpenMeetingNotesModal();
                }}
                className="marble-card text-[#7DD3FC] hover:text-[#BAE6FD] font-semibold text-xs px-3 py-2 rounded-xl transition-all cursor-pointer flex items-center gap-1.5"
              >
                <FileText className="w-3.5 h-3.5 text-[#38BDF8]" />
                <span>{isEn ? 'Meeting Minutes' : 'استخراج المحضر'}</span>
              </button>
            )}

            <button
              onClick={() => {
                playClickSound();
                if (onOpenAddTask) {
                  onOpenAddTask(todayISO, 'meeting');
                }
              }}
              className="btn-gold flex items-center gap-1.5 text-xs px-3.5 py-2 rounded-xl active:scale-95 cursor-pointer shadow-md"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>{isEn ? 'New Meeting' : 'جدولة اجتماع'}</span>
            </button>
          </div>
        </div>

        {/* Meeting Statistics Strip */}
        <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-[#38BDF8]/20 text-center">
          <div className="p-2 rounded-xl bg-[#0F172A]/60 border border-[#38BDF8]/15">
            <span className="text-[10px] text-slate-400 block">{isEn ? 'Today' : 'اجتماعات اليوم'}</span>
            <span className="text-sm font-extrabold text-[#7DD3FC]">{todayMeetings.length}</span>
          </div>
          <div className="p-2 rounded-xl bg-[#0F172A]/60 border border-[#38BDF8]/15">
            <span className="text-[10px] text-slate-400 block">{isEn ? 'Upcoming' : 'القادمة'}</span>
            <span className="text-sm font-extrabold text-[#F8FAFC]">{upcomingMeetings.length}</span>
          </div>
          <div className="p-2 rounded-xl bg-[#0F172A]/60 border border-[#38BDF8]/15">
            <span className="text-[10px] text-slate-400 block">{isEn ? 'Completed' : 'مكتملة'}</span>
            <span className="text-sm font-extrabold text-emerald-400">
              {meetingTasks.filter((t) => t.completed).length}
            </span>
          </div>
        </div>
      </div>

      {/* 2. Interactive AI Meeting Co-Pilot (اكلمه ويرد واسأله ويرد) */}
      <div className="marble-card rounded-3xl p-4 sm:p-5 border border-[#38BDF8]/30 shadow-2xl space-y-3">
        <div className="flex items-center justify-between pb-2.5 border-b border-[#38BDF8]/20">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#1C1C24] border border-[#38BDF8]/30 flex items-center justify-center text-[#38BDF8]">
              <Bot className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-[#F8FAFC] flex items-center gap-1.5">
                <span>{isEn ? 'Meeting AI Co-Pilot' : 'المساعد الحواري الذكي للاجتماعات'}</span>
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              </h3>
              <p className="text-[10px] text-slate-400">
                {isEn ? 'Talk, ask questions, prepare and schedule in real-time' : 'تحدث معه واسأله عن الاجتماع ويرد عليك فوراً'}
              </p>
            </div>
          </div>
          <span className="text-[10px] bg-[#38BDF8]/15 text-[#7DD3FC] font-semibold px-2 py-0.5 rounded-full">
            {isEn ? 'Executive AI' : 'ذكاء تنفيذي مباشر'}
          </span>
        </div>

        {/* Quick Suggestion Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
          {quickPrompts.map((p, idx) => (
            <button
              key={idx}
              onClick={() => handleSendMessage(p.query)}
              className="text-[10px] font-medium px-2.5 py-1 rounded-xl bg-[#15151B] border border-[#38BDF8]/25 text-slate-300 hover:text-[#7DD3FC] hover:border-[#38BDF8]/50 whitespace-nowrap transition-colors cursor-pointer"
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Chat Stream Box */}
        <div className="h-64 overflow-y-auto space-y-3 pr-1 py-1 no-scrollbar rounded-2xl bg-[#0A0A0C]/60 p-3 border border-white/5">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs whitespace-pre-wrap leading-relaxed shadow-sm ${
                  m.sender === 'user'
                    ? 'bg-gradient-to-tr from-[#0284C7] via-[#38BDF8] to-[#E0F2FE] text-[#050814] font-semibold rounded-br-xs'
                    : 'bg-[#16161D] border border-[#38BDF8]/25 text-[#F8FAFC] rounded-bl-xs'
                }`}
              >
                {m.text}
                {m.sender === 'ai' && (
                  <div className="flex items-center justify-between gap-2 mt-2 pt-1 border-t border-white/5">
                    <button
                      onClick={() => {
                        setIsSpeaking(true);
                        speakText(m.text, {
                          lang: isEn ? 'en-US' : 'ar-SA',
                          onStart: () => setIsSpeaking(true),
                          onEnd: () => setIsSpeaking(false),
                          onError: () => setIsSpeaking(false),
                        });
                      }}
                      className="text-[#7DD3FC] hover:text-[#BAE6FD] flex items-center gap-1 text-[10px] cursor-pointer"
                      title="استماع صوتي"
                    >
                      <Volume2 className="w-3 h-3 text-[#38BDF8]" />
                      <span>{isEn ? 'Listen' : 'استماع بالتحدث'}</span>
                    </button>
                    {isSpeaking && (
                      <button
                        onClick={() => {
                          stopSpeaking();
                          setIsSpeaking(false);
                        }}
                        className="text-[9px] text-slate-400 hover:text-rose-400 flex items-center gap-0.5 cursor-pointer"
                      >
                        <Square className="w-2.5 h-2.5 fill-current" />
                        <span>{isEn ? 'Stop' : 'إيقاف'}</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
              <span className="text-[9px] text-slate-500 mt-1 px-1">{m.timestamp}</span>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>

        {/* Chat Input Bar */}
        <div className="flex items-center gap-2 pt-1">
          <div className="relative flex-1">
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSendMessage();
              }}
              placeholder={
                isEn
                  ? 'Ask meeting questions, or say: "Schedule meeting with John tomorrow at 2 PM"...'
                  : 'اسأله عن أي اجتماع، أو قل له: "بكره عندي اجتماع مع فهد الساعة 2 الظهر"...'
              }
              className="w-full bg-[#121216] border border-[#38BDF8]/30 rounded-2xl px-4 py-2.5 text-xs text-[#F8FAFC] placeholder-stone-500 focus:outline-none focus:border-[#38BDF8] transition-all"
            />
          </div>

          {isSupported && (
            <button
              onClick={isListening ? stopListening : startListening}
              className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all cursor-pointer ${
                isListening
                  ? 'bg-rose-600 text-white animate-pulse'
                  : 'marble-card text-[#7DD3FC] hover:text-[#BAE6FD]'
              }`}
              title={isListening ? 'إيقاف المايك' : 'تحدث بالصوت'}
            >
              {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>
          )}

          <button
            onClick={() => handleSendMessage()}
            className="w-9 h-9 rounded-xl btn-gold flex items-center justify-center text-[#050814] transition-transform active:scale-95 cursor-pointer shrink-0 shadow-md"
            title="إرسال"
          >
            <Send className="w-4 h-4 rtl:rotate-180" />
          </button>
        </div>
      </div>

      {/* 3. Meetings List Filter & Cards */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 bg-[#121216] p-1 rounded-2xl border border-[#38BDF8]/20 text-xs">
            <button
              onClick={() => {
                playClickSound();
                setActiveTab('today');
              }}
              className={`px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
                activeTab === 'today' ? 'btn-gold shadow-sm' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {isEn ? 'Today' : 'اجتماعات اليوم'} ({todayMeetings.length})
            </button>
            <button
              onClick={() => {
                playClickSound();
                setActiveTab('upcoming');
              }}
              className={`px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
                activeTab === 'upcoming' ? 'btn-gold shadow-sm' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {isEn ? 'Upcoming' : 'القادمة'} ({upcomingMeetings.length})
            </button>
            <button
              onClick={() => {
                playClickSound();
                setActiveTab('past');
              }}
              className={`px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
                activeTab === 'past' ? 'btn-gold shadow-sm' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {isEn ? 'History' : 'المكتملة / السابقة'} ({pastMeetings.length})
            </button>
          </div>
        </div>

        {/* Selected List Content */}
        {(() => {
          const list =
            activeTab === 'today'
              ? todayMeetings
              : activeTab === 'upcoming'
              ? upcomingMeetings
              : pastMeetings;

          if (list.length === 0) {
            return (
              <div className="marble-card rounded-2xl p-6 text-center border border-dashed border-[#38BDF8]/25">
                <Users className="w-10 h-10 mx-auto text-slate-500 mb-2 opacity-50" />
                <h4 className="text-xs font-bold text-slate-300">
                  {activeTab === 'today'
                    ? isEn
                      ? 'No meetings scheduled for today'
                      : 'لا توجد اجتماعات مجدولة لليوم'
                    : activeTab === 'upcoming'
                    ? isEn
                      ? 'No upcoming meetings scheduled'
                      : 'لا توجد اجتماعات قادمة مسجلة'
                    : isEn
                    ? 'No past meeting history'
                    : 'لا يوجد سجل اجتماعات سابقة'}
                </h4>
                <p className="text-[11px] text-slate-400 mt-1">
                  {isEn
                    ? 'Ask the AI Co-Pilot above to schedule or prepare any meeting'
                    : 'تحدث مع المساعد الذكي بالأعلى أو اضغط على زر جدولة اجتماع لتنظيم مواعيدك'}
                </p>
              </div>
            );
          }

          return (
            <div className="space-y-2.5">
              {list.map((meeting) => (
                <div
                  key={meeting.id}
                  className={`marble-card rounded-2xl p-4 border transition-all ${
                    meeting.completed
                      ? 'opacity-65 border-emerald-500/30'
                      : 'border-[#38BDF8]/35 shadow-md hover:border-[#38BDF8]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      <button
                        onClick={() => handleToggle(meeting.id, meeting.completed)}
                        className="mt-0.5 text-slate-400 hover:text-[#38BDF8] transition-colors cursor-pointer shrink-0"
                      >
                        {meeting.completed ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-400 fill-emerald-400/20" />
                        ) : (
                          <Circle className="w-5 h-5 text-slate-400 hover:text-[#38BDF8]" />
                        )}
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4
                            className={`text-xs sm:text-sm font-bold text-[#F8FAFC] truncate ${
                              meeting.completed ? 'line-through text-slate-400' : ''
                            }`}
                          >
                            {meeting.title}
                          </h4>
                          <span className="text-[9px] bg-[#38BDF8]/20 text-[#7DD3FC] font-bold px-1.5 py-0.2 rounded-md border border-[#38BDF8]/35">
                            {formatArabicDate(meeting.date)}
                          </span>
                        </div>

                        {meeting.description && (
                          <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">
                            {meeting.description}
                          </p>
                        )}

                        <div className="flex items-center gap-3 mt-2 text-[10px] text-slate-400 flex-wrap">
                          {meeting.time && (
                            <span className="flex items-center gap-1 text-[#7DD3FC] font-semibold">
                              <Clock className="w-3 h-3 text-[#38BDF8]" />
                              <span>{meeting.time}</span>
                            </span>
                          )}
                          {meeting.estimatedMinutes && (
                            <span>{meeting.estimatedMinutes} دقيقة</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => {
                        playClickSound();
                        onDeleteTask(meeting.id);
                      }}
                      className="text-slate-500 hover:text-rose-400 p-1.5 rounded-xl hover:bg-rose-500/10 transition-colors cursor-pointer shrink-0"
                      title={isEn ? 'Delete' : 'حذف'}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Meeting Action Bar */}
                  <div className="flex items-center gap-2 mt-3 pt-2.5 border-t border-[#38BDF8]/15">
                    <button
                      onClick={() =>
                        handleSendMessage(
                          `حضرني للاجتماع التالي: "${meeting.title}" وما هي أهم نقاط النقاش والأهداف؟`
                        )
                      }
                      className="text-[10px] font-bold text-[#7DD3FC] hover:text-[#BAE6FD] px-2.5 py-1 rounded-lg bg-[#0F172A] border border-[#38BDF8]/25 flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <Sparkles className="w-3 h-3 text-[#38BDF8]" />
                      <span>{isEn ? 'AI Preparation' : 'تحضير ذكي للاجتماع'}</span>
                    </button>

                    <button
                      onClick={() =>
                        handleSendMessage(
                          `ما هي الأسئلة الصعبة المتوقعة في اجتماع: "${meeting.title}" وكيف أرد عليها؟`
                        )
                      }
                      className="text-[10px] font-bold text-slate-300 hover:text-[#7DD3FC] px-2.5 py-1 rounded-lg bg-[#0F172A] border border-white/10 flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <HelpCircle className="w-3 h-3 text-[#38BDF8]" />
                      <span>{isEn ? 'Simulate Q&A' : 'توقع الأسئلة'}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          );
        })()}
      </div>
    </div>
  );
};
