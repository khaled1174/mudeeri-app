/**
 * Email & Phone/SMS OTP generation, strict anti-fake verification, and messaging preferences.
 */

export function normalizeDigits(input: string): string {
  return input
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
}

export function normalizeEmailInput(input: string): string {
  return normalizeDigits(input)
    .replace(/[\u200B-\u200F\u202A-\u202E\uFEFF\s]/g, '')
    .replace(/＠/g, '@')
    .replace(/[。،]/g, '.')
    .toLowerCase();
}

export function normalizePhoneInput(input: string): string {
  const ascii = normalizeDigits(input).replace(/[\s\-().\u200B-\u200F\u202A-\u202E]/g, '');
  const hasPlus = ascii.startsWith('+');
  const digits = ascii.replace(/\D/g, '');
  if (!digits) return '';
  return hasPlus ? `+${digits}` : digits;
}

export interface EmailJsConfig {
  serviceId: string;
  templateId: string;
  publicKey: string;
  ownerVerifyEmail?: string;
}

export interface SmsGatewayConfig {
  webhookUrl: string;
  authToken?: string;
}

export interface UserMessagingPrefs {
  emailAlerts: boolean;
  phoneAlerts: boolean;
  email: string;
  phone: string;
  preferredChannel: 'email' | 'sms' | 'both';
}

const STORAGE_KEY = 'mudeeri_emailjs_config';
const SMS_STORAGE_KEY = 'mudeeri_sms_gateway_config';
const PREFS_STORAGE_KEY = 'mudeeri_messaging_prefs_v1';
const REGISTERED_CONTACTS_KEY = 'mudeeri_registered_contacts_v1';

export interface RegisteredContact {
  name: string;
  email: string;
  phone: string;
  registeredAt: string;
}

export function getRegisteredContacts(): RegisteredContact[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(REGISTERED_CONTACTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as RegisteredContact[]) : [];
  } catch {
    return [];
  }
}

export function saveRegisteredContact(contact: Omit<RegisteredContact, 'registeredAt'>): void {
  if (typeof window === 'undefined') return;
  try {
    const existing = getRegisteredContacts().filter(
      (c) => c.email.toLowerCase() !== contact.email.toLowerCase()
    );
    const updated: RegisteredContact[] = [
      { ...contact, registeredAt: new Date().toISOString() },
      ...existing,
    ].slice(0, 50);
    localStorage.setItem(REGISTERED_CONTACTS_KEY, JSON.stringify(updated));
  } catch {
    // ignore storage quota errors
  }
}

export function getEmailJsConfig(): EmailJsConfig | null {
  const envService = import.meta.env.VITE_EMAILJS_SERVICE_ID as string | undefined;
  const envTemplate = import.meta.env.VITE_EMAILJS_TEMPLATE_ID as string | undefined;
  const envKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY as string | undefined;
  const envVerify = import.meta.env.VITE_OWNER_VERIFY_EMAIL as string | undefined;

  if (envService && envTemplate && envKey) {
    return {
      serviceId: envService,
      templateId: envTemplate,
      publicKey: envKey,
      ownerVerifyEmail: envVerify,
    };
  }

  if (typeof window !== 'undefined') {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<EmailJsConfig>;
        if (parsed.serviceId && parsed.templateId && parsed.publicKey) {
          return {
            serviceId: parsed.serviceId.trim(),
            templateId: parsed.templateId.trim(),
            publicKey: parsed.publicKey.trim(),
            ownerVerifyEmail: parsed.ownerVerifyEmail?.trim(),
          };
        }
        if (parsed.ownerVerifyEmail) {
          return {
            serviceId: '',
            templateId: '',
            publicKey: '',
            ownerVerifyEmail: parsed.ownerVerifyEmail.trim(),
          };
        }
      }
    } catch {
      // ignore invalid config
    }
  }
  return null;
}

export function saveEmailJsConfig(config: EmailJsConfig): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
}

export function getSmsGatewayConfig(): SmsGatewayConfig | null {
  const envUrl = import.meta.env.VITE_SMS_WEBHOOK_URL as string | undefined;
  const envToken = import.meta.env.VITE_SMS_AUTH_TOKEN as string | undefined;
  if (envUrl) {
    return { webhookUrl: envUrl, authToken: envToken };
  }
  if (typeof window !== 'undefined') {
    try {
      const raw = localStorage.getItem(SMS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<SmsGatewayConfig>;
        if (parsed.webhookUrl?.trim()) {
          return {
            webhookUrl: parsed.webhookUrl.trim(),
            authToken: parsed.authToken?.trim(),
          };
        }
      }
    } catch {
      // ignore
    }
  }
  return null;
}

export function saveSmsGatewayConfig(config: SmsGatewayConfig): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(SMS_STORAGE_KEY, JSON.stringify(config));
}

export function getMessagingPreferences(): UserMessagingPrefs {
  const fallback: UserMessagingPrefs = {
    emailAlerts: true,
    phoneAlerts: false,
    email: '',
    phone: '',
    preferredChannel: 'email',
  };
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return fallback;
    return { ...fallback, ...(JSON.parse(raw) as Partial<UserMessagingPrefs>) };
  } catch {
    return fallback;
  }
}

export function saveMessagingPreferences(prefs: UserMessagingPrefs): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
}

export function generateSecureOtpCode(): string {
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    const arr = new Uint32Array(1);
    window.crypto.getRandomValues(arr);
    return String(100000 + (arr[0] % 900000));
  }
  return String(Math.floor(100000 + Math.random() * 900000));
}

export interface SendOtpResult {
  sentViaEmail: boolean;
  sentViaSms?: boolean;
  instantFallback?: boolean;
  ownerVerifyEmail?: string;
  error?: string;
}

export async function sendEmailOtpCode(
  toEmail: string,
  toName: string,
  otpCode: string
): Promise<SendOtpResult> {
  const cfg = getEmailJsConfig();

  if (!cfg || !cfg.serviceId || !cfg.templateId || !cfg.publicKey) {
    return {
      sentViaEmail: false,
      instantFallback: true,
      ownerVerifyEmail: cfg?.ownerVerifyEmail,
      error: 'EMAIL_SERVICE_NOT_CONFIGURED',
    };
  }

  try {
    const res = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        service_id: cfg.serviceId,
        template_id: cfg.templateId,
        user_id: cfg.publicKey,
        template_params: {
          to_email: toEmail,
          user_email: toEmail,
          email: toEmail,
          to_name: toName || 'المستخدم القيادي',
          otp_code: otpCode,
          passcode: otpCode,
          code: otpCode,
          reply_to: cfg.ownerVerifyEmail || toEmail,
          app_name: 'مدير أعمالي الذكي | الجناح التنفيذي',
        },
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      return {
        sentViaEmail: false,
        ownerVerifyEmail: cfg.ownerVerifyEmail,
        error: `تعذر إرسال البريد الإلكتروني (${res.status}): ${errText || 'تحقق من إعدادات EmailJS'}`,
      };
    }

    return { sentViaEmail: true, ownerVerifyEmail: cfg.ownerVerifyEmail };
  } catch (err) {
    return {
      sentViaEmail: false,
      ownerVerifyEmail: cfg?.ownerVerifyEmail,
      error: err instanceof Error ? err.message : 'فشل الاتصال بخدمة البريد',
    };
  }
}

export async function sendPhoneOtpCode(
  toPhone: string,
  toName: string,
  otpCode: string
): Promise<SendOtpResult> {
  const smsCfg = getSmsGatewayConfig();
  if (!smsCfg || !smsCfg.webhookUrl) {
    return {
      sentViaEmail: false,
      sentViaSms: false,
      instantFallback: true,
      error: 'SMS_GATEWAY_NOT_CONFIGURED',
    };
  }

  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (smsCfg.authToken) {
      headers['Authorization'] = `Bearer ${smsCfg.authToken}`;
    }

    const res = await fetch(smsCfg.webhookUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        phone: toPhone,
        to_name: toName || 'المستخدم القيادي',
        otp_code: otpCode,
        message: `رمز التحقق لتطبيق مدير أعمالي الذكي هو: ${otpCode}. لا تشاركه وأعد إرساله داخل التطبيق لتأكيد ملكية الرقم.`,
      }),
    });

    if (!res.ok) {
      return {
        sentViaEmail: false,
        sentViaSms: false,
        error: `تعذر إرسال رسالة الجوال (${res.status})`,
      };
    }

    return { sentViaEmail: false, sentViaSms: true };
  } catch (err) {
    return {
      sentViaEmail: false,
      sentViaSms: false,
      error: err instanceof Error ? err.message : 'فشل الاتصال ببوابة الرسائل النصية',
    };
  }
}
