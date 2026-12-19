import React, { useState } from 'react';
import { X, Gift, Copy, Check, Share2 } from 'lucide-react';
import { playClickSound } from '../utils/soundEffects';
import { SupportedLanguage } from '../utils/i18n';
import { PromoVideoPlayer } from './PromoVideoPlayer';

interface WelcomeAnnouncementModalProps {
  isOpen: boolean;
  onClose: () => void;
  isOwner?: boolean;
  currentLanguage?: SupportedLanguage;
}

export const WelcomeAnnouncementModal: React.FC<WelcomeAnnouncementModalProps> = ({
  isOpen,
  onClose,
  isOwner,
  currentLanguage = 'ar',
}) => {
  const [copied, setCopied] = useState(false);
  const isEn = currentLanguage !== 'ar';

  if (!isOpen) return null;

  const handleCopyCode = () => {
    playClickSound();
    navigator.clipboard.writeText('LAUNCH');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = () => {
    playClickSound();
    const shareTitle = isEn
      ? 'Smart Business Manager | Executive AI Suite'
      : 'تطبيق مدير أعمالي الذكي | الجناح التنفيذي';
    const shareText = isEn
      ? 'Experience Mudeeri AI! Smart Agenda, Siri Voice, Gmail & WhatsApp Sync & Universal AI:'
      : 'جرّب تطبيق مدير أعمالي الذكي لإدارة أعمالك اليومية بالصوت والذكاء الاصطناعي الشامل:';

    if (navigator.share) {
      navigator
        .share({
          title: shareTitle,
          text: shareText,
          url: window.location.href,
        })
        .catch(() => {});
    } else {
      navigator.clipboard.writeText(`${shareText} ${window.location.href}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleClose = () => {
    playClickSound();
    onClose();
  };

  return (
    <div
      onClick={handleClose}
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-fadeIn cursor-pointer"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bento-card border border-sky-400/35 rounded-3xl p-4 sm:p-6 w-full max-w-lg text-start relative shadow-2xl my-auto max-h-[92vh] overflow-y-auto cursor-default space-y-4"
      >
        {/* Top Row */}
        <div className="flex items-center justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1.5 bg-sky-500/15 border border-sky-400/35 text-sky-300 text-[10px] font-bold px-2.5 py-0.5 rounded-full">
              {isEn ? 'Official Launch Video' : 'إعلان الإطلاق المرئي'}
            </span>
            <h2 className="text-base sm:text-lg font-black text-white mt-1">
              {isEn
                ? isOwner
                  ? 'Welcome Back, Founder!'
                  : 'Welcome to Mudeeri AI'
                : isOwner
                ? 'مرحباً بك يا مؤسس في تطبيقك!'
                : 'مرحباً بك في «مدير أعمالي الذكي»!'}
            </h2>
          </div>

          <button
            onClick={handleClose}
            className="bento-card text-slate-300 hover:text-sky-300 p-2 rounded-xl transition-all cursor-pointer flex items-center gap-1 text-xs font-bold shrink-0"
            title={isEn ? 'Close announcement' : 'إغلاق الإعلان'}
          >
            <X className="w-4 h-4" />
            <span className="text-[11px]">{isEn ? 'Close' : 'إغلاق'}</span>
          </button>
        </div>

        {/* Interactive Motion Promo Video */}
        <PromoVideoPlayer isEn={isEn} autoPlay={true} />

        {/* Exclusive Launch Offer Strip */}
        <div className="bento-card-hero rounded-2xl p-3.5 text-start border border-sky-400/30 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs text-slate-200">
            <Gift className="w-4 h-4 text-sky-400 shrink-0" />
            <span>
              {isEn ? '50% Launch Promo Code:' : 'كود خصم 50% للإطلاق:'}{' '}
              <strong className="font-mono text-sky-300">LAUNCH</strong>
            </span>
          </div>

          <button
            onClick={handleCopyCode}
            className="btn-accent text-[11px] px-3 py-1.5 rounded-xl flex items-center gap-1.5 cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>{isEn ? 'Copied!' : 'تم النسخ'}</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>{isEn ? 'Copy Code' : 'نسخ الكود'}</span>
              </>
            )}
          </button>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            onClick={handleClose}
            className="w-full btn-accent py-3 rounded-2xl text-xs sm:text-sm font-black cursor-pointer flex items-center justify-center"
          >
            <span>{isEn ? 'Enter Dashboard' : 'الدخول إلى لوحة القيادة'}</span>
          </button>

          <button
            onClick={handleShare}
            className="w-full bento-card text-slate-200 hover:text-sky-300 font-bold py-3 rounded-2xl text-xs border border-white/10 transition-colors cursor-pointer flex items-center justify-center gap-2"
          >
            <Share2 className="w-3.5 h-3.5 text-sky-400" />
            <span>{isEn ? 'Share App' : 'مشاركة التطبيق'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
