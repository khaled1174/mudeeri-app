import React, { useState } from 'react';
import { UserSubscription, SubscriptionTier } from '../types';
import { X, Check, Crown, ShieldCheck, Zap, Star, Landmark, Mail, ExternalLink } from 'lucide-react';
import { playStreakSound, playClickSound } from '../utils/soundEffects';
import { hashStringSHA256, isFounderCodeMatch } from '../utils/security';
import { getPaymentLinksConfig, savePaymentLinksConfig, isValidCheckoutUrl } from '../utils/paymentConfig';
import {
  getEmailJsConfig,
  saveEmailJsConfig,
  sendEmailOtpCode,
  getSmsGatewayConfig,
  saveSmsGatewayConfig,
  getRegisteredContacts,
} from '../utils/emailOtp';
import confetti from 'canvas-confetti';

interface SubscriptionModalProps {
  isOpen: boolean;
  onClose: () => void;
  subscription: UserSubscription;
  onUpdateSubscription: (sub: UserSubscription) => void;
  onOpenOnboardingTest?: () => void;
  onOpenFounderPanel?: () => void;
}

export const SubscriptionModal: React.FC<SubscriptionModalProps> = ({
  isOpen,
  onClose,
  subscription,
  onUpdateSubscription,
  onOpenOnboardingTest,
  onOpenFounderPanel,
}) => {
  const [ownerCode, setOwnerCode] = useState('');
  const [codeFeedback, setCodeFeedback] = useState<{ text: string; isSuccess: boolean } | null>(null);

  // Founder Merchant Payout, EmailJS & SMS Gateway Configuration States
  const existingPay = getPaymentLinksConfig();
  const existingEmail = getEmailJsConfig();
  const existingSms = getSmsGatewayConfig();
  const [providerName, setProviderName] = useState(existingPay.providerName || 'Moyasar / Tap');
  const [proUrl, setProUrl] = useState(existingPay.proCheckoutUrl);
  const [vipUrl, setVipUrl] = useState(existingPay.vipCheckoutUrl);
  const [emailServiceId, setEmailServiceId] = useState(existingEmail?.serviceId || '');
  const [emailTemplateId, setEmailTemplateId] = useState(existingEmail?.templateId || '');
  const [emailPublicKey, setEmailPublicKey] = useState(existingEmail?.publicKey || '');
  const [ownerVerifyEmail, setOwnerVerifyEmail] = useState(existingEmail?.ownerVerifyEmail || '');
  const [smsWebhookUrl, setSmsWebhookUrl] = useState(existingSms?.webhookUrl || '');
  const [smsAuthToken, setSmsAuthToken] = useState(existingSms?.authToken || '');
  const [testEmailTarget, setTestEmailTarget] = useState('');
  const [merchantFeedback, setMerchantFeedback] = useState<string | null>(null);

  if (!isOpen) return null;

  const getDaysRemaining = () => {
    if (!subscription.trialEndsAt) return 7;
    const diff = new Date(subscription.trialEndsAt).getTime() - Date.now();
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
    return Math.max(0, days);
  };

  const handleApplyCode = async () => {
    const code = ownerCode.trim();
    if (!code) {
      setCodeFeedback({ text: '⚠️ اكتب الكود أولاً', isSuccess: false });
      return;
    }

    // Cryptographically verified founder & lifetime friends-pass hashes
    const LIFETIME_VIP_PROMO_HASH = '6849dc5c4fc43e9e30850703d5ba015d1fff86b547f8ca11e7a8e9a10e2a2c4d';

    if (await isFounderCodeMatch(code)) {
      handleActivateOwner();
      setCodeFeedback({
        text: '👑 مرحباً بعودتك يا عزوز! تم تفعيل وضع المالك بنجاح مدى الحياة!',
        isSuccess: true,
      });
      return;
    }

    const hashed = await hashStringSHA256(code.toLowerCase());

    if (hashed === LIFETIME_VIP_PROMO_HASH) {
      playStreakSound();
      confetti({
        particleCount: 85,
        spread: 80,
        origin: { y: 0.55 },
        colors: ['#38BDF8', '#6366F1', '#22D3EE'],
      });
      onUpdateSubscription({
        ...subscription,
        tier: 'vip',
        planName: 'اشتراك كبار الشخصيات VIP — مجاني للأبد',
        price: 0,
        isOwner: false,
        founderVerified: false,
        promoVerified: true,
        badge: '♾️ VIP مجاني للأبد (دعوة خاصة)',
        isTrialActive: false,
        hasCompletedOnboarding: true,
      });
      setCodeFeedback({
        text: '♾️ تم تفعيل العضوية الكاملة مجاناً للأبد بنجاح! أهلاً بك في مدير أعمالي الذكي.',
        isSuccess: true,
      });
      return;
    }

    if (['LAUNCH', 'LAUNCH2026', 'MUDEERI', 'MUDEERI50', 'افتتاح', 'خصم'].includes(code.toUpperCase()) || code === 'افتتاح') {
      const alreadyUsed = localStorage.getItem('mudeeri_launch_code_used');
      if (alreadyUsed) {
        setCodeFeedback({
          text: '⚠️ كود خصم الافتتاح صالح للاستخدام لمرة واحدة فقط وقد تم استخدامه مسبقاً!',
          isSuccess: false,
        });
        return;
      }
      playStreakSound();
      confetti({ particleCount: 60, spread: 70, colors: ['#38BDF8', '#E0F2FE', '#0284C7'] });
      localStorage.setItem('mudeeri_launch_code_used', 'true');
      setCodeFeedback({
        text: '🎉 تم تفعيل خصم 50% لمرة واحدة على اشتراكك!',
        isSuccess: true,
      });
      onUpdateSubscription({
        ...subscription,
        price: subscription.tier === 'vip' ? 7.5 : 5,
        planName: `${subscription.planName} (خصم 50%)`,
      });
      return;
    }

    setCodeFeedback({
      text: '❌ الكود المدخل غير صالح. تأكد من صحة الرمز.',
      isSuccess: false,
    });
  };

  const handleActivateOwner = () => {
    playStreakSound();
    confetti({
      particleCount: 100,
      spread: 90,
      origin: { y: 0.5 },
      colors: ['#38BDF8', '#E0F2FE', '#0284C7'],
    });

    onUpdateSubscription({
      tier: 'owner',
      planName: 'عضوية المؤسس الذهبية',
      price: 0,
      isOwner: true,
      founderVerified: true,
      badge: '👑 المؤسس (VIP مجاني مدى الحياة)',
      hasCompletedOnboarding: true,
      isTrialActive: false,
    });
  };

  const handleSelectPlan = (tier: SubscriptionTier) => {
    const payCfg = getPaymentLinksConfig();
    const targetUrl = tier === 'vip' ? payCfg.vipCheckoutUrl : payCfg.proCheckoutUrl;

    if (!subscription.isOwner && isValidCheckoutUrl(targetUrl)) {
      playClickSound();
      window.open(targetUrl, '_blank', 'noopener,noreferrer');
      return;
    }

    playStreakSound();
    confetti({
      particleCount: 45,
      spread: 60,
      colors: ['#38BDF8', '#E0F2FE', '#0284C7'],
    });

    if (tier === 'standard') {
      onUpdateSubscription({
        ...subscription,
        tier: 'standard',
        planName: 'الباقة القياسية',
        price: 10,
        isOwner: false,
        badge: subscription.isTrialActive ? '⚡ باقة Standard (تجربة 7 أيام)' : '⚡ باقة Standard ($10)',
      });
    } else if (tier === 'vip') {
      onUpdateSubscription({
        ...subscription,
        tier: 'vip',
        planName: 'الباقة التنفيذية VIP',
        price: 15,
        isOwner: false,
        badge: subscription.isTrialActive ? '👑 باقة VIP (تجربة 7 أيام)' : '👑 باقة VIP ($15)',
      });
    }
  };

  const handleSaveMerchantAndEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    playClickSound();
    savePaymentLinksConfig({
      providerName: providerName.trim(),
      proCheckoutUrl: proUrl.trim(),
      vipCheckoutUrl: vipUrl.trim(),
    });
    if (smsWebhookUrl.trim()) {
      saveSmsGatewayConfig({
        webhookUrl: smsWebhookUrl.trim(),
        authToken: smsAuthToken.trim() || undefined,
      });
    }
    if (
      (emailServiceId.trim() && emailTemplateId.trim() && emailPublicKey.trim()) ||
      ownerVerifyEmail.trim()
    ) {
      saveEmailJsConfig({
        serviceId: emailServiceId.trim(),
        templateId: emailTemplateId.trim(),
        publicKey: emailPublicKey.trim(),
        ownerVerifyEmail: ownerVerifyEmail.trim() || undefined,
      });
      if (testEmailTarget.trim() && emailServiceId.trim()) {
        const res = await sendEmailOtpCode(testEmailTarget.trim(), 'المؤسس', '884210');
        setMerchantFeedback(
          res.sentViaEmail
            ? '✅ تم الحفظ بنجاح وإرسال بريد اختباري فعلي إلى بريدك!'
            : `⚠️ تم الحفظ، لكن تعذر الإرسال الاختباري: ${res.error || 'تأكد من القيم'}`
        );
        return;
      }
    }
    setMerchantFeedback('✅ تم حفظ إعدادات الدفع وبوابة الرسائل بنجاح!');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4">
      <div className="marble-card border border-[#38BDF8]/35 rounded-3xl p-5 sm:p-6 w-full max-w-lg text-start relative shadow-2xl max-h-[92vh] overflow-y-auto">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 left-4 text-slate-400 hover:text-[#7DD3FC] p-1.5 rounded-xl hover:bg-[#1E293B] cursor-pointer transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="text-center mb-5 pt-1">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-[#0284C7] via-[#38BDF8] to-[#E0F2FE] text-[#050814] flex items-center justify-center mx-auto mb-2.5 shadow-md">
            <Crown className="w-6 h-6 stroke-[2.2]" />
          </div>
          <h2 className="text-xl font-bold text-[#F8FAFC]">
            العضويات والخطط التنفيذية
          </h2>
          <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
            اختر الباقة المناسبة لإدارة أعمالك بأعلى كفاءة قيادية
          </p>
        </div>

        {/* Trial Status Card if Active */}
        {subscription.isTrialActive && (
          <div className="mb-4 bg-[#0F172A] border border-[#38BDF8]/30 rounded-2xl p-4 text-right shadow-md">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs font-bold text-[#7DD3FC] flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#38BDF8]" />
                فترة التجربة المجانية نشطة حالياً!
              </span>
              <span className="btn-gold text-[10px] px-2.5 py-0.5 rounded-full font-bold">
                متبقي {getDaysRemaining()} أيام
              </span>
            </div>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              تتمتع حالياً بكافة مزايا باقة <span className="text-[#7DD3FC] font-bold">{subscription.planName}</span> بدون أي رسوم حتى انتهاء فترة الـ 7 أيام.
            </p>
          </div>
        )}

        {/* Owner Special Bypass Card */}
        <div className="mb-5 marble-card-gold rounded-2xl p-4 text-right shadow-md border border-[#38BDF8]/40">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="text-xl">👑</span>
              <div>
                <h4 className="text-xs sm:text-sm font-bold text-[#7DD3FC]">
                  حساب مالك ومؤسس التطبيق
                </h4>
                <p className="text-[11px] text-slate-300 mt-0.5">
                  وصول VIP شامل ومجاني مدى الحياة (0$)
                </p>
              </div>
            </div>

            {subscription.tier === 'owner' ? (
              <span className="btn-gold text-[11px] font-bold px-3 py-1 rounded-full shadow-sm">
                مفعّل لديك حالياً ✓
              </span>
            ) : (
              <button
                onClick={handleActivateOwner}
                className="btn-gold text-xs font-bold px-3 py-1.5 rounded-xl cursor-pointer whitespace-nowrap active:scale-95"
              >
                تفعيل حسابي كمؤسس
              </button>
            )}
          </div>
        </div>

        {/* Promo Code & Invite Code Input Field */}
        <div className="mb-4 p-3 rounded-2xl bg-[#050814] border border-[#38BDF8]/25">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="text-[11px] font-semibold text-slate-300 flex items-center gap-1.5">
              <span>رمز الخصم أو الدعوة المجانية:</span>
            </span>
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              placeholder="أدخل رمز الخصم أو رمز الدعوة"
              value={ownerCode}
              onChange={(e) => setOwnerCode(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleApplyCode();
                }
              }}
              className="flex-1 marble-card border-[#38BDF8]/25 focus:border-[#38BDF8] rounded-xl px-3 py-2 text-xs font-mono text-[#F8FAFC] placeholder-slate-500 text-left ltr"
              dir="ltr"
            />
            <button
              type="button"
              onClick={handleApplyCode}
              className="btn-gold text-xs px-3.5 py-2 rounded-xl cursor-pointer whitespace-nowrap active:scale-95"
            >
              تفعيل
            </button>
          </div>

          {codeFeedback && (
            <div className={`mt-2 p-2 rounded-xl text-xs font-bold ${
              codeFeedback.isSuccess ? 'bg-emerald-950/40 text-emerald-300 border border-emerald-500/30' : 'bg-rose-950/40 text-rose-300 border border-rose-500/30'
            }`}>
              {codeFeedback.text}
            </div>
          )}
        </div>

        {/* Pricing Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mb-5">
          {/* Plan 1: Standard ($10) */}
          <div
            onClick={() => handleSelectPlan('standard')}
            className={`p-4 rounded-2xl border text-right transition-all cursor-pointer relative flex flex-col justify-between ${
              subscription.tier === 'standard'
                ? 'border-[#38BDF8] bg-[#0F172A] ring-1 ring-[#38BDF8]/40 shadow-lg'
                : 'marble-card hover:border-[#38BDF8]/40'
            }`}
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-300 bg-[#0B1120] px-2 py-0.5 rounded-lg border border-slate-800">
                  الاشتراك القياسي
                </span>
                <Zap className="w-4 h-4 text-slate-400" />
              </div>

              <div className="my-2">
                <div className="flex items-baseline gap-1">
                  <span className="text-2xl font-bold text-[#F8FAFC]">$10</span>
                  <span className="text-xs text-slate-400">/ شهرياً</span>
                </div>
                <span className="text-[10px] text-slate-500 block">لرواد الأعمال والمستقلين</span>
              </div>

              <ul className="space-y-1.5 text-[11px] text-slate-300 mt-3 pt-3 border-t border-slate-800/80">
                <li className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
                  <span>جدول وأجندة مهام غير محدودة</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
                  <span>محادثة المدير التنفيذي</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
                  <span>مؤقت جلسات التركيز</span>
                </li>
              </ul>
            </div>

            <button
              onClick={(e) => {
                e.stopPropagation();
                handleSelectPlan('standard');
              }}
              className={`w-full mt-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                subscription.tier === 'standard'
                  ? 'btn-gold'
                  : 'marble-card text-slate-200 hover:text-[#7DD3FC]'
              }`}
            >
              {subscription.tier === 'standard' ? 'الباقة الحالية' : 'اختيار باقة $10'}
            </button>
          </div>

          {/* Plan 2: VIP ($15) */}
          <div
            onClick={() => handleSelectPlan('vip')}
            className={`p-4 rounded-2xl border text-right transition-all cursor-pointer relative flex flex-col justify-between ${
              subscription.tier === 'vip' || subscription.tier === 'owner'
                ? 'marble-card-gold border-[#38BDF8]/70 ring-1 ring-[#38BDF8]/50 shadow-xl'
                : 'marble-card hover:border-[#38BDF8]/40'
            }`}
          >
            {/* VIP Ribbon */}
            <div className="absolute -top-2.5 right-3 btn-gold text-[10px] px-2 py-0.5 rounded-full shadow-sm flex items-center gap-1">
              <Star className="w-2.5 h-2.5 fill-current" />
              <span>{subscription.promoVerified ? 'VIP مجاني للأبد ♾️' : 'VIP التنفيذي'}</span>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2 mt-1">
                <span className="text-xs font-bold text-[#7DD3FC] bg-[#38BDF8]/15 px-2 py-0.5 rounded-lg border border-[#38BDF8]/30">
                  {subscription.promoVerified ? '♾️ VIP مجاني للأبد (دعوة خاصة)' : 'باقة VIP الفاخرة 👑'}
                </span>
                <Crown className="w-4 h-4 text-[#38BDF8]" />
              </div>

              <div className="my-2">
                <div className="flex items-baseline gap-1">
                  <span className="text-2xl font-bold text-gold-gradient">
                    {subscription.promoVerified ? '$0' : '$15'}
                  </span>
                  <span className="text-xs text-slate-400">
                    {subscription.promoVerified ? '/ مجاناً للأبد' : '/ شهرياً'}
                  </span>
                </div>
                <span className="text-[10px] text-[#7DD3FC]/80 block">للقياديين ورجال الأعمال</span>
              </div>

              <ul className="space-y-1.5 text-[11px] text-slate-200 mt-3 pt-3 border-t border-slate-800/80">
                <li className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
                  <span><strong>كل مميزات باقة 10$</strong></span>
                </li>
                <li className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
                  <span><strong>إملاء ومحادثات صوتية غير محدودة</strong></span>
                </li>
                <li className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
                  <span><strong>محوّل الاجتماعات الذكي التلقائي</strong></span>
                </li>
                <li className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
                  <span>فتح كافة شخصيات المدراء</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
                  <span>شارة VIP الياقوتية</span>
                </li>
              </ul>
            </div>

            <button
              onClick={(e) => {
                e.stopPropagation();
                handleSelectPlan('vip');
              }}
              className={`w-full mt-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                subscription.tier === 'vip' || subscription.tier === 'owner'
                  ? 'btn-gold shadow-md'
                  : 'marble-card text-slate-200 hover:text-[#7DD3FC]'
              }`}
            >
              {subscription.tier === 'owner'
                ? 'مفعّل مجاناً للمؤسس ✓'
                : subscription.tier === 'vip'
                ? 'الباقة الحالية ✓'
                : 'الترقية إلى VIP ($15)'}
            </button>
          </div>
        </div>

        {/* Payment Transparency Note */}
        <div className="p-3 rounded-2xl bg-[#0F172A] border border-[#38BDF8]/25 text-[11px] text-slate-300 leading-relaxed space-y-1">
          <div className="flex items-center gap-1.5 font-bold text-[#7DD3FC]">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>حالة الدفع الإلكتروني والحساب البنكي:</span>
          </div>
          {isValidCheckoutUrl(vipUrl) || isValidCheckoutUrl(proUrl) ? (
            <p className="text-emerald-300">
              بوابة الدفع الرسمية مفعّلة ({providerName || 'Checkout'}). عند الترقية، يتم توجيهك لصفحة الدفع الآمنة وتحويل المبالغ مباشرة لحساب التاجر البنكي.
            </p>
          ) : (
            <p className="text-slate-400">
              الوضع الحالي تجريبي مجاني (0.00$) — لا يتم خصم أي مبالغ حقيقية الآن. لاستلام الأرباح على حسابك البنكي (IBAN)، اربط روابط الدفع من بوابة دفع مرخصة (مثل ميسّر Moyasar أو تاب Tap أو Lemon Squeezy).
            </p>
          )}
        </div>

        {/* Founder-Only Merchant Payout, EmailJS & SMS Gateway Setup */}
        {(subscription.isOwner || subscription.founderVerified) && onOpenFounderPanel && (
          <div className="mt-4">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenFounderPanel();
              }}
              className="w-full py-2.5 px-4 rounded-2xl bg-gradient-to-r from-amber-500/25 to-sky-500/20 border border-amber-400/45 text-amber-200 text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer hover:border-amber-300"
            >
              <Crown className="w-4 h-4 text-amber-300" />
              <span>👑 فتح لوحة تحكم المؤسس وإدارة الـ API Key</span>
            </button>
          </div>
        )}
        {subscription.isOwner && (
          <form
            onSubmit={handleSaveMerchantAndEmail}
            className="mt-4 p-4 rounded-2xl bg-[#050814] border border-[#38BDF8]/40 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-[#7DD3FC] flex items-center gap-1.5">
                <Landmark className="w-4 h-4 text-[#38BDF8]" />
                <span>إعدادات المالك: استلام الأموال (IBAN) + البريد الحقيقي</span>
              </h4>
              <ExternalLink className="w-3.5 h-3.5 text-[#38BDF8]" />
            </div>

            <div className="space-y-2 text-[11px]">
              <input
                type="text"
                placeholder="اسم بوابة الدفع (مثال: Moyasar أو Tap أو Lemon Squeezy)"
                value={providerName}
                onChange={(e) => setProviderName(e.target.value)}
                className="w-full marble-card border border-[#38BDF8]/25 rounded-xl px-3 py-2 text-xs text-[#F8FAFC]"
              />
              <input
                type="url"
                placeholder="رابط دفع باقة Pro ($10): https://..."
                value={proUrl}
                onChange={(e) => setProUrl(e.target.value)}
                className="w-full marble-card border border-[#38BDF8]/25 rounded-xl px-3 py-2 text-xs text-[#F8FAFC] text-left ltr"
                dir="ltr"
              />
              <input
                type="url"
                placeholder="رابط دفع باقة VIP ($15): https://..."
                value={vipUrl}
                onChange={(e) => setVipUrl(e.target.value)}
                className="w-full marble-card border border-[#38BDF8]/25 rounded-xl px-3 py-2 text-xs text-[#F8FAFC] text-left ltr"
                dir="ltr"
              />
            </div>

            <div className="pt-2 border-t border-slate-800 space-y-2">
              <div className="text-[11px] font-bold text-[#7DD3FC] flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-[#38BDF8]" />
                <span>ربط إرسال رمز التحقق الفعلي (EmailJS)</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                <input
                  type="text"
                  placeholder="Service ID"
                  value={emailServiceId}
                  onChange={(e) => setEmailServiceId(e.target.value)}
                  className="marble-card border border-[#38BDF8]/25 rounded-xl px-2.5 py-1.5 text-[11px] text-[#F8FAFC] ltr"
                  dir="ltr"
                />
                <input
                  type="text"
                  placeholder="Template ID"
                  value={emailTemplateId}
                  onChange={(e) => setEmailTemplateId(e.target.value)}
                  className="marble-card border border-[#38BDF8]/25 rounded-xl px-2.5 py-1.5 text-[11px] text-[#F8FAFC] ltr"
                  dir="ltr"
                />
                <input
                  type="text"
                  placeholder="Public Key"
                  value={emailPublicKey}
                  onChange={(e) => setEmailPublicKey(e.target.value)}
                  className="marble-card border border-[#38BDF8]/25 rounded-xl px-2.5 py-1.5 text-[11px] text-[#F8FAFC] ltr"
                  dir="ltr"
                />
              </div>
              <input
                type="email"
                placeholder="بريد الإدارة لاستقبال ردود تأكيد الرمز من المستخدمين"
                value={ownerVerifyEmail}
                onChange={(e) => setOwnerVerifyEmail(e.target.value)}
                className="w-full marble-card border border-[#38BDF8]/25 rounded-xl px-3 py-1.5 text-[11px] text-[#F8FAFC] ltr"
                dir="ltr"
              />
              <input
                type="email"
                placeholder="بريدك لاختبار إرسال رمز تجريبي (اختياري)"
                value={testEmailTarget}
                onChange={(e) => setTestEmailTarget(e.target.value)}
                className="w-full marble-card border border-[#38BDF8]/25 rounded-xl px-3 py-1.5 text-[11px] text-[#F8FAFC] ltr"
                dir="ltr"
              />
            </div>

            <div className="pt-2 border-t border-slate-800 space-y-2">
              <div className="text-[11px] font-bold text-emerald-300">
                📱 بوابة رسائل الجوال (SMS Webhook URL — اختياري)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                <input
                  type="url"
                  placeholder="SMS Webhook URL (https://...)"
                  value={smsWebhookUrl}
                  onChange={(e) => setSmsWebhookUrl(e.target.value)}
                  className="marble-card border border-emerald-400/25 rounded-xl px-2.5 py-1.5 text-[11px] text-[#F8FAFC] ltr"
                  dir="ltr"
                />
                <input
                  type="password"
                  placeholder="Bearer Token (اختياري)"
                  value={smsAuthToken}
                  onChange={(e) => setSmsAuthToken(e.target.value)}
                  className="marble-card border border-emerald-400/25 rounded-xl px-2.5 py-1.5 text-[11px] text-[#F8FAFC] ltr"
                  dir="ltr"
                />
              </div>
            </div>

            {merchantFeedback && (
              <div className="text-[11px] font-bold text-[#7DD3FC] bg-[#1E293B] border border-[#38BDF8]/30 rounded-xl p-2">
                {merchantFeedback}
              </div>
            )}

            <button type="submit" className="w-full btn-gold py-2 rounded-xl text-xs font-bold cursor-pointer">
              حفظ إعدادات الدفع والبريد
            </button>

            {/* Saved User Contact Records on This Device */}
            <div className="pt-2 border-t border-slate-800 space-y-1.5">
              <div className="text-[11px] font-bold text-[#7DD3FC]">
                📇 سجل جهات التواصل المسجلة على هذا المتصفح ({getRegisteredContacts().length})
              </div>
              {getRegisteredContacts().length === 0 ? (
                <p className="text-[10px] text-slate-400">
                  لا توجد بيانات مسجلة محلياً بعد. عند تسجيل مستخدم على هذا الجهاز يتم حفظ اسمه وبريده ورقم جواله للتواصل.
                </p>
              ) : (
                <div className="space-y-1 max-h-28 overflow-y-auto">
                  {getRegisteredContacts().map((c) => (
                    <div
                      key={`${c.email}-${c.registeredAt}`}
                      className="p-2 rounded-xl bg-slate-950/70 border border-white/10 text-[10px] flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0 truncate">
                        <span className="font-bold text-white">{c.name}</span>
                        <span className="text-slate-400 mx-1">•</span>
                        <span className="text-sky-300 font-mono" dir="ltr">{c.email}</span>
                      </div>
                      <span className="text-emerald-300 font-mono shrink-0" dir="ltr">
                        {c.phone}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </form>
        )}

        {/* Test Onboarding Gate Button */}
        {onOpenOnboardingTest && (
          <button
            onClick={onOpenOnboardingTest}
            className="w-full mt-3 marble-card hover:border-[#38BDF8]/50 text-slate-300 text-[11px] font-semibold py-2 px-3 rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <span>معاينة شاشة تسجيل البطاقة والتجربة المجانية</span>
          </button>
        )}
      </div>
    </div>
  );
};
