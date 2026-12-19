// Real Account Linking & Smart Correspondence Hub (Gmail / Email / WhatsApp)
import { parseNaturalLanguageDateTime } from './dateUtils';
import { safeJsonParse, sanitizeInput } from './security';

export interface ExecutiveContact {
  id: string;
  name: string;
  role: string;
  email?: string;
  whatsapp?: string;
}

export interface ConnectedAccountsState {
  gmailEmail: string;
  gmailConnected: boolean;
  googleClientId: string;
  customEmail: string;
  customEmailConnected: boolean;
  whatsappNumber: string;
  whatsappConnected: boolean;
  autoScheduleFromMessages: boolean;
  contacts: ExecutiveContact[];
}

export interface AnalyzedCommResult {
  senderName: string;
  channel: 'gmail' | 'email' | 'whatsapp';
  category: 'urgent' | 'action_needed' | 'travel_route' | 'info';
  managerSummary: string;
  suggestedTask: {
    title: string;
    date: string;
    dateDisplay: string;
    time: string;
    priority: 'urgent' | 'high' | 'medium';
    category: 'meeting' | 'work' | 'personal';
    estimatedMinutes: number;
  };
  replies: {
    diplomatic: string;
    concise: string;
    reschedule: string;
  };
  subjectSuggestion: string;
}

const ACCOUNTS_KEY = 'mudeeri_connected_accounts_v1';

const DEFAULT_ACCOUNTS: ConnectedAccountsState = {
  gmailEmail: '',
  gmailConnected: false,
  googleClientId: '',
  customEmail: '',
  customEmailConnected: false,
  whatsappNumber: '',
  whatsappConnected: false,
  autoScheduleFromMessages: true,
  contacts: [
    { id: 'c-manager', name: 'المدير المباشر', role: 'الإدارة العليا', email: '', whatsapp: '' },
  ],
};

export function loadConnectedAccounts(): ConnectedAccountsState {
  const parsed = safeJsonParse<Partial<ConnectedAccountsState>>(
    localStorage.getItem(ACCOUNTS_KEY),
    {}
  );
  return {
    ...DEFAULT_ACCOUNTS,
    ...parsed,
    contacts: Array.isArray(parsed.contacts) ? parsed.contacts : DEFAULT_ACCOUNTS.contacts,
  };
}

export function saveConnectedAccounts(state: ConnectedAccountsState): void {
  try {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

export function normalizePhoneForWhatsApp(raw: string): string {
  const digits = raw.replace(/[^\d]/g, '');
  if (!digits) return '';
  if (digits.startsWith('05') && digits.length === 10) {
    return '966' + digits.slice(1);
  }
  if (digits.startsWith('00')) {
    return digits.slice(2);
  }
  return digits;
}

export function buildWhatsAppUrl(phone: string | undefined, message: string): string {
  const cleanPhone = phone ? normalizePhoneForWhatsApp(phone) : '';
  const encoded = encodeURIComponent(message);
  return cleanPhone
    ? `https://wa.me/${cleanPhone}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;
}

export function buildGmailComposeUrl(to: string, subject: string, body: string): string {
  const params = new URLSearchParams({
    view: 'cm',
    fs: '1',
    to: to || '',
    su: subject || '',
    body: body || '',
  });
  return `https://mail.google.com/mail/?${params.toString()}`;
}

export function buildMailtoUrl(to: string, subject: string, body: string): string {
  return `mailto:${encodeURIComponent(to || '')}?subject=${encodeURIComponent(subject || '')}&body=${encodeURIComponent(body || '')}`;
}

export function smartAnalyzeMessageOrRoute(params: {
  senderName: string;
  channel: 'gmail' | 'email' | 'whatsapp';
  rawMessage: string;
  userPlanContext?: string;
  isEnglish?: boolean;
}): AnalyzedCommResult {
  const sender = sanitizeInput(params.senderName.trim()) || (params.isEnglish ? 'Executive Sender' : 'المرسل');
  const raw = sanitizeInput(params.rawMessage.trim());
  const routeNote = sanitizeInput((params.userPlanContext || '').trim());
  const combined = `${raw} ${routeNote}`.trim();

  const parsed = parseNaturalLanguageDateTime(combined || raw);

  const isTravelOrOut =
    /رايح|متجه|مشوار|مسافر|بطلع|بروح|خارج|المطار|الرياض|جدة|الدمام|دبي|مكتب|موقع|going to|travel|airport|on my way|heading to/i.test(
      combined
    );

  const isManagerOrUrgent =
    /مدير|رئيس|عاجل|طارئ|مهم|اعتماد|توقيع|اجتماع|موعد|مقابلة|تقرير|عقد|فاتورة|urgent|asap|manager|director|meeting|contract|deadline/i.test(
      combined
    );

  const category: AnalyzedCommResult['category'] = isManagerOrUrgent
    ? 'urgent'
    : isTravelOrOut
    ? 'travel_route'
    : 'action_needed';

  const taskTitle = routeNote && !raw
    ? params.isEnglish
      ? `Route & Prep: ${routeNote}`
      : `تجهيز وتنظيم مشوار: ${routeNote}`
    : parsed.isMeeting
    ? params.isEnglish
      ? `Meeting with ${sender}: ${parsed.cleanTitle}`
      : `اجتماع مع ${sender}: ${parsed.cleanTitle}`
    : isTravelOrOut
    ? params.isEnglish
      ? `Schedule & Travel (${sender}): ${parsed.cleanTitle}`
      : `تنظيم موعد ومشوار (${sender}): ${parsed.cleanTitle}`
    : params.isEnglish
    ? `Follow up (${sender}): ${parsed.cleanTitle}`
    : `متابعة (${sender}): ${parsed.cleanTitle}`;

  const managerSummary = params.isEnglish
    ? isTravelOrOut
      ? `Trip/context detected alongside message from ${sender}. Scheduled for ${parsed.dateDisplay} at ${parsed.time} with travel buffer and executive reply ready.`
      : `Analyzed message from ${sender} (${params.channel.toUpperCase()}). Priority: ${parsed.priority.toUpperCase()}. Ready to add to calendar (${parsed.dateDisplay} • ${parsed.time}) and reply.`
    : isTravelOrOut
    ? `تم رصد تحرك/مشوار مرتبط برسالة «${sender}». تم تنظيم الوقت المقترح (${parsed.dateDisplay} الساعة ${parsed.time}) مع صياغة رد احترافي يوضح وضعك وجاهزيتك.`
    : `تم تحليل رسالة «${sender}» عبر ${
        params.channel === 'whatsapp' ? 'واتساب' : params.channel === 'gmail' ? 'Gmail' : 'البريد'
      }. يُوصى بجدولتها (${parsed.dateDisplay} • ${parsed.time}) وإرسال الرد الدبلوماسي أدناه.`;

  const contextPhraseAr = routeNote ? ` وبخصوص (${routeNote})` : '';
  const contextPhraseEn = routeNote ? ` regarding (${routeNote})` : '';

  const diplomatic = params.isEnglish
    ? `Dear ${sender},\nThank you for reaching out${contextPhraseEn}. I have carefully noted this in my executive schedule for ${parsed.dateDisplay} at ${parsed.time}. I will follow up with you promptly and keep everything aligned.\nBest regards,`
    : `السلام عليكم ورحمة الله وبركاته ${sender} الكريم،\nأشكركم على تواصلكم${contextPhraseAr}. تم الاطلاع على رسالتكم واعتماد الموعد/المتابعة في جدولي ليوم ${parsed.dateDisplay} الساعة ${parsed.time} بإذن الله.\nسأوافيكم بالتفاصيل والمستجدات في حينه، وتفضلوا بقبول فائق التقدير والاحترام.`;

  const concise = params.isEnglish
    ? `Hi ${sender}, received and noted${contextPhraseEn}. Scheduled for ${parsed.dateDisplay} at ${parsed.time}. Will keep you posted!`
    : `حياك الله ${sender}، وصلت رسالتك وتم اعتمادها في الجدول (${parsed.dateDisplay} - ${parsed.time})${contextPhraseAr}. أبشر بالمتابعة فوراً.`;

  const reschedule = params.isEnglish
    ? `Dear ${sender},\nDue to an active schedule engagement${contextPhraseEn}, I kindly propose coordinating our discussion right after ${parsed.time} on ${parsed.dateDisplay} or at the earliest slot that suits you.\nAppreciate your understanding.`
    : `مرحباً ${sender}،\nنظراً لارتباطي بموعد ميداني/عمل${contextPhraseAr}، أرجو التكرم باعتماد التنسيق والتواصل بعد الساعة ${parsed.time} يوم ${parsed.dateDisplay} أو في الوقت الأنسب لكم.\nشاكر ومقدر تفهمكم وتعاونكم.`;

  const subjectSuggestion = params.isEnglish
    ? `Re: ${parsed.cleanTitle || 'Schedule Coordination'}`
    : `رد: ${parsed.cleanTitle || 'تنسيق الموعد والأعمال'}`;

  return {
    senderName: sender,
    channel: params.channel,
    category,
    managerSummary,
    suggestedTask: {
      title: taskTitle.slice(0, 120),
      date: parsed.dateISO,
      dateDisplay: parsed.dateDisplay,
      time: parsed.time,
      priority: parsed.priority === 'low' ? 'medium' : parsed.priority,
      category: parsed.isMeeting ? 'meeting' : 'work',
      estimatedMinutes: parsed.isMeeting ? 45 : 30,
    },
    replies: {
      diplomatic,
      concise,
      reschedule,
    },
    subjectSuggestion,
  };
}

export interface LiveGmailMessage {
  id: string;
  senderName: string;
  senderEmail: string;
  subject: string;
  snippet: string;
  date: string;
}

// Optional live Gmail API pull when user enters their Google Cloud OAuth Client ID
export async function fetchLiveGmailMessagesWithGIS(
  clientId: string,
  maxResults = 5
): Promise<{ messages: LiveGmailMessage[]; email?: string; error?: string }> {
  const cleanId = clientId.trim();
  if (!cleanId) {
    return {
      messages: [],
      error: 'NO_CLIENT_ID',
    };
  }

  // Load Google Identity Services script dynamically if needed
  await new Promise<void>((resolve, reject) => {
    const existing = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
    if (existing && (window as unknown as { google?: unknown }).google) {
      resolve();
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load Google Identity Services'));
    document.head.appendChild(script);
  });

  const googleObj = (window as unknown as {
    google?: {
      accounts: {
        oauth2: {
          initTokenClient: (cfg: {
            client_id: string;
            scope: string;
            callback: (resp: { access_token?: string; error?: string }) => void;
          }) => { requestAccessToken: () => void };
        };
      };
    };
  }).google;

  if (!googleObj?.accounts?.oauth2) {
    return { messages: [], error: 'GIS_UNAVAILABLE' };
  }

  const accessToken = await new Promise<string>((resolve, reject) => {
    const client = googleObj.accounts.oauth2.initTokenClient({
      client_id: cleanId,
      scope: 'https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/userinfo.email',
      callback: (resp) => {
        if (resp.access_token) resolve(resp.access_token);
        else reject(new Error(resp.error || 'OAUTH_DENIED'));
      },
    });
    client.requestAccessToken();
  });

  const profileRes = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/profile', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const profileJson = profileRes.ok ? await profileRes.json() : {};

  const listRes = await fetch(
    `https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=${maxResults}&q=in:inbox`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (!listRes.ok) {
    return { messages: [], error: 'GMAIL_FETCH_FAILED' };
  }
  const listData = (await listRes.json()) as { messages?: { id: string }[] };
  const ids = listData.messages || [];

  const detailed = await Promise.all(
    ids.map(async (item) => {
      const msgRes = await fetch(
        `https://gmail.googleapis.com/gmail/v1/users/me/messages/${item.id}?format=metadata&metadataHeaders=From&metadataHeaders=Subject&metadataHeaders=Date`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      if (!msgRes.ok) return null;
      const msg = (await msgRes.json()) as {
        id: string;
        snippet?: string;
        payload?: { headers?: { name: string; value: string }[] };
      };
      const headers = msg.payload?.headers || [];
      const fromRaw = headers.find((h) => h.name === 'From')?.value || 'Unknown';
      const subject = headers.find((h) => h.name === 'Subject')?.value || '(بدون عنوان)';
      const date = headers.find((h) => h.name === 'Date')?.value || '';
      const emailMatch = fromRaw.match(/<([^>]+)>/);
      const senderEmail = emailMatch ? emailMatch[1] : fromRaw;
      const senderName = fromRaw.replace(/<[^>]+>/, '').replace(/"/g, '').trim() || senderEmail;
      return {
        id: msg.id,
        senderName,
        senderEmail,
        subject,
        snippet: msg.snippet || '',
        date,
      } as LiveGmailMessage;
    })
  );

  return {
    messages: detailed.filter((m): m is LiveGmailMessage => m !== null),
    email: profileJson.emailAddress,
  };
}
