import React, { useState, useEffect, useRef } from 'react';
import { Task, ManagerProfile, VacationConfig, ChatMessage } from '../types';
import { askUniversalAi } from '../utils/universalAi';
import { useSpeechRecognition } from '../utils/useSpeechRecognition';
import {
  speakText,
  stopSpeaking,
  MALE_VOICE_PROFILES,
  MaleVoiceProfileId,
  getSelectedVoiceProfile,
  setSelectedVoiceProfile,
  playVoicePreview,
} from '../utils/speechSynthesis';
import { playClickSound, playTaskCompleteSound } from '../utils/soundEffects';
import { buildWhatsAppUrl } from '../utils/integrations';
import {
  X,
  Mic,
  Volume2,
  VolumeX,
  Sparkles,
  Send,
  CheckCircle2,
  Keyboard,
  RotateCcw,
  Square,
  MessageCircle,
  UserCheck,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { SupportedLanguage } from '../utils/i18n';

interface VoiceAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  tasks: Task[];
  manager: ManagerProfile;
  vacationConfig?: VacationConfig;
  currentLanguage?: SupportedLanguage;
  onAddTask: (task: Task) => void;
  onSendMessage?: (msg: ChatMessage) => void;
}

// Live Audio-Reactive Siri Liquid Orb rendered at 60fps on HTML5 Canvas
const SiriOrbCanvas: React.FC<{
  status: 'listening' | 'thinking' | 'speaking' | 'idle';
  audioLevelRef: React.MutableRefObject<number>;
}> = ({ status, audioLevelRef }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let smoothedLevel = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = 220;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.scale(dpr, dpr);

    const cx = size / 2;
    const cy = size / 2;

    const render = (timeMs: number) => {
      const t = timeMs * 0.001;
      let targetLevel = audioLevelRef.current;

      if (status === 'speaking') {
        // Multi-harmonic male vocal cadence pulse
        targetLevel =
          0.35 +
          Math.abs(Math.sin(t * 7.2)) * 0.35 +
          Math.abs(Math.sin(t * 13.4)) * 0.2;
      } else if (status === 'thinking') {
        targetLevel = 0.25 + Math.sin(t * 5) * 0.1;
      } else if (status === 'idle') {
        targetLevel = 0.05 + Math.sin(t * 2.2) * 0.03;
      } else {
        // listening: keep subtle baseline breath + real mic spike
        targetLevel = Math.max(0.08, Math.min(1, targetLevel));
      }

      smoothedLevel += (targetLevel - smoothedLevel) * 0.22;

      ctx.clearRect(0, 0, size, size);

      const baseRadius = 46 + smoothedLevel * 18;

      // 1. Outer Soft Atmospheric Siri Halo
      const outerGrad = ctx.createRadialGradient(cx, cy, baseRadius * 0.3, cx, cy, baseRadius + 46);
      outerGrad.addColorStop(0, `rgba(56, 189, 248, ${0.28 + smoothedLevel * 0.3})`);
      outerGrad.addColorStop(0.5, `rgba(99, 102, 241, ${0.18 + smoothedLevel * 0.2})`);
      outerGrad.addColorStop(1, 'rgba(5, 8, 20, 0)');
      ctx.fillStyle = outerGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, baseRadius + 46, 0, Math.PI * 2);
      ctx.fill();

      // 2. Three Organic Deforming Siri Plasma Ribbons
      const layers = [
        { color: 'rgba(56, 189, 248, 0.55)', speed: 2.3, freq: 3, amp: 5 + smoothedLevel * 16, rot: t * 0.9 },
        { color: 'rgba(99, 102, 241, 0.50)', speed: -3.1, freq: 4, amp: 4 + smoothedLevel * 14, rot: -t * 1.1 },
        { color: 'rgba(34, 211, 238, 0.65)', speed: 4.0, freq: 5, amp: 3 + smoothedLevel * 12, rot: t * 1.4 },
      ];

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      layers.forEach((layer, idx) => {
        ctx.beginPath();
        const steps = 64;
        for (let i = 0; i <= steps; i++) {
          const angle = (i / steps) * Math.PI * 2;
          const wave =
            Math.sin(angle * layer.freq + t * layer.speed + idx) * layer.amp +
            Math.cos(angle * (layer.freq - 1) - t * 2.5) * (layer.amp * 0.45);
          const r = baseRadius + wave;
          const x = cx + Math.cos(angle + layer.rot * 0.2) * r;
          const y = cy + Math.sin(angle + layer.rot * 0.2) * r;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        const strokeGrad = ctx.createLinearGradient(cx - baseRadius, cy - baseRadius, cx + baseRadius, cy + baseRadius);
        strokeGrad.addColorStop(0, layer.color);
        strokeGrad.addColorStop(0.5, 'rgba(168, 85, 247, 0.45)');
        strokeGrad.addColorStop(1, 'rgba(125, 211, 252, 0.7)');
        ctx.strokeStyle = strokeGrad;
        ctx.lineWidth = 2.5 + smoothedLevel * 2.5;
        ctx.stroke();

        ctx.fillStyle = layer.color.replace(/0\.\d+\)/, `${0.14 + smoothedLevel * 0.1})`);
        ctx.fill();
      });

      // 3. Inner Luminous Sapphire Glass Core
      const coreGrad = ctx.createRadialGradient(
        cx - 10,
        cy - 12,
        4,
        cx,
        cy,
        baseRadius * 0.78
      );
      coreGrad.addColorStop(0, 'rgba(224, 242, 254, 0.95)');
      coreGrad.addColorStop(0.35, 'rgba(56, 189, 248, 0.85)');
      coreGrad.addColorStop(0.75, 'rgba(79, 70, 229, 0.85)');
      coreGrad.addColorStop(1, 'rgba(15, 23, 42, 0.9)');

      ctx.globalCompositeOperation = 'source-over';
      ctx.beginPath();
      ctx.arc(cx, cy, baseRadius * 0.76, 0, Math.PI * 2);
      ctx.fillStyle = coreGrad;
      ctx.fill();
      ctx.restore();

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [status, audioLevelRef]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: 220, height: 220 }}
      className="pointer-events-none select-none"
    />
  );
};

export const VoiceAssistantModal: React.FC<VoiceAssistantModalProps> = ({
  isOpen,
  onClose,
  tasks,
  manager,
  vacationConfig,
  currentLanguage = 'ar',
  onAddTask,
  onSendMessage,
}) => {
  const [userText, setUserText] = useState('');
  const [aiText, setAiText] = useState('');
  const [draftReply, setDraftReply] = useState<string | null>(null);
  const [createdTask, setCreatedTask] = useState<Partial<Task> | null>(null);
  const [status, setStatus] = useState<'listening' | 'thinking' | 'speaking' | 'idle'>('idle');
  const [isMuted, setIsMuted] = useState(false);
  const [showKeyboardInput, setShowKeyboardInput] = useState(false);
  const [manualInput, setManualInput] = useState('');
  const [voiceProfileId, setVoiceProfileId] = useState<MaleVoiceProfileId>(() =>
    getSelectedVoiceProfile()
  );

  const silenceTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const processInputRef = useRef<(t: string) => void>(() => {});
  const audioLevelRef = useRef<number>(0);
  const micStreamRef = useRef<MediaStream | null>(null);
  const micRafRef = useRef<number>(0);
  const micAudioCtxRef = useRef<AudioContext | null>(null);

  const isEn = currentLanguage !== 'ar';

  const {
    error: speechError,
    startListening,
    stopListening,
    resetTranscript,
  } = useSpeechRecognition(
    (newText) => {
      setUserText(newText);
      setStatus('listening');

      if (silenceTimeoutRef.current) {
        clearTimeout(silenceTimeoutRef.current);
      }
      if (newText.trim().length > 3) {
        silenceTimeoutRef.current = setTimeout(() => {
          processInputRef.current(newText);
        }, 1800);
      }
    },
    isEn ? 'en-US' : 'ar-SA'
  );

  // Stop live microphone AudioContext analyzer cleanly
  const stopMicAnalyzer = () => {
    if (micRafRef.current) {
      cancelAnimationFrame(micRafRef.current);
      micRafRef.current = 0;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((tr) => tr.stop());
      micStreamRef.current = null;
    }
    if (micAudioCtxRef.current) {
      micAudioCtxRef.current.close().catch(() => {});
      micAudioCtxRef.current = null;
    }
    audioLevelRef.current = 0;
  };

  // Start real microphone amplitude sampling for Siri Orb reactivity
  useEffect(() => {
    if (!isOpen || status !== 'listening') {
      stopMicAnalyzer();
      return;
    }

    let cancelled = false;
    const initAnalyzer = async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) return;
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true },
        });
        if (cancelled) {
          stream.getTracks().forEach((tr) => tr.stop());
          return;
        }
        micStreamRef.current = stream;
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        micAudioCtxRef.current = ctx;
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 128;
        analyser.smoothingTimeConstant = 0.72;
        source.connect(analyser);

        const data = new Uint8Array(analyser.frequencyBinCount);
        const sample = () => {
          if (cancelled) return;
          analyser.getByteFrequencyData(data);
          let sum = 0;
          for (let i = 0; i < data.length; i++) {
            sum += data[i];
          }
          const avg = sum / data.length / 255;
          audioLevelRef.current = Math.min(1, avg * 2.8);
          micRafRef.current = requestAnimationFrame(sample);
        };
        sample();
      } catch {
        // Fallback: gently pulse if mic access is blocked or already busy on device
        audioLevelRef.current = 0.2;
      }
    };

    initAnalyzer();
    return () => {
      cancelled = true;
      stopMicAnalyzer();
    };
  }, [isOpen, status]);

  useEffect(() => {
    if (isOpen) {
      setUserText('');
      setAiText('');
      setDraftReply(null);
      setCreatedTask(null);
      resetTranscript();
      setStatus('listening');
      startListening();
    } else {
      stopListening();
      stopSpeaking();
      stopMicAnalyzer();
      setStatus('idle');
      if (silenceTimeoutRef.current) {
        clearTimeout(silenceTimeoutRef.current);
      }
    }

    return () => {
      stopListening();
      stopSpeaking();
      stopMicAnalyzer();
      if (silenceTimeoutRef.current) {
        clearTimeout(silenceTimeoutRef.current);
      }
    };
  }, [isOpen]);

  const handleVoiceProfileChange = (id: MaleVoiceProfileId) => {
    playClickSound();
    setVoiceProfileId(id);
    setSelectedVoiceProfile(id);
    playVoicePreview(id, () => setStatus('speaking'), () => setStatus('idle'));
  };

  const handleProcessVoiceInput = async (textToProcess: string) => {
    if (!textToProcess.trim()) return;
    if (silenceTimeoutRef.current) {
      clearTimeout(silenceTimeoutRef.current);
    }

    stopListening();
    setStatus('thinking');
    playClickSound();

    if (onSendMessage) {
      onSendMessage({
        id: `msg-voice-user-${Date.now()}`,
        sender: 'user',
        text: textToProcess.trim(),
        timestamp: new Date().toLocaleTimeString(isEn ? 'en-US' : 'ar-SA', {
          hour: '2-digit',
          minute: '2-digit',
        }),
      });
    }

    try {
      const reply = await askUniversalAi(
        textToProcess,
        tasks,
        currentLanguage,
        vacationConfig
      );

      setAiText(reply.text);
      setDraftReply(reply.draftReply || null);

      const itemsToAdd = reply.createdTasks?.length
        ? reply.createdTasks
        : reply.createdTask
        ? [reply.createdTask]
        : [];

      if (itemsToAdd.length > 0) {
        let firstTask: Task | null = null;
        itemsToAdd.forEach((item, idx) => {
          const newTask: Task = {
            id: `task-voice-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
            title: item.title || 'مهمة مجدولة',
            description: item.description,
            time: item.time || '15:00',
            date: item.date || new Date().toISOString().split('T')[0],
            priority: item.priority || 'high',
            category: item.category || 'work',
            completed: false,
            estimatedMinutes: item.estimatedMinutes || 30,
          };
          if (idx === 0) firstTask = newTask;
          onAddTask(newTask);
        });
        if (firstTask) setCreatedTask(firstTask);
        playTaskCompleteSound();
        confetti({
          particleCount: 45,
          spread: 60,
          origin: { y: 0.6 },
          colors: ['#38BDF8', '#6366F1', '#22D3EE', '#E0F2FE'],
        });
      }

      if (onSendMessage) {
        onSendMessage({
          id: `msg-voice-ai-${Date.now()}`,
          sender: 'manager',
          text: reply.text,
          draftReply: reply.draftReply,
          replySubject: reply.replySubject,
          timestamp: new Date().toLocaleTimeString(isEn ? 'en-US' : 'ar-SA', {
            hour: '2-digit',
            minute: '2-digit',
          }),
        });
      }

      if (!isMuted) {
        setStatus('speaking');
        speakText(reply.text, {
          lang: isEn ? 'en-US' : 'ar-SA',
          voiceProfileId,
          onStart: () => setStatus('speaking'),
          onEnd: () => setStatus('idle'),
          onError: () => setStatus('idle'),
        });
      } else {
        setStatus('idle');
      }
    } catch {
      setStatus('idle');
    }
  };

  const handleOrbClick = () => {
    playClickSound();
    if (status === 'speaking') {
      stopSpeaking();
      setStatus('idle');
      return;
    }

    if (status === 'listening') {
      if (userText.trim().length > 0) {
        handleProcessVoiceInput(userText);
      } else {
        stopListening();
        setStatus('idle');
      }
    } else {
      setUserText('');
      setAiText('');
      setDraftReply(null);
      setCreatedTask(null);
      resetTranscript();
      setStatus('listening');
      startListening();
    }
  };

  const handleQuickPrompt = (prompt: string) => {
    setUserText(prompt);
    handleProcessVoiceInput(prompt);
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualInput.trim()) return;
    setUserText(manualInput);
    handleProcessVoiceInput(manualInput);
    setManualInput('');
    setShowKeyboardInput(false);
  };

  processInputRef.current = handleProcessVoiceInput;

  if (!isOpen) return null;

  const quickPrompts = isEn
    ? [
        'Schedule a meeting tomorrow with Fahad at 3 PM',
        'I received a message from my manager about a 4 PM call',
        "What's on my agenda today?",
        'I am heading out, organize my day and draft reply',
      ]
    : [
        'جاني رسالة من المدير عن اجتماع بكره الساعة 11',
        'رايح مشوار الآن، رتب وقتي واكتب رد احترافي',
        'وش مهامي واجتماعاتي المجدولة اليوم؟',
        'سجل اجتماع مع العميل يوم الخميس الساعة 4 العصر',
      ];

  return (
    <div className="fixed inset-0 z-50 bg-[#040712] text-slate-100 flex flex-col justify-between overflow-hidden select-none animate-fadeIn safe-top safe-bottom">
      {/* Background Sapphire & Indigo Nebula Glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[360px] h-[360px] bg-gradient-to-tr from-sky-500/15 via-indigo-500/15 to-cyan-400/10 rounded-full blur-[95px] pointer-events-none" />
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 w-[400px] h-[400px] bg-gradient-to-tr from-indigo-600/20 via-sky-500/15 to-cyan-500/15 rounded-full blur-[110px] pointer-events-none" />

      {/* 1. Top Bar */}
      <div className="relative z-10 px-4 sm:px-6 pt-3 pb-3 border-b border-sky-400/15 bg-[#050814]/80 backdrop-blur-xl space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 text-start min-w-0">
            <div className="relative shrink-0">
              <div className="w-10 h-10 rounded-2xl p-[1.5px] bg-gradient-to-tr from-sky-400 via-blue-500 to-indigo-500 flex items-center justify-center shadow-lg shadow-sky-500/25">
                <span className="bg-[#050814] w-full h-full rounded-[14px] flex items-center justify-center text-lg">
                  {manager.avatar}
                </span>
              </div>
              <span
                className={`absolute -bottom-0.5 -left-0.5 w-3 h-3 rounded-full border-2 border-[#050814] ${
                  status === 'listening'
                    ? 'bg-emerald-400 animate-ping'
                    : status === 'speaking'
                    ? 'bg-sky-400 animate-pulse'
                    : 'bg-emerald-500'
                }`}
              />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm font-black text-white truncate">{manager.name}</h2>
                <span className="text-[10px] bg-sky-500/15 text-sky-300 font-bold px-2 py-0.5 rounded-full border border-sky-400/30">
                  {isEn ? 'Male Executive Voice' : 'مساعد صوتي رجالي'}
                </span>
              </div>
              <div className="flex items-center gap-1.5 mt-0.5 text-xs">
                {status === 'listening' && (
                  <span className="text-emerald-400 font-semibold flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    {isEn ? 'Listening live...' : 'يستمع لصوتك الآن...'}
                  </span>
                )}
                {status === 'thinking' && (
                  <span className="text-sky-300 font-semibold flex items-center gap-1 animate-pulse">
                    <Sparkles className="w-3 h-3 text-sky-400" />
                    {isEn ? 'Organizing...' : 'يرتب طلبك بدقة...'}
                  </span>
                )}
                {status === 'speaking' && (
                  <span className="text-sky-400 font-semibold flex items-center gap-1">
                    <Volume2 className="w-3 h-3 animate-bounce" />
                    {isEn ? 'Speaking...' : 'يتحدث الآن...'}
                  </span>
                )}
                {status === 'idle' && (
                  <span className="text-slate-400">
                    {isEn ? 'Tap the Siri orb to talk' : 'اضغط على دائرة سيري للتحدث'}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => {
                playClickSound();
                if (!isMuted) stopSpeaking();
                setIsMuted(!isMuted);
              }}
              className={`p-2.5 rounded-2xl border transition-all cursor-pointer ${
                isMuted
                  ? 'bg-rose-950/40 border-rose-500/40 text-rose-300'
                  : 'bg-slate-900 border-sky-400/30 text-sky-300 hover:border-sky-400'
              }`}
              title={isMuted ? 'صامت' : 'صوت'}
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <button
              onClick={() => {
                playClickSound();
                stopListening();
                stopSpeaking();
                stopMicAnalyzer();
                onClose();
              }}
              className="p-2.5 rounded-2xl bg-slate-900 border border-slate-700 text-slate-300 hover:text-white hover:border-sky-400/50 transition-all cursor-pointer"
              title="إغلاق"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Live Male Voice Profile Switcher */}
        <div className="flex flex-wrap items-center gap-1.5 pb-0.5">
          <span className="text-[10px] text-slate-400 flex items-center gap-1 shrink-0 font-bold px-1">
            <UserCheck className="w-3 h-3 text-sky-400" />
            {isEn ? 'Voice:' : 'نبرة الصوت:'}
          </span>
          {MALE_VOICE_PROFILES.map((vp) => {
            const active = vp.id === voiceProfileId;
            return (
              <button
                key={vp.id}
                onClick={() => handleVoiceProfileChange(vp.id)}
                className={`text-[10px] px-2.5 py-1 rounded-xl border font-bold whitespace-nowrap transition-all cursor-pointer ${
                  active
                    ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                    : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {isEn ? vp.nameEn.split('—')[0].trim() : vp.nameAr}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Middle Live Speech & Dialog Viewport */}
      <div className="relative z-10 flex-1 px-4 sm:px-5 py-4 overflow-y-auto flex flex-col justify-center max-w-xl mx-auto w-full text-center">
        {userText ? (
          <div className="space-y-4 animate-fadeIn">
            <div className="inline-block p-4 rounded-3xl bg-slate-900/85 border border-sky-400/30 shadow-2xl backdrop-blur-md max-w-lg mx-auto">
              <div className="text-[11px] text-sky-300 font-bold mb-1 flex items-center justify-center gap-1.5">
                <Mic className="w-3.5 h-3.5 text-sky-400" />
                <span>{isEn ? 'You said:' : 'كلامك المباشر:'}</span>
              </div>
              <p className="text-base sm:text-xl font-bold text-white leading-relaxed">
                "{userText}"
                {status === 'listening' && (
                  <span className="inline-block w-1.5 h-5 bg-sky-400 ml-1 mr-1 animate-pulse" />
                )}
              </p>
            </div>

            {aiText && (
              <div className="p-4 sm:p-5 rounded-3xl marble-card-accent text-start max-w-lg mx-auto animate-fadeIn">
                <div className="flex items-center justify-between mb-2 pb-2 border-b border-sky-400/15">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-sky-400" />
                    <span className="text-xs font-bold text-sky-300">{manager.name}</span>
                  </div>
                  <span className="text-[10px] text-slate-400">
                    {new Date().toLocaleTimeString(isEn ? 'en-US' : 'ar-SA', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>

                <p className="text-xs sm:text-sm text-slate-100 leading-relaxed whitespace-pre-line font-medium">
                  {aiText}
                </p>

                {draftReply && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <a
                      href={buildWhatsAppUrl(undefined, draftReply)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[11px] font-bold inline-flex items-center gap-1.5"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>{isEn ? 'Send Reply on WhatsApp' : 'إرسال الرد عبر واتساب'}</span>
                    </a>
                  </div>
                )}

                {createdTask && (
                  <div className="mt-3 p-3 rounded-2xl bg-slate-950/75 border border-emerald-500/35 flex items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                        <CheckCircle2 className="w-4 h-4" />
                      </div>
                      <div className="text-start min-w-0">
                        <h4 className="text-xs font-bold text-emerald-300">
                          {isEn ? 'Scheduled Successfully' : 'تمت الجدولة بنجاح في الأجندة'}
                        </h4>
                        <p className="text-[11px] text-slate-300 mt-0.5 truncate">
                          {createdTask.title} • {createdTask.time}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-5 animate-fadeIn">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-sky-500/15 border border-sky-400/35 text-sky-300 text-xs font-bold">
                <Sparkles className="w-3.5 h-3.5 text-sky-400" />
                <span>{isEn ? 'Live Audio-Reactive Siri AI' : 'دائرة سيري التفاعلية بالصوت'}</span>
              </div>
              <h1 className="text-xl sm:text-3xl font-black text-white leading-snug">
                {isEn ? 'Speak naturally — I am listening' : 'تحدث الآن، والدائرة تتفاعل مع صوتك'}
              </h1>
              <p className="text-xs sm:text-sm text-slate-400 max-w-md mx-auto">
                {isEn
                  ? 'Schedule meetings, coordinate incoming manager messages, or organize your route on the go.'
                  : 'رتّب اجتماعاتك، تعامل مع رسائل المدير والواتساب، أو نظّم يومك وأنت في طريقك.'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-w-md mx-auto text-start">
              {quickPrompts.map((p, idx) => (
                <button
                  key={idx}
                  onClick={() => handleQuickPrompt(p)}
                  className="p-3 rounded-2xl bg-slate-900/80 hover:bg-slate-800/90 border border-sky-400/20 hover:border-sky-400/55 text-xs text-slate-300 hover:text-white transition-all cursor-pointer flex items-center gap-2"
                >
                  <span className="text-sky-400 font-bold">✦</span>
                  <span className="truncate">{p}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {speechError && (
          <div className="mt-4 p-3 rounded-2xl bg-rose-950/60 border border-rose-500/40 text-rose-200 text-xs text-center max-w-sm mx-auto">
            {speechError}
          </div>
        )}
      </div>

      {/* 3. Bottom Audio-Reactive Siri Canvas Orb */}
      <div className="relative z-10 px-4 pt-1 pb-5 flex flex-col items-center justify-center">
        <div className="relative w-[220px] h-[220px] flex items-center justify-center -my-4">
          <SiriOrbCanvas status={status} audioLevelRef={audioLevelRef} />

          <button
            onClick={handleOrbClick}
            aria-label={isEn ? 'Voice Control Orb' : 'دائرة التحكم الصوتي'}
            className="absolute w-20 h-20 rounded-full bg-slate-950/35 hover:bg-slate-950/20 backdrop-blur-sm border border-white/25 flex items-center justify-center text-white cursor-pointer transition-transform active:scale-95 shadow-2xl"
          >
            {status === 'speaking' ? (
              <Square className="w-6 h-6 text-rose-300 fill-current animate-pulse" />
            ) : status === 'thinking' ? (
              <Sparkles className="w-7 h-7 text-sky-200 animate-spin" />
            ) : (
              <Mic className={`w-7 h-7 text-white ${status === 'listening' ? 'animate-pulse' : ''}`} />
            )}
          </button>
        </div>

        <p className="text-xs text-slate-300 font-semibold tracking-wide mt-1">
          {status === 'listening'
            ? isEn
              ? 'Listening to your voice... Tap orb to send'
              : 'أستمع لنبرة صوتك الآن... اضغط على الدائرة للإرسال'
            : status === 'speaking'
            ? isEn
              ? 'Assistant speaking... Tap orb to stop'
              : 'المساعد يتحدث بصوت رجالي... اضغط للإيقاف'
            : status === 'thinking'
            ? isEn
              ? 'Processing request...'
              : 'جاري التنظيم والتنفيذ...'
            : isEn
            ? 'Tap the glowing orb to speak'
            : 'اضغط على دائرة سيري المضيئة للتحدث'}
        </p>

        <div className="mt-3 flex items-center gap-2.5">
          <button
            onClick={() => setShowKeyboardInput(!showKeyboardInput)}
            className="text-[11px] text-slate-300 hover:text-sky-300 flex items-center gap-1.5 transition-colors cursor-pointer py-1.5 px-3 rounded-xl bg-slate-900 border border-slate-800"
          >
            <Keyboard className="w-3.5 h-3.5" />
            <span>{isEn ? 'Type manually' : 'كتابة يدوية'}</span>
          </button>

          {userText && (
            <button
              onClick={() => {
                setUserText('');
                setAiText('');
                setDraftReply(null);
                setCreatedTask(null);
                resetTranscript();
                setStatus('listening');
                startListening();
              }}
              className="text-[11px] text-slate-300 hover:text-white flex items-center gap-1 transition-colors cursor-pointer py-1.5 px-3 rounded-xl bg-slate-900 border border-slate-800"
            >
              <RotateCcw className="w-3 h-3" />
              <span>{isEn ? 'Reset' : 'إعادة'}</span>
            </button>
          )}
        </div>

        {showKeyboardInput && (
          <form
            onSubmit={handleManualSubmit}
            className="w-full max-w-md mt-3 flex items-center gap-2 p-1.5 rounded-2xl bg-slate-900 border border-sky-400/35 shadow-xl animate-fadeIn"
          >
            <input
              type="text"
              value={manualInput}
              onChange={(e) => setManualInput(e.target.value)}
              placeholder={isEn ? 'Type command here...' : 'اكتب طلبك هنا للمساعد...'}
              className="flex-1 bg-transparent px-3 py-1.5 text-xs text-white focus:outline-none"
              autoFocus
            />
            <button type="submit" className="btn-accent p-2 rounded-xl cursor-pointer">
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
