import React, { useState } from 'react';
import { UserSubscription, SubscriptionTier } from '../types';
import {
  CreditCard,
  Lock,
  ShieldCheck,
  Crown,
  Mail,
  User,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  X,
  Ticket,
  Mic,
  MessageCircle,
  LayoutGrid,
  Phone,
  Eye,
  EyeOff,
} from 'lucide-react';
import { playStreakSound, playClickSound } from '../utils/soundEffects';
import confetti from 'canvas-confetti';
import { isValidLuhn, isValidExpiry, detectCardBrand } from '../utils/paymentValidation';
import { hashStringSHA256, isFounderCodeMatch, sanitizeInput } from '../utils/security';
import {
  saveMessagingPreferences,
  saveRegisteredContact,
  normalizeDigits,
  normalizeEmailInput,
  normalizePhoneInput,
} from '../utils/emailOtp';

interface OnboardingTrialModalProps {
  isOpen: boolean;
  allowClose?: boolean;
  onClose?: () => void;
  onCompleteTrial: (subscription: UserSubscription) => void;
  onActivateFounder: () => void;
}

const LIFETIME_VIP_PROMO_HASH = '6849dc5c4fc43e9e30850703d5ba015d1fff86b547f8ca11e7a8e9a10e2a2c4d';

export const OnboardingTrialModal: React.FC<OnboardingTrialModalProps> = ({
  isOpen,
  allowClose = false,
  onClose,
  onCompleteTrial,
  onActivateFounder,
}) => {
  const [entryMode, setEntryMode] = useState<'trial' | 'invite'>('trial');
  // Direct 2-step flow: 1. contact (Name + Phone + Email + App Password) -> 2. card (Bank Card)
  const [step, setStep] = useState<'contact' | 'card'>('contact');

  const [selectedPlan, setSelectedPlan] = useState<SubscriptionTier>('vip');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [appPassword, setAppPassword] = useState('');
  const [showAppPassword, setShowAppPassword] = useState(false);
  const [appPasswordHash, setAppPasswordHash] = useState('');
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [phoneAlerts, setPhoneAlerts] = useState(true);

  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  // Promo & Owner Code States
  const [promoCode, setPromoCode] = useState('');
  const [discountPercent, setDiscountPercent] = useState(0);
  const [promoFeedback, setPromoFeedback] = useState<{ text: string; isSuccess: boolean } | null>(null);

  if (!isOpen) return null;

  const baseVipPrice = 15;
  const baseProPrice = 10;
  const currentVipPrice = discountPercent > 0 ? (baseVipPrice * (100 - discountPercent)) / 100 : baseVipPrice;
  const currentProPrice = discountPercent > 0 ? (baseProPrice * (100 - discountPercent)) / 100 : baseProPrice;

  const handleApplyPromo = async () => {
    const code = promoCode.trim();
    if (!code) {
      setPromoFeedback({ text: '⚠️ يرجى كتابة رمز الخصم أو الدعوة أولاً', isSuccess: false });
      return;
    }

    if (await isFounderCodeMatch(code)) {
      playStreakSound();
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#38BDF8', '#E0F2FE', '#6366F1'],
      });
      onActivateFounder();
      return;
    }

    const hashed = await hashStringSHA256(code.toLowerCase());

    if (hashed === LIFETIME_VIP_PROMO_HASH) {
      const cleanName = sanitizeInput(name);
      playStreakSound();
      confetti({
        particleCount: 95,
        spread: 85,
        origin: { y: 0.55 },
        colors: ['#38BDF8', '#6366F1', '#22D3EE'],
      });
      setPromoFeedback({
        text: '♾️ تم قبول رمز الدعوة! جاري تفعيل العضوية الكاملة مجاناً للأبد...',
        isSuccess: true,
      });
      onCompleteTrial({
        tier: 'vip',
        planName: 'اشتراك كبار الشخصيات VIP — مجاني للأبد',
        price: 0,
        isOwner: false,
        founderVerified: false,
        promoVerified: true,
        badge: '♾️ VIP مجاني للأبد (دعوة خاصة)',
        isTrialActive: false,
        userName: cleanName || undefined,
        hasCompletedOnboarding: true,
      });
      return;
    }

    if (['LAUNCH', 'LAUNCH2026', 'MUDEERI', 'MUDEERI50', 'افتتاح', 'خصم'].includes(code.toUpperCase()) || code === 'افتتاح') {
      const alreadyUsed = localStorage.getItem('mudeeri_launch_code_used');
      if (alreadyUsed) {
        setPromoFeedback({
          text: '⚠️ كود خصم الافتتاح صالح للاستخدام لمرة واحدة فقط وقد تم استخدامه مسبقاً!',
          isSuccess: false,
        });
        return;
      }
      playStreakSound();
      confetti({ particleCount: 50, spread: 60, colors: ['#38BDF8', '#E0F2FE', '#6366F1'] });
      setDiscountPercent(50);
      setPromoFeedback({
        text: '🎉 تم تفعيل كود خصم الافتتاح 50% لمرة واحدة!',
        isSuccess: true,
      });
      return;
    }

    setPromoFeedback({
      text: '❌ الرمز المدخل غير صحيح. تأكد من الرمز وحاول مجدداً.',
      isSuccess: false,
    });
  };

  const handleCardNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let val = normalizeDigits(e.target.value).replace(/\D/g, '');
    if (val.length > 16) val = val.slice(0, 16);
    const formatted = val.match(/.{1,4}/g)?.join(' ') || val;
    setCardNumber(formatted);
  };

  const handleExpiryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let val = normalizeDigits(e.target.value).replace(/\D/g, '');
    if (val.length > 4) val = val.slice(0, 4);
    if (val.length >= 3) {
      val = `${val.slice(0, 2)}/${val.slice(2)}`;
    }
    setExpiry(val);
  };

  const handleCvvChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let val = normalizeDigits(e.target.value).replace(/\D/g, '');
    if (val.length > 4) val = val.slice(0, 4);
    setCvv(val);
  };

  // STEP 1: Save Name + Phone + Email + Hashed App Password -> Proceed directly to Card Step
  const handleStep1ContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    const cleanName = sanitizeInput(name);
    const cleanEmail = normalizeEmailInput(email);
    const cleanPhone = normalizePhoneInput(phone);
    const phoneDigitsCount = cleanPhone.replace(/\D/g, '').length;

    if (!cleanName || cleanName.length < 2) {
      setErrorMessage('يرجى كتابة اسمك أو لقبك القيادي');
      return;
    }

    if (phoneDigitsCount < 8 || phoneDigitsCount > 15) {
      setErrorMessage('يرجى إدخال رقم جوال صحيح (مثال: 0501234567 أو +966501234567)');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    if (!emailRegex.test(cleanEmail)) {
      setErrorMessage('يرجى كتابة بريد إلكتروني صحيح للتواصل (مثال: name@gmail.com)');
      return;
    }

    if (appPassword.trim().length < 6) {
      setErrorMessage('يرجى إنشاء كلمة مرور لحسابك في التطبيق (6 خانات على الأقل)');
      return;
    }

    if (cleanEmail !== email) setEmail(cleanEmail);
    if (cleanPhone !== phone) setPhone(cleanPhone);

    const hashedPass = await hashStringSHA256(appPassword.trim());
    setAppPasswordHash(hashedPass);

    saveMessagingPreferences({
      emailAlerts,
      phoneAlerts,
      email: cleanEmail,
      phone: cleanPhone,
      preferredChannel: emailAlerts && phoneAlerts ? 'both' : phoneAlerts ? 'sms' : 'email',
    });

    saveRegisteredContact({
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
    });

    playStreakSound();
    setStep('card');
  };

  // STEP 3: Final Step — Bank Card Confirmation & Account Activation
  const handleStep3CardSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    const cleanCard = cardNumber.replace(/\s/g, '');
    if (cleanCard.length < 15) {
      setErrorMessage('يرجى إدخال رقم بطاقة صحيح ومكتمل');
      return;
    }

    if (!isValidLuhn(cleanCard)) {
      setErrorMessage('❌ رقم البطاقة غير صحيح أو عشوائي (فشل الفحص المصرفي Luhn). يرجى إدخال رقم بطاقة حقيقي.');
      return;
    }

    const expiryCheck = isValidExpiry(expiry);
    if (!expiryCheck.isValid) {
      setErrorMessage(`❌ ${expiryCheck.message || 'تاريخ انتهاء البطاقة غير صحيح'}`);
      return;
    }

    if (cvv.length < 3) {
      setErrorMessage('يرجى إدخال رمز الأمان CVC (3 أو 4 أرقام خلف البطاقة)');
      return;
    }

    const cleanName = sanitizeInput(name) || 'المستخدم القيادي';
    const cleanPhone = normalizePhoneInput(phone);
    const cleanEmail = normalizeEmailInput(email) || `${cleanPhone.replace(/\D/g, '')}@phone.mudeeri`;

    playStreakSound();
    confetti({
      particleCount: 100,
      spread: 90,
      origin: { y: 0.5 },
      colors: ['#38BDF8', '#E0F2FE', '#6366F1'],
    });

    const trialEndsAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    const last4 = cleanCard.slice(-4);
    const finalPrice = selectedPlan === 'vip' ? currentVipPrice : currentProPrice;

    if (discountPercent > 0) {
      localStorage.setItem('mudeeri_launch_code_used', 'true');
    }

    const planBadge =
      discountPercent > 0
        ? selectedPlan === 'vip'
          ? `👑 باقة VIP (خصم ${discountPercent}% لمرة واحدة)`
          : `⚡ باقة Pro (خصم ${discountPercent}% لمرة واحدة)`
        : selectedPlan === 'vip'
        ? '👑 باقة VIP (تجربة 7 أيام)'
        : '⚡ باقة Pro (تجربة 7 أيام)';

    onCompleteTrial({
      tier: selectedPlan,
      planName: selectedPlan === 'vip' ? 'اشتراك كبار الشخصيات VIP' : 'الاشتراك القياسي Pro',
      price: finalPrice,
      isOwner: false,
      badge: planBadge,
      isTrialActive: true,
      trialEndsAt,
      userEmail: cleanEmail,
      userPhone: cleanPhone,
      userName: cleanName,
      appPasswordHash: appPasswordHash || undefined,
      cardLast4: last4,
      cardBrand: detectCardBrand(cleanCard),
      hasCompletedOnboarding: true,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#040712] overflow-y-auto overflow-x-hidden p-3 sm:p-5 safe-top safe-bottom">
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] right-[-10%] w-[320px] h-[320px] rounded-full bg-sky-500/18 blur-[110px]" />
        <div className="absolute bottom-[-10%] left-[-10%] w-[340px] h-[340px] rounded-full bg-indigo-500/18 blur-[120px]" />
      </div>

      <div className="relative z-10 w-full max-w-[min(32rem,100%)] mx-auto my-2 sm:my-6 space-y-3.5 animate-fadeIn">
        {/* Exterior Brand Crest Hero with Distinct Shield Avatar */}
        <div className="bento-card-hero rounded-[28px] p-4 sm:p-5 text-center relative overflow-hidden">
          {allowClose && onClose && (
            <button
              type="button"
              onClick={() => {
                playClickSound();
                onClose();
              }}
              className="absolute top-3.5 left-3.5 text-slate-400 hover:text-sky-300 p-2 rounded-2xl bg-slate-950/60 border border-white/10 transition-colors cursor-pointer z-10"
              title="إغلاق"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          {/* Brand-New Shield Avatar Crest matching Home-Screen Icon */}
          <div className="relative mx-auto w-16 h-16 mb-3">
            <span className="absolute inset-0 rounded-2xl bg-sky-400/30 blur-md animate-pulse" />
            <img
              src="./app-avatar.svg"
              alt="شعار مدير أعمالي الذكي"
              className="relative w-16 h-16 rounded-2xl shadow-xl border border-sky-400/40"
            />
          </div>

          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-sky-500/15 border border-sky-400/30 text-[10px] font-black text-sky-300 mb-1.5 tracking-wide">
            <span>Qiyadix</span>
            <span>•</span>
            <span>قياديكس</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
            قياديكس — مدير أعمالي الذكي
          </h1>
          <p className="text-xs text-slate-300 mt-1 max-w-sm mx-auto leading-relaxed">
            مكتبك التنفيذي الذكي — تنظيم المواعيد، ربط Gmail وواتساب، والذكاء الاصطناعي الشامل
          </p>

          <div className="flex flex-wrap items-center justify-center gap-1.5 mt-3">
            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-full bg-sky-500/12 border border-sky-400/25 text-sky-200">
              <Mic className="w-3 h-3 text-sky-400" />
              أصوات عصبية رجالية
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-500/12 border border-emerald-400/25 text-emerald-200">
              <MessageCircle className="w-3 h-3 text-emerald-400" />
              ربط Gmail وواتساب
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-full bg-indigo-500/12 border border-indigo-400/25 text-indigo-200">
              <LayoutGrid className="w-3 h-3 text-indigo-400" />
              تصميم Bento الفاخر
            </span>
          </div>
        </div>

        {/* Main Access Card */}
        <div className="bento-card rounded-[28px] p-4 sm:p-6 text-start space-y-4">
          {/* Top Mode Switcher (Only visible on Step 1) */}
          {step === 'contact' && (
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[#040712] border border-white/10">
              <button
                type="button"
                onClick={() => {
                  playClickSound();
                  setEntryMode('trial');
                  setPromoFeedback(null);
                  setErrorMessage('');
                }}
                className={`py-2 px-3 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  entryMode === 'trial'
                    ? 'btn-accent shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>تسجيل حساب جديد</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  playClickSound();
                  setEntryMode('invite');
                  setPromoFeedback(null);
                  setErrorMessage('');
                }}
                className={`py-2 px-3 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  entryMode === 'invite'
                    ? 'btn-accent shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Ticket className="w-3.5 h-3.5" />
                <span>رمز خصم / دعوة</span>
              </button>
            </div>
          )}

          {entryMode === 'invite' && step === 'contact' ? (
            /* Quick Friends & Promo Invite Tab */
            <div className="space-y-3.5 animate-fadeIn">
              <div className="p-3.5 rounded-2xl bg-sky-500/10 border border-sky-400/25 flex items-start gap-2.5">
                <Crown className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
                <div>
                  <h2 className="text-xs sm:text-sm font-black text-white">
                    الدخول برمز الدعوة أو الخصم الخاص
                  </h2>
                  <p className="text-[11px] text-slate-300 mt-0.5 leading-relaxed">
                    أدخل رمز الدعوة أو الخصم لتفعيل عضويتك فوراً بدون الحاجة لبطاقة بنكية.
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  اسمك أو لقبك (اختياري)
                </label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="مثال: أبو فهد / خالد"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-xl bg-[#040712] border border-white/15 focus:border-sky-400 pr-3 pl-9 py-2.5 text-xs text-white placeholder-slate-500 outline-none"
                  />
                  <User className="w-4 h-4 text-slate-500 absolute left-3 top-2.5 pointer-events-none" />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  رمز الدعوة أو الخصم <span className="text-sky-400">*</span>
                </label>
                <input
                  type="text"
                  placeholder="أدخل الرمز هنا..."
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleApplyPromo();
                    }
                  }}
                  className="w-full min-w-0 rounded-xl bg-[#040712] border border-sky-400/35 focus:border-sky-400 px-3.5 py-2.5 text-sm font-mono text-white placeholder-slate-500 text-center outline-none ltr"
                  dir="ltr"
                />
              </div>

              {promoFeedback && (
                <div
                  className={`p-2.5 rounded-xl text-xs font-bold ${
                    promoFeedback.isSuccess
                      ? 'bg-emerald-950/50 text-emerald-300 border border-emerald-500/35'
                      : 'bg-rose-950/50 text-rose-300 border border-rose-500/35'
                  }`}
                >
                  {promoFeedback.text}
                </div>
              )}

              <button
                type="button"
                onClick={handleApplyPromo}
                className="w-full btn-accent py-3 rounded-2xl text-xs sm:text-sm font-black flex items-center justify-center gap-2 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>تفعيل الرمز والدخول للتطبيق</span>
              </button>
            </div>
          ) : (
            /* 2-STEP DIRECT REGISTRATION: 1. Contact & App Password -> 2. Bank Card */
            <div className="space-y-4">
              {/* 2-Step Visual Stepper */}
              <div className="flex items-center justify-between gap-1.5 text-[10px] font-bold">
                {[
                  { id: 'contact', label: '1. الجوال والبريد وكلمة المرور' },
                  { id: 'card', label: '2. البطاقة البنكية' },
                ].map((s, idx) => {
                  const isActive = step === s.id;
                  const isDone = step === 'card' && idx === 0;
                  return (
                    <div
                      key={s.id}
                      className={`flex-1 py-1.5 px-2 rounded-xl border text-center truncate ${
                        isActive
                          ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                          : isDone
                          ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                          : 'bg-[#040712] border-white/10 text-slate-500'
                      }`}
                    >
                      {isDone ? '✓ ' : ''}
                      {s.label}
                    </div>
                  );
                })}
              </div>

              {step === 'contact' && (
                /* STEP 1: NAME + PHONE + EMAIL + APP ACCOUNT PASSWORD (NO OTP, NO CARD YET) */
                <form noValidate onSubmit={handleStep1ContactSubmit} className="space-y-3 animate-fadeIn">
                  {errorMessage && (
                    <div className="flex items-center gap-2 p-2.5 rounded-xl bg-rose-950/50 border border-rose-500/40 text-rose-300 text-xs">
                      <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                      <span>{errorMessage}</span>
                    </div>
                  )}

                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                      الاسم أو اللقب <span className="text-sky-400">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        required
                        placeholder="مثال: م. فهد"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full rounded-xl bg-[#040712] border border-white/15 focus:border-sky-400 pr-3 pl-9 py-2.5 text-xs text-white placeholder-slate-500 outline-none"
                      />
                      <User className="w-4 h-4 text-slate-500 absolute left-3 top-2.5 pointer-events-none" />
                    </div>
                  </div>

                  {/* Mobile Phone Number */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                      رقم الجوال للتواصل <span className="text-emerald-400">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type="tel"
                        inputMode="tel"
                        placeholder="05XXXXXXXX أو +9665XXXXXXXX"
                        value={phone}
                        onChange={(e) => setPhone(normalizeDigits(e.target.value))}
                        className="w-full rounded-xl bg-[#040712] border border-emerald-400/35 focus:border-emerald-400 pr-3 pl-9 py-2.5 text-xs text-white placeholder-slate-500 text-left ltr outline-none"
                        dir="ltr"
                      />
                      <Phone className="w-4 h-4 text-emerald-400 absolute left-3 top-2.5 pointer-events-none" />
                    </div>
                  </div>

                  {/* Email Address */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                      البريد الإلكتروني للتواصل <span className="text-sky-400">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type="email"
                        inputMode="email"
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                        placeholder="name@gmail.com"
                        value={email}
                        onChange={(e) => setEmail(normalizeEmailInput(e.target.value))}
                        className="w-full rounded-xl bg-[#040712] border border-sky-400/35 focus:border-sky-400 pr-3 pl-9 py-2.5 text-xs text-white placeholder-slate-500 text-left ltr outline-none"
                        dir="ltr"
                      />
                      <Mail className="w-4 h-4 text-sky-400 absolute left-3 top-2.5 pointer-events-none" />
                    </div>
                  </div>

                  {/* Dedicated App Account Password (Hashed — NOT personal email password) */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                      كلمة مرور حسابك في التطبيق <span className="text-indigo-400">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type={showAppPassword ? 'text' : 'password'}
                        placeholder="أنشئ كلمة مرور جديدة للتطبيق (6 أحرف أو أكثر)"
                        value={appPassword}
                        onChange={(e) => setAppPassword(e.target.value)}
                        className="w-full rounded-xl bg-[#040712] border border-indigo-400/35 focus:border-indigo-400 pr-3 pl-10 py-2.5 text-xs text-white placeholder-slate-500 outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowAppPassword((prev) => !prev)}
                        className="absolute left-3 top-2.5 text-slate-400 hover:text-indigo-300 cursor-pointer"
                        title={showAppPassword ? 'إخفاء' : 'إظهار'}
                      >
                        {showAppPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1">
                      🔒 أنشئ كلمة سر خاصة بتطبيق قياديكس فقط (لحمايتك لا تدخل كلمة سر بريدك الشخصي).
                    </p>
                  </div>

                  {/* Alert Channel Subscriptions */}
                  <div className="p-3 rounded-2xl bg-[#040712] border border-white/10 space-y-2">
                    <span className="block text-[10px] font-bold text-slate-400">
                      خيارات استلام تنبيهات ورسائل التطبيق مستقبلاً:
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          playClickSound();
                          setEmailAlerts(!emailAlerts);
                        }}
                        className={`py-1.5 px-2.5 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                          emailAlerts
                            ? 'bg-sky-500/15 border-sky-400/50 text-sky-200'
                            : 'bg-slate-950 border-white/10 text-slate-500'
                        }`}
                      >
                        <Mail className="w-3.5 h-3.5" />
                        <span>رسائل على البريد</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          playClickSound();
                          setPhoneAlerts(!phoneAlerts);
                        }}
                        className={`py-1.5 px-2.5 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                          phoneAlerts
                            ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-200'
                            : 'bg-slate-950 border-white/10 text-slate-500'
                        }`}
                      >
                        <Phone className="w-3.5 h-3.5" />
                        <span>رسائل على الرقم</span>
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full btn-accent py-3 rounded-2xl text-xs sm:text-sm font-black active:scale-98 transition-all cursor-pointer flex items-center justify-center gap-2"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>حفظ البيانات والانتقال إلى البطاقة</span>
                  </button>
                </form>
              )}

              {step === 'card' && (
                /* STEP 2 (FINAL STEP): PLAN + BANK CARD VERIFICATION */
                <form onSubmit={handleStep3CardSubmit} className="space-y-3.5 animate-fadeIn">
                  <div className="p-3 rounded-2xl bg-emerald-500/12 border border-emerald-400/35 flex items-center gap-2 text-xs font-bold text-emerald-200">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>تم تسجيل بيانات التواصل بنجاح! الخطوة الأخيرة: البطاقة البنكية لبدء التجربة (0.00$ اليوم)</span>
                  </div>

                  {errorMessage && (
                    <div className="flex items-center gap-2 p-2.5 rounded-xl bg-rose-950/50 border border-rose-500/40 text-rose-300 text-xs">
                      <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                      <span>{errorMessage}</span>
                    </div>
                  )}

                  {/* Plan Selector */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setSelectedPlan('vip')}
                      className={`p-3 rounded-2xl border text-start cursor-pointer transition-all ${
                        selectedPlan === 'vip'
                          ? 'border-sky-400 bg-sky-500/12 ring-1 ring-sky-400/35'
                          : 'bg-[#040712]/70 border-white/10 hover:border-white/25'
                      }`}
                    >
                      <span className="text-xs font-black text-sky-300 flex items-center gap-1 mb-1">
                        <Crown className="w-3.5 h-3.5 text-sky-400" />
                        باقة VIP
                      </span>
                      <div className="text-lg font-black text-accent-gradient">
                        ${currentVipPrice}{' '}
                        <span className="text-[11px] text-slate-400 font-normal">/شهر</span>
                      </div>
                      <p className="text-[10px] text-slate-400 mt-0.5">7 أيام مجانية</p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelectedPlan('standard')}
                      className={`p-3 rounded-2xl border text-start cursor-pointer transition-all ${
                        selectedPlan === 'standard'
                          ? 'border-sky-400 bg-sky-500/12 ring-1 ring-sky-400/35'
                          : 'bg-[#040712]/70 border-white/10 hover:border-white/25'
                      }`}
                    >
                      <span className="text-xs font-black text-slate-200 block mb-1">الباقة القياسية</span>
                      <div className="text-lg font-black text-white">
                        ${currentProPrice}{' '}
                        <span className="text-[11px] text-slate-400 font-normal">/شهر</span>
                      </div>
                      <p className="text-[10px] text-slate-400 mt-0.5">7 أيام مجانية</p>
                    </button>
                  </div>

                  {/* Card Details */}
                  <div className="p-3.5 rounded-2xl bg-[#040712] border border-white/12 space-y-2.5">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-300">
                      <span className="flex items-center gap-1.5">
                        <CreditCard className="w-4 h-4 text-sky-400" />
                        بيانات البطاقة البنكية
                      </span>
                      <div className="flex items-center gap-2">
                        {cardNumber.replace(/\D/g, '').length >= 4 && (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-900 border border-sky-400/35 text-sky-300">
                            {detectCardBrand(cardNumber)}
                          </span>
                        )}
                        <span className="flex items-center gap-1 text-[10px] text-emerald-400 font-semibold">
                          <Lock className="w-3 h-3" />
                          فحص آمن
                        </span>
                      </div>
                    </div>

                    <input
                      type="text"
                      required
                      maxLength={19}
                      placeholder="0000 0000 0000 0000"
                      value={cardNumber}
                      onChange={handleCardNumberChange}
                      className="w-full rounded-xl bg-slate-950 border border-white/15 focus:border-sky-400 px-3 py-2 text-xs font-mono text-white placeholder-slate-600 text-left ltr tracking-widest outline-none"
                      dir="ltr"
                    />

                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        required
                        maxLength={5}
                        placeholder="MM/YY"
                        value={expiry}
                        onChange={handleExpiryChange}
                        className="w-full rounded-xl bg-slate-950 border border-white/15 focus:border-sky-400 px-3 py-2 text-xs font-mono text-white placeholder-slate-600 text-center ltr outline-none"
                        dir="ltr"
                      />
                      <input
                        type="password"
                        required
                        maxLength={4}
                        placeholder="CVC"
                        value={cvv}
                        onChange={handleCvvChange}
                        className="w-full rounded-xl bg-slate-950 border border-white/15 focus:border-sky-400 px-3 py-2 text-xs font-mono text-white placeholder-slate-600 text-center ltr outline-none"
                        dir="ltr"
                      />
                    </div>

                    <div className="flex items-center justify-between pt-0.5 text-[10px] text-slate-400">
                      <span className="flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                        مدى • فيزا • ماستركارد
                      </span>
                      <span className="font-bold text-sky-300">المستقطع اليوم: 0.00$</span>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full btn-accent py-3 rounded-2xl text-xs sm:text-sm font-black active:scale-98 transition-all cursor-pointer flex items-center justify-center gap-2"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>تفعيل الحساب والدخول للتطبيق</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      playClickSound();
                      setErrorMessage('');
                      setStep('contact');
                    }}
                    className="w-full py-1.5 text-[11px] text-slate-400 hover:text-sky-300 cursor-pointer flex items-center justify-center gap-1"
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                    <span>تعديل البيانات والرجوع للخطوة الأولى</span>
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
