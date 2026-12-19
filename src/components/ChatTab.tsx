import React, { useState, useRef, useEffect } from 'react';
import { ChatMessage, ManagerProfile, Task, VacationConfig } from '../types';
import { askUniversalAi } from '../utils/universalAi';
import { useSpeechRecognition } from '../utils/useSpeechRecognition';
import { speakText, stopSpeaking } from '../utils/speechSynthesis';
import { buildWhatsAppUrl, buildGmailComposeUrl } from '../utils/integrations';
import {
  Send,
  Mic,
  Volume2,
  VolumeX,
  Square,
  Palmtree,
  MessageCircle,
  Mail,
  Sparkles,
} from 'lucide-react';
import { playClickSound, playTaskCompleteSound } from '../utils/soundEffects';
import { SupportedLanguage, t } from '../utils/i18n';
import { sanitizeInput } from '../utils/security';

interface ChatTabProps {
  manager: ManagerProfile;
  messages: ChatMessage[];
  tasks: Task[];
  vacationConfig?: VacationConfig;
  currentLanguage?: SupportedLanguage;
  onSendMessage: (msg: ChatMessage) => void;
  onAddTaskFromChat: (task: Partial<Task>) => void;
  onOpenVoiceModal?: () => void;
  onOpenVacationModal?: () => void;
}

export const ChatTab: React.FC<ChatTabProps> = ({
  manager,
  messages,
  tasks,
  vacationConfig,
  currentLanguage = 'ar',
  onSendMessage,
  onAddTaskFromChat,
  onOpenVoiceModal,
  onOpenVacationModal,
}) => {
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState<boolean>(() => {
    return localStorage.getItem('mudeeri_auto_speak') !== 'false';
  });

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const isEn = currentLanguage !== 'ar';

  const { isListening, startListening, stopListening, isSupported, error: micError } =
    useSpeechRecognition((newText) => {
      setInputText((prev) => (prev ? prev + ' ' : '') + newText);
    });

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  const quickPrompts = isEn
    ? [
        'Ask me a question to improve my day',
        'Explain quantum computing simply',
        'I got a message from my manager about 4 PM call',
        'Schedule meeting with Fahad tomorrow at 2 PM',
      ]
    : [
        'اسألني سؤالاً لتطوير يومي 🎯',
        'ما فوائد النوم المبكر وكيف أنظم وقتي؟',
        'جاني رسالة من المدير عن اجتماع بكره الساعة 11',
        'سجل اجتماع مع فهد بكره الساعة 2 الظهر',
      ];

  const handleSpeak = (text: string) => {
    setIsSpeaking(true);
    speakText(text, {
      lang: isEn ? 'en-US' : 'ar-SA',
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false),
    });
  };

  const handleStopSpeaking = () => {
    stopSpeaking();
    setIsSpeaking(false);
  };

  const handleToggleAutoSpeak = () => {
    playClickSound();
    const nextState = !autoSpeak;
    setAutoSpeak(nextState);
    localStorage.setItem('mudeeri_auto_speak', String(nextState));
    if (!nextState) {
      handleStopSpeaking();
    }
  };

  const handleSend = async (textToSend?: string) => {
    const text = textToSend || inputText;
    if (!text.trim()) return;

    if (isListening) {
      stopListening();
    }

    handleStopSpeaking();
    playClickSound();

    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      sender: 'user',
      text: sanitizeInput(text),
      timestamp: new Date().toLocaleTimeString(isEn ? 'en-US' : 'ar-SA', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };

    onSendMessage(userMsg);
    if (!textToSend) setInputText('');

    setIsTyping(true);
    try {
      const reply = await askUniversalAi(text, tasks, currentLanguage, vacationConfig);
      const managerMsg: ChatMessage = {
        id: `msg-${Date.now() + 1}`,
        sender: 'manager',
        text: reply.text,
        draftReply: reply.draftReply,
        replySubject: reply.replySubject,
        timestamp: new Date().toLocaleTimeString(isEn ? 'en-US' : 'ar-SA', {
          hour: '2-digit',
          minute: '2-digit',
        }),
      };

      onSendMessage(managerMsg);
      setIsTyping(false);

      const itemsToAdd = reply.createdTasks?.length
        ? reply.createdTasks
        : reply.createdTask
        ? [reply.createdTask]
        : [];
      if (itemsToAdd.length > 0) {
        itemsToAdd.forEach((t) => onAddTaskFromChat(t));
        playTaskCompleteSound();
      }

      if (autoSpeak) {
        handleSpeak(reply.text);
      }
    } catch {
      setIsTyping(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100dvh-180px)] md:h-[calc(100dvh-140px)] pb-2 text-start">
      {/* Compact Top Chat Strip */}
      <div className="bento-card rounded-2xl px-3.5 py-2.5 mb-3 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-sky-400 to-indigo-500 p-[1.5px] shrink-0">
            <span className="bg-[#070C18] w-full h-full rounded-[10px] flex items-center justify-center text-base">
              {manager.avatar || '💼'}
            </span>
          </div>
          <div className="min-w-0">
            <h3 className="text-xs sm:text-sm font-black text-white flex items-center gap-1.5 truncate">
              <span>{manager.name}</span>
              <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
            </h3>
            <p className="text-[10px] text-sky-300 truncate">
              {isEn ? 'Smart Executive Chat & Voice' : 'محادثة ذكية، جدولة، وصياغة ردود'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={handleToggleAutoSpeak}
            className={`text-[10px] px-2.5 py-1.5 rounded-xl flex items-center gap-1 transition-all cursor-pointer font-bold border ${
              autoSpeak
                ? 'bg-sky-500/20 border-sky-400/50 text-sky-200'
                : 'bg-slate-900 border-slate-800 text-slate-400'
            }`}
          >
            {autoSpeak ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{autoSpeak ? (isEn ? 'Auto Read' : 'نطق آلي') : isEn ? 'Muted' : 'صامت'}</span>
          </button>

          {onOpenVoiceModal && (
            <button
              onClick={() => {
                playClickSound();
                onOpenVoiceModal();
              }}
              className="text-[10px] px-2.5 py-1.5 rounded-xl flex items-center gap-1 bg-indigo-500/20 border border-indigo-400/40 text-indigo-200 font-bold cursor-pointer hover:bg-indigo-500/30"
              title={isEn ? 'Open Siri Voice Orb' : 'فتح دائرة الصوت التفاعلية'}
            >
              <Sparkles className="w-3.5 h-3.5 text-sky-300" />
              <span>{isEn ? 'Siri Orb' : 'سيري'}</span>
            </button>
          )}

          {onOpenVacationModal && (
            <button
              onClick={() => {
                playClickSound();
                onOpenVacationModal();
              }}
              className={`p-1.5 rounded-xl border transition-colors cursor-pointer ${
                vacationConfig?.isActive
                  ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-sky-300'
              }`}
              title={isEn ? 'Vacation Mode' : 'وضع الإجازة'}
            >
              <Palmtree className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Speaking Active Indicator Banner */}
      {isSpeaking && (
        <div className="bg-sky-500/15 border border-sky-400/35 rounded-2xl px-3.5 py-2 mb-2 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 text-sky-200 text-xs font-bold">
            <Volume2 className="w-4 h-4 text-sky-400 animate-bounce" />
            <span>{isEn ? 'Assistant speaking aloud...' : 'المساعد يتحدث بصوت رجالي...'}</span>
          </div>
          <button
            onClick={handleStopSpeaking}
            className="text-[10px] bg-slate-950 hover:bg-rose-950/60 text-slate-200 hover:text-rose-300 px-2.5 py-1 rounded-xl border border-slate-700 flex items-center gap-1 cursor-pointer"
          >
            <Square className="w-2.5 h-2.5 fill-current" />
            <span>{isEn ? 'Stop' : 'إيقاف'}</span>
          </button>
        </div>
      )}

      {/* Messages Feed */}
      <div className="flex-1 overflow-y-auto space-y-3 px-1 no-scrollbar">
        {messages.map((msg) => {
          const isUser = msg.sender === 'user';
          return (
            <div
              key={msg.id}
              className={`flex items-end gap-2 ${isUser ? 'justify-end' : 'justify-start'}`}
            >
              {!isUser && (
                <div className="w-7 h-7 rounded-xl bg-slate-900 border border-sky-400/30 flex items-center justify-center text-xs shrink-0">
                  {manager.avatar}
                </div>
              )}

              <div
                className={`max-w-[86%] rounded-2xl px-4 py-2.5 text-xs sm:text-sm leading-relaxed shadow-md ${
                  isUser
                    ? 'bg-gradient-to-r from-sky-400 to-indigo-500 text-slate-950 font-semibold rounded-be-none'
                    : 'bento-card text-slate-100 rounded-bs-none'
                }`}
              >
                <div className="whitespace-pre-line">{msg.text}</div>

                {/* One-tap WhatsApp / Gmail send actions if AI generated a reply */}
                {!isUser && msg.draftReply && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    <a
                      href={buildWhatsAppUrl(undefined, msg.draftReply)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 text-[10px] font-bold inline-flex items-center gap-1"
                    >
                      <MessageCircle className="w-3 h-3" />
                      <span>{isEn ? 'Send WhatsApp' : 'إرسال عبر واتساب'}</span>
                    </a>
                    <a
                      href={buildGmailComposeUrl('', msg.replySubject || '', msg.draftReply)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1 rounded-xl bg-rose-500/15 border border-rose-400/35 text-rose-300 text-[10px] font-bold inline-flex items-center gap-1"
                    >
                      <Mail className="w-3 h-3" />
                      <span>{isEn ? 'Open Gmail' : 'فتح في Gmail'}</span>
                    </a>
                  </div>
                )}

                <div className="flex items-center justify-between gap-3 mt-1.5 pt-1 border-t border-white/10">
                  <span
                    className={`text-[9px] ${
                      isUser ? 'text-slate-950/75 font-bold' : 'text-slate-500'
                    }`}
                  >
                    {msg.timestamp}
                  </span>

                  {!isUser && (
                    <button
                      onClick={() => handleSpeak(msg.text)}
                      className="text-slate-400 hover:text-sky-300 p-1 rounded-lg transition-colors cursor-pointer flex items-center gap-1 text-[10px]"
                      title={isEn ? 'Listen' : 'استماع'}
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span className="text-[9px]">{isEn ? 'Speak' : 'استمع'}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {isTyping && (
          <div className="flex items-center gap-2 text-slate-400 text-xs py-2">
            <div className="w-7 h-7 rounded-xl bg-slate-900 border border-sky-400/30 flex items-center justify-center text-xs">
              {manager.avatar}
            </div>
            <div className="bento-card px-3 py-2 rounded-2xl flex items-center gap-1">
              <span className="w-1.5 h-1.5 bg-sky-400 rounded-full animate-bounce [animation-delay:-0.3s]" />
              <span className="w-1.5 h-1.5 bg-sky-400 rounded-full animate-bounce [animation-delay:-0.15s]" />
              <span className="w-1.5 h-1.5 bg-sky-400 rounded-full animate-bounce" />
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Voice Dictation Status Pill */}
      {isListening && (
        <div className="bg-rose-950/50 border border-rose-500/40 rounded-xl px-3 py-1.5 my-1.5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 text-rose-200 text-xs">
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
            <span>{t('voiceListening', currentLanguage)}</span>
          </div>
          <button
            onClick={stopListening}
            className="text-[11px] bg-rose-600 text-white font-bold px-2.5 py-0.5 rounded-lg cursor-pointer"
          >
            {t('stop', currentLanguage)}
          </button>
        </div>
      )}

      {micError && (
        <div className="text-[11px] text-rose-300 bg-rose-950/50 p-2 rounded-xl border border-rose-500/30 my-1.5 shrink-0">
          {micError}
        </div>
      )}

      {/* Quick Prompts */}
      <div className="py-2 flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0">
        {quickPrompts.map((prompt, i) => (
          <button
            key={i}
            onClick={() => handleSend(prompt)}
            className="bento-card text-[11px] font-semibold hover:border-sky-400/50 text-slate-300 hover:text-sky-200 px-3 py-1.5 rounded-full whitespace-nowrap transition-all cursor-pointer shrink-0"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Elevated Input Composer — Zero Floating Overlay Obstruction */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="flex items-center gap-2 p-1.5 rounded-3xl bg-slate-900/95 border border-sky-400/30 shadow-xl shrink-0"
      >
        <button
          type="button"
          onClick={() => {
            playClickSound();
            if (onOpenVoiceModal) {
              onOpenVoiceModal();
            } else if (isSupported) {
              if (isListening) stopListening();
              else startListening();
            }
          }}
          className={`p-2.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-center shrink-0 ${
            isListening
              ? 'bg-rose-600 text-white border-rose-400'
              : 'bg-slate-950/80 text-sky-300 hover:text-white border-slate-700 hover:border-sky-400'
          }`}
          title={isEn ? 'Voice AI Orb' : 'المساعد الصوتي التفاعلي'}
        >
          <Mic className="w-4 h-4" />
        </button>

        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder={t('chatPlaceholder', currentLanguage)}
          className="flex-1 min-w-0 bg-transparent px-2.5 py-2 text-xs sm:text-sm text-white placeholder-slate-500 outline-none"
        />

        <button
          type="submit"
          disabled={!inputText.trim()}
          aria-label={isEn ? 'Send message' : 'إرسال الرسالة'}
          className="btn-accent disabled:opacity-40 disabled:cursor-not-allowed px-3.5 py-2.5 rounded-2xl flex items-center gap-1.5 cursor-pointer shrink-0 font-black text-xs"
        >
          <Send className="w-4 h-4 stroke-[2.5] -rotate-90" />
          <span>{isEn ? 'Send' : 'إرسال'}</span>
        </button>
      </form>
    </div>
  );
};
