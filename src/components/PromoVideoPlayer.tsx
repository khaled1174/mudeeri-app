import React, { useEffect, useRef, useState } from 'react';
import { Play, Pause, Volume2, VolumeX, RotateCcw, Film } from 'lucide-react';
import { playClickSound } from '../utils/soundEffects';

interface PromoVideoPlayerProps {
  isEn?: boolean;
  autoPlay?: boolean;
  compact?: boolean;
}

const DURATION_SEC = 18;

const SCENES_AR = [
  {
    start: 0,
    end: 4.5,
    badge: 'إعلان الإطلاق الرسمي',
    title: 'مدير أعمالي الذكي',
    sub: 'تصميم Bento حديث وواجهة قيادية متكاملة',
  },
  {
    start: 4.5,
    end: 9.5,
    badge: 'ذكاء اصطناعي شامل',
    title: 'يسألك ويجيبك في كل شيء',
    sub: 'أعمال، علوم، وحياة يومية بإجابات ذكية فورية',
  },
  {
    start: 9.5,
    end: 14,
    badge: 'دائرة سيري + 6 أصوات ذكورية',
    title: 'صوت ذكاء اصطناعي طبيعي',
    sub: 'حامد، حمدان، فهد، معاذ، شاكر، وتيم',
  },
  {
    start: 14,
    end: 18,
    badge: 'Gmail • البريد • واتساب',
    title: 'ربط الرسائل والردود الذكية',
    sub: 'رتّب جدولك ورد على المدراء بضغطة واحدة',
  },
];

const SCENES_EN = [
  {
    start: 0,
    end: 4.5,
    badge: 'OFFICIAL LAUNCH',
    title: 'Mudeeri AI Executive',
    sub: 'Modern Bento Workspace & Sapphire UI',
  },
  {
    start: 4.5,
    end: 9.5,
    badge: 'LIVE SIRI ORB • 6 MALE VOICES',
    title: 'Natural Neural Male Audio',
    sub: 'Studio-quality voices with zero robotic tone',
  },
  {
    start: 9.5,
    end: 14,
    badge: 'GMAIL • EMAIL • WHATSAPP',
    title: 'Smart Comms & Auto-Reply',
    sub: 'Turn incoming manager messages into scheduled plans',
  },
  {
    start: 14,
    end: 18,
    badge: 'UNIVERSAL AI',
    title: 'Ask Anything In Life',
    sub: 'Instant answers across business, science, and daily life',
  },
];

export const PromoVideoPlayer: React.FC<PromoVideoPlayerProps> = ({
  isEn = false,
  autoPlay = true,
  compact = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(autoPlay);
  const [isMuted, setIsMuted] = useState(true);
  const [elapsed, setElapsed] = useState(0);
  const elapsedRef = useRef(0);

  const scenes = isEn ? SCENES_EN : SCENES_AR;
  const audioSrc = isEn ? './audio/promo-en.mp3' : './audio/promo-ar.mp3';

  // Initialize studio Neural AI MP3 audio element
  useEffect(() => {
    const audio = new Audio(audioSrc);
    audio.loop = true;
    audio.muted = true;
    audioRef.current = audio;

    return () => {
      audio.pause();
      audio.src = '';
      audioRef.current = null;
    };
  }, [audioSrc]);

  // Sync play/pause & mute with the studio audio track
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.muted = isMuted;
    if (isPlaying && !isMuted) {
      if (Math.abs(audio.currentTime - elapsedRef.current) > 1.2 && audio.duration) {
        audio.currentTime = elapsedRef.current % audio.duration;
      }
      audio.play().catch(() => {});
    } else if (!isPlaying) {
      audio.pause();
    }
  }, [isPlaying, isMuted]);

  // Canvas 30fps renderer
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = 640;
    const height = 360;
    canvas.width = width;
    canvas.height = height;

    let rafId = 0;
    let lastTs = performance.now();

    const drawFrame = (now: number) => {
      const dt = Math.min(0.1, (now - lastTs) / 1000);
      lastTs = now;

      if (isPlaying) {
        elapsedRef.current += dt;
        if (elapsedRef.current >= DURATION_SEC) {
          elapsedRef.current = 0;
          if (audioRef.current && !isMuted) {
            audioRef.current.currentTime = 0;
          }
        }
        setElapsed(elapsedRef.current);
      }

      const t = elapsedRef.current;
      const sceneIdx = Math.min(
        scenes.length - 1,
        Math.max(0, scenes.findIndex((s) => t >= s.start && t < s.end))
      );
      const scene = scenes[sceneIdx];
      const localProgress = Math.max(0, Math.min(1, (t - scene.start) / (scene.end - scene.start)));

      const bg = ctx.createLinearGradient(0, 0, width, height);
      bg.addColorStop(0, '#040712');
      bg.addColorStop(0.55, '#0B142C');
      bg.addColorStop(1, '#050814');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      const waveX = width * (0.25 + 0.5 * Math.sin(t * 0.45) * 0.5 + 0.25);
      const waveY = height * (0.35 + 0.2 * Math.cos(t * 0.6));
      const aurora = ctx.createRadialGradient(waveX, waveY, 20, waveX, waveY, 250);
      aurora.addColorStop(0, 'rgba(56, 189, 248, 0.28)');
      aurora.addColorStop(0.5, 'rgba(99, 102, 241, 0.16)');
      aurora.addColorStop(1, 'rgba(4, 7, 18, 0)');
      ctx.fillStyle = aurora;
      ctx.fillRect(0, 0, width, height);

      const cx = width / 2;
      const cy = 128;

      if (sceneIdx === 2) {
        for (let r = 0; r < 3; r++) {
          const rad = 42 + r * 16 + Math.sin(t * 4 + r) * 7;
          ctx.beginPath();
          ctx.arc(cx, cy, rad, 0, Math.PI * 2);
          ctx.strokeStyle =
            r === 0
              ? 'rgba(56, 189, 248, 0.7)'
              : r === 1
              ? 'rgba(99, 102, 241, 0.5)'
              : 'rgba(34, 211, 238, 0.35)';
          ctx.lineWidth = 3;
          ctx.stroke();
        }
        const orbGrad = ctx.createRadialGradient(cx - 8, cy - 8, 4, cx, cy, 34);
        orbGrad.addColorStop(0, '#E0F2FE');
        orbGrad.addColorStop(0.5, '#38BDF8');
        orbGrad.addColorStop(1, '#4F46E5');
        ctx.fillStyle = orbGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, 34, 0, Math.PI * 2);
        ctx.fill();
      } else if (sceneIdx === 3) {
        const pills = ['Gmail', 'WhatsApp', 'Calendar'];
        pills.forEach((label, idx) => {
          const offset = Math.sin(t * 2.5 + idx * 1.3) * 6;
          const px = cx - 150 + idx * 110;
          const py = cy - 22 + offset;
          ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(px, py, 92, 42, 12);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#BAE6FD';
          ctx.font = 'bold 14px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(label, px + 46, py + 26);
        });
      } else {
        const pulse = 1 + Math.sin(t * 3) * 0.06;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(pulse, pulse);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.7)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(-40, -40, 80, 80, 22);
        ctx.stroke();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.fill();
        ctx.fillStyle = '#7DD3FC';
        ctx.font = '900 34px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(sceneIdx === 1 ? 'AI' : 'M', 0, 2);
        ctx.restore();
      }

      const alpha = Math.min(1, localProgress * 4);
      const slideY = (1 - Math.min(1, localProgress * 3)) * 12;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#38BDF8';
      ctx.font = 'bold 13px Cairo, sans-serif';
      ctx.fillText(scene.badge, cx, 42 + slideY * 0.4);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 28px Cairo, sans-serif';
      ctx.fillText(scene.title, cx, 232 + slideY);
      ctx.fillStyle = '#CBD5E1';
      ctx.font = '600 15px Cairo, sans-serif';
      ctx.fillText(scene.sub, cx, 266 + slideY);
      ctx.restore();

      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(36, height - 24, width - 72, 4);
      const progGrad = ctx.createLinearGradient(36, 0, width - 36, 0);
      progGrad.addColorStop(0, '#38BDF8');
      progGrad.addColorStop(1, '#818CF8');
      ctx.fillStyle = progGrad;
      ctx.fillRect(36, height - 24, (width - 72) * (t / DURATION_SEC), 4);

      rafId = requestAnimationFrame(drawFrame);
    };

    rafId = requestAnimationFrame(drawFrame);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, isMuted, isEn, scenes]);

  const handleTogglePlay = () => {
    playClickSound();
    setIsPlaying((prev) => !prev);
  };

  const handleToggleMute = () => {
    playClickSound();
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (!nextMuted && audioRef.current) {
      audioRef.current.muted = false;
      audioRef.current.currentTime = elapsedRef.current;
      audioRef.current.play().catch(() => {});
      setIsPlaying(true);
    } else if (nextMuted && audioRef.current) {
      audioRef.current.muted = true;
    }
  };

  const handleRestart = () => {
    playClickSound();
    elapsedRef.current = 0;
    setElapsed(0);
    if (audioRef.current) {
      audioRef.current.currentTime = 0;
      if (!isMuted) audioRef.current.play().catch(() => {});
    }
    setIsPlaying(true);
  };

  const formatSec = (s: number) => `0:${String(Math.floor(s)).padStart(2, '0')}`;

  return (
    <div className="bento-card-hero rounded-3xl overflow-hidden border border-sky-400/35 shadow-xl">
      <div className="px-3.5 py-2 flex items-center justify-between border-b border-white/10 bg-[#040712]/60">
        <div className="flex items-center gap-2 text-xs font-black text-sky-300">
          <Film className="w-4 h-4 text-sky-400" />
          <span>{isEn ? 'Official Promo Video' : '🎬 فيديو الإعلان الرسمي للتطبيق'}</span>
        </div>
        <span className="text-[10px] font-mono text-slate-400">
          {formatSec(elapsed)} / {formatSec(DURATION_SEC)}
        </span>
      </div>

      <div className="relative w-full aspect-video bg-[#040712]">
        <canvas
          ref={canvasRef}
          onClick={handleTogglePlay}
          className="w-full h-full block cursor-pointer"
        />

        <div
          className={`absolute bottom-3 inset-x-3 flex items-center justify-between gap-2 ${
            compact ? 'text-[10px]' : 'text-xs'
          }`}
        >
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleTogglePlay}
              className="px-2.5 py-1.5 rounded-xl bg-slate-950/80 hover:bg-slate-900 border border-sky-400/40 text-white font-bold flex items-center gap-1 cursor-pointer backdrop-blur-md"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5 text-sky-300" /> : <Play className="w-3.5 h-3.5 text-sky-300" />}
              <span>{isPlaying ? (isEn ? 'Pause' : 'إيقاف') : isEn ? 'Play' : 'تشغيل'}</span>
            </button>

            <button
              type="button"
              onClick={handleRestart}
              className="p-1.5 rounded-xl bg-slate-950/80 hover:bg-slate-900 border border-white/15 text-slate-300 cursor-pointer backdrop-blur-md"
              title={isEn ? 'Replay' : 'إعادة'}
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleToggleMute}
            className={`px-2.5 py-1.5 rounded-xl border font-bold flex items-center gap-1 cursor-pointer backdrop-blur-md ${
              isMuted
                ? 'bg-slate-950/80 border-white/15 text-slate-300'
                : 'bg-sky-500/25 border-sky-400 text-sky-200'
            }`}
          >
            {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5 text-sky-300" />}
            <span>{isMuted ? (isEn ? 'Play AI Voice' : 'تشغيل صوت المذيع') : isEn ? 'Audio ON' : 'الصوت شغّال'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
