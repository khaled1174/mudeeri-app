import { Task, VacationConfig } from '../types';
import { parseMultipleTasksFromSpeech, parseNaturalLanguageDateTime } from './dateUtils';
import { smartAnalyzeMessageOrRoute } from './integrations';

export interface ManagerReply {
  text: string;
  createdTask?: Partial<Task>;
  createdTasks?: Partial<Task>[];
  draftReply?: string;
  replySubject?: string;
}

const QWERTY_TO_AR_MAP: Record<string, string> = {
  '`': 'ذ', 'q': 'ض', 'w': 'ص', 'e': 'ث', 'r': 'ق', 't': 'ف', 'y': 'غ', 'u': 'ع', 'i': 'ه', 'o': 'خ', 'p': 'ح', '[': 'ج', ']': 'د',
  'a': 'ش', 's': 'س', 'd': 'ي', 'f': 'ب', 'g': 'ل', 'h': 'ا', 'j': 'ت', 'k': 'ن', 'l': 'م', ';': 'ك', '\'': 'ط',
  'z': 'ئ', 'x': 'ء', 'c': 'ؤ', 'v': 'ر', 'b': 'لا', 'n': 'ى', 'm': 'ة', ',': 'و', '.': 'ز', '/': 'ظ',
};

export function decodeQwertyToArabic(str: string): string {
  let result = '';
  for (let i = 0; i < str.length; i++) {
    const char = str[i];
    result += QWERTY_TO_AR_MAP[char.toLowerCase()] || char;
  }
  return result;
}

export function generateManagerResponse(
  input: string,
  currentTasks: Task[],
  _persona?: any,
  lang: string = 'ar',
  vacationConfig?: VacationConfig
): ManagerReply {
  let trimmed = input.trim();

  // Automatic detection of Arabic typed using English QWERTY keyboard (e.g. "hfyh jpsk hd ad khrw td hgjfdr prkh l]dvd")
  const decodedAttempt = decodeQwertyToArabic(trimmed);
  const commonArabicWords = ['ابغا', 'ابغى', 'تحسن', 'تطبيق', 'مديري', 'اجتماع', 'موعد', 'جدول', 'ناقص', 'مهام', 'بكره', 'اليوم', 'سجل', 'اضف'];
  const hasDecodedArabicWord = commonArabicWords.some((w) => decodedAttempt.includes(w));

  let decodedNotice = '';
  if (hasDecodedArabicWord && !/[\u0600-\u06FF]/.test(trimmed)) {
    decodedNotice = `💡 (تم فهم رسالتك تلقائياً بعد تحويل الأحرف من لوحة المفاتيح الإنجليزية: «${decodedAttempt}»)\n\n`;
    trimmed = decodedAttempt;
  }

  const withNotice = (txt: string) => decodedNotice + txt;

  const lower = trimmed.toLowerCase();
  const isEnglish = (lang !== 'ar' && !hasDecodedArabicWord) || (/^[a-zA-Z0-9\s.,!?'"()-]+$/.test(trimmed) && !hasDecodedArabicWord);

  // 1. الاستفسار عن الإجازة (Vacation Inquiries)
  if (
    lower.includes('إجازة') ||
    lower.includes('اجازة') ||
    lower.includes('عطلة') ||
    lower.includes('مسافر') ||
    lower.includes('استجمام') ||
    lower.includes('راحة') ||
    lower.includes('vacation') ||
    lower.includes('leave')
  ) {
    if (vacationConfig?.isActive) {
      return {
        text: isEnglish
          ? `You are currently on Executive Vacation Mode! 🌴\nEnjoy your well-deserved break. Non-urgent alerts are paused and your schedule is guarded.`
          : `أنت حالياً في وضع الإجازة. 🌴\nكافة التنبيهات معلقة وجدولك محمي لراحتك. استمتع بوقتك!`,
      };
    } else {
      return {
        text: isEnglish
          ? `You can activate Executive Vacation Mode anytime from the top bar (🌴 icon) to suspend non-critical alerts.`
          : `يمكنك تفعيل (وضع الإجازة) بضغطة واحدة من الأيقونة العلوية 🌴 لتعليق المهام غير الطارئة وحماية جدول أعمالك.`,
      };
    }
  }

  if (isEnglish) {
    // English NLP Handler
    const isTaskCommand =
      lower.includes('schedule') ||
      lower.includes('add task') ||
      lower.includes('remind me') ||
      lower.includes('meeting') ||
      lower.includes('appointment') ||
      lower.includes('task');

    if (isTaskCommand) {
      const items = parseMultipleTasksFromSpeech(input);
      const tasksList: Partial<Task>[] = items.map((parsed) => ({
        title: parsed.cleanTitle || 'Scheduled Task',
        time: parsed.time || '16:00',
        date: parsed.dateISO,
        priority: parsed.priority || 'high',
        category: parsed.isMeeting ? 'meeting' : 'work',
        completed: false,
        estimatedMinutes: parsed.isMeeting ? 45 : 30,
      }));

      const responseText =
        items.length > 1
          ? `Added ${items.length} separate items to your schedule:\n` +
            items.map((p, idx) => `${idx + 1}. "${p.cleanTitle}" — ${p.dateDisplay} (${p.time})`).join('\n')
          : `Added "${items[0].cleanTitle}" to your schedule on (${items[0].dateDisplay}) at (${items[0].time}). 🎯`;

      return {
        text: responseText,
        createdTask: tasksList[0],
        createdTasks: tasksList,
      };
    }

    // Schedule query
    if (
      lower.includes('schedule') ||
      lower.includes('what do i have') ||
      lower.includes("what's my") ||
      lower.includes('agenda')
    ) {
      const pendingTasks = currentTasks.filter((t) => !t.completed);
      if (pendingTasks.length === 0) {
        return {
          text: 'Outstanding! Your schedule is completely clear with no pending tasks. Take a well-deserved executive break or plan ahead for tomorrow. ☕✨',
        };
      }
      const urgentTask = pendingTasks.find((t) => t.priority === 'urgent') || pendingTasks[0];
      return {
        text: `You currently have ${pendingTasks.length} pending tasks today. As your executive business manager, I advise prioritizing: "${urgentTask.title}" (${urgentTask.time || 'Now'}). Leave the rest to me. 🎯`,
      };
    }

    // Executive stress management
    if (
      lower.includes('stress') ||
      lower.includes('tired') ||
      lower.includes('exhausted') ||
      lower.includes('busy') ||
      lower.includes('overwhelmed')
    ) {
      return {
        text: `Understood. Executive leadership means ruthless prioritization under pressure:\n1. We will immediately defer non-critical items.\n2. We will lock in on the single highest-revenue task right now.\n3. Take 5 minutes to reset, and let me handle the schedule optimization. 🎯`,
      };
    }

    // Apology / email
    if (
      lower.includes('apology') ||
      lower.includes('email') ||
      lower.includes('draft') ||
      lower.includes('note')
    ) {
      return {
        text: `Here is an executive-level apology note you can use directly:\n\n"Dear Colleague / Partner,\nDue to an urgent, unforeseen executive commitment, I regret that I will be unable to attend our scheduled meeting today. I value our discussion greatly and would appreciate rescheduling at your earliest convenience tomorrow or early next week.\nBest regards,"\n\nWould you like me to make any adjustments? ✉️`,
      };
    }

    return {
      text: 'At your service. Tell me your next priority, meeting, or schedule request (e.g., "Schedule meeting with John tomorrow at 2 PM"), and I will organize it with executive precision. 🎯',
    };
  }

  // ================= معالجة الرسائل الواردة والذهاب لمشوار / اجتماع =================
  const isIncomingCommOrRoute =
    lower.includes('جاني') ||
    lower.includes('أرسل لي') ||
    lower.includes('ارسل لي') ||
    lower.includes('رسالة من') ||
    lower.includes('ايميل من') ||
    lower.includes('إيميل من') ||
    lower.includes('رد على') ||
    lower.includes('المدير') ||
    lower.includes('واتساب') ||
    lower.includes('رايح') ||
    lower.includes('متجه') ||
    lower.includes('بطلع') ||
    lower.includes('بروح');

  if (isIncomingCommOrRoute) {
    const channel: 'whatsapp' | 'gmail' | 'email' = lower.includes('واتساب')
      ? 'whatsapp'
      : lower.includes('جيميل') || lower.includes('gmail')
      ? 'gmail'
      : 'email';
    const senderMatch = trimmed.match(/(?:من|لـ|المدير|الأستاذ|أ\.)\s+([^\s،.,]+)/);
    const senderName = lower.includes('المدير')
      ? 'المدير المباشر'
      : senderMatch?.[1] || 'المرسل';

    const analysis = smartAnalyzeMessageOrRoute({
      senderName,
      channel,
      rawMessage: trimmed,
      userPlanContext: lower.includes('رايح') || lower.includes('متجه') ? trimmed : '',
      isEnglish: false,
    });

    return {
      text: withNotice(
        `تم تحليل السياق وترتيب جدولك تلقائياً 🎯\n` +
          `📌 المهمة المضافة: "${analysis.suggestedTask.title}" (${analysis.suggestedTask.dateDisplay} • ${analysis.suggestedTask.time})\n\n` +
          `✉️ أفضل رد مقترح لإرساله فوراً:\n"${analysis.replies.diplomatic}"\n\n` +
          `يمكنك تعديل الرد أو إرساله بضغطة واحدة عبر واتساب أو Gmail من مركز الاتصالات.`
      ),
      createdTask: {
        title: analysis.suggestedTask.title,
        date: analysis.suggestedTask.date,
        time: analysis.suggestedTask.time,
        priority: analysis.suggestedTask.priority,
        category: analysis.suggestedTask.category,
        completed: false,
        estimatedMinutes: analysis.suggestedTask.estimatedMinutes,
      },
      draftReply: analysis.replies.diplomatic,
      replySubject: analysis.subjectSuggestion,
    };
  }

  // 1. أمر إضافة مهمة أو اجتماع (Task / Meeting Command)
  const isTaskCommand =
    lower.includes('سجل') ||
    lower.includes('عندي') ||
    lower.includes('ذكرني') ||
    lower.includes('موعد') ||
    lower.includes('اجتماع') ||
    lower.includes('مهمة') ||
    lower.includes('مهمه') ||
    lower.includes('أضف') ||
    lower.includes('اضف') ||
    lower.includes('حط') ||
    lower.includes('جدول') ||
    lower.includes('رتب موعد') ||
    lower.includes('لقاء');

  if (isTaskCommand) {
    const items = parseMultipleTasksFromSpeech(trimmed);
    const tasksList: Partial<Task>[] = items.map((parsed) => ({
      title: parsed.cleanTitle,
      description: parsed.attendee ? `مع ${parsed.attendee}` : undefined,
      time: parsed.time,
      date: parsed.dateISO,
      priority: parsed.priority,
      category: parsed.isMeeting ? 'meeting' : 'work',
      completed: false,
      estimatedMinutes: parsed.isMeeting ? 45 : 30,
    }));

    const responseText =
      items.length > 1
        ? withNotice(
            `تمت جدولة ${items.length} مواعيد ومهام منفصلة بنجاح: 🎯\n` +
              items
                .map((p, idx) => `${idx + 1}. ${p.cleanTitle} — ${p.dateDisplay} (${p.time})`)
                .join('\n')
          )
        : withNotice(
            items[0].isMeeting
              ? `تمت إضافة الموعد: "${items[0].cleanTitle}" 🎯\n📅 ${items[0].dateDisplay} • ⏰ ${items[0].time}`
              : `تم حفظ المهمة: "${items[0].cleanTitle}" 🎯\n📅 ${items[0].dateDisplay} • ⏰ ${items[0].time}`
          );

    return {
      text: responseText,
      createdTask: tasksList[0],
      createdTasks: tasksList,
    };
  }

  // 2. الاستعلام عن الجدول والأولويات (Schedule Inquiry)
  if (
    lower.includes('جدولي') ||
    lower.includes('جدول') ||
    lower.includes('ماذا لدي') ||
    lower.includes('ما هو برنامجي') ||
    lower.includes('وش عندي') ||
    lower.includes('إيش عندي') ||
    lower.includes('مهامي') ||
    lower.includes('الأولويات')
  ) {
    if (vacationConfig?.isActive) {
      return {
        text: `أنت حالياً في وضع الإجازة. 🌴\nكافة التنبيهات معلقة وجدولك محمي لراحتك. استمتع بوقتك!`,
      };
    }

    const pendingTasks = currentTasks.filter((t) => !t.completed);
    if (pendingTasks.length === 0) {
      return {
        text: 'جدول أعمالك لهذا اليوم مكتمل وخالٍ من أي التزامات معلقة. يمكنك الاستراحة أو إضافة أولويات جديدة. ☕',
      };
    }

    const urgentTask = pendingTasks.find((t) => t.priority === 'urgent') || pendingTasks[0];

    return {
      text: `يتضمن جدولك حالياً ${pendingTasks.length} مهام ومواعيد متبقية. الأولوية المقترحة للتركيز الآن هي: "${urgentTask.title}" (${urgentTask.time || 'في أقرب وقت'}). 🎯`,
    };
  }

  // 3. إدارة ضغوط العمل (Pressure & Prioritization)
  if (
    lower.includes('ضغط') ||
    lower.includes('تعب') ||
    lower.includes('إرهاق') ||
    lower.includes('متوتر') ||
    lower.includes('كثير شغل') ||
    lower.includes('مشغول')
  ) {
    return {
      text: `لإدارة وتخفيف ضغوط العمل:\n1. تأجيل المهام غير العاجلة لليوم التالي.\n2. التركيز على إنجاز مهمة رئيسية واحدة في كل مرحلة.\n3. أخذ استراحة قصيرة لتجديد النشاط والتركيز. 🎯`,
    };
  }

  // 4. صياغة المراسلات والاعتذارات الرسمية (Official Correspondence)
  if (
    lower.includes('اعتذار') ||
    lower.includes('رسالة') ||
    lower.includes('ايميل') ||
    lower.includes('إيميل') ||
    lower.includes('صياغة')
  ) {
    return {
      text: `إليك صياغة رسالة رسمية مناسبة يمكنك نسخها وإرسالها:\n\n"السلام عليكم ورحمة الله وبركاته،\nنظراً لالتزام طارئ وخارج عن الإرادة، أعتذر عن تعذر حضور موعدنا المقرر اليوم. أرجو التفضل باقتراح موعد بديل يناسب جدولكم غداً أو في أقرب وقت متاح.\nوتفضلوا بقبول خالص التحية والاحترام."\n\nهل تود إضافة أو تعديل أي تفاصيل فيها؟ ✉️`,
    };
  }

  // 5. الاستفسار عن التحسينات أو مزايا التطبيق
  if (
    lower.includes('تحسن') ||
    lower.includes('ناقص') ||
    lower.includes('تطوير') ||
    lower.includes('تحديث') ||
    lower.includes('ميزات') ||
    lower.includes('مميزات')
  ) {
    return {
      text: withNotice(
        `أهلاً بك! تم تطوير «مدير أعمالي الذكي» ليكون مكتبك التنفيذي المتكامل: 🚀\n\n` +
        `1. 🎙️ مساعد صوتي بأصوات رجولية متعددة مع كرة سيري تفاعلية تتحرك بنبض صوتك.\n` +
        `2. 📬 ربط حقيقي مع Gmail والبريد وواتساب لتحليل رسائل المدير وتنظيم وقتك والرد بأفضل أسلوب.\n` +
        `3. 📊 تقارير الأداء التنفيذية، محاضر الاجتماعات الذكية، والتقويم المرتبط بالمهام.\n` +
        `4. 🛡️ بوابة تحقق ثنائية بالبطاقة ورمز الإيميل لحماية حسابك وبياناتك.`
      ),
    };
  }

  // 6. التوجيه الافتراضي المباشر
  const executiveReplies = [
    'أهلاً بك! يمكنك كتابة أو نطق أي موعد مثل: "غداً لدي اجتماع مع فهد الساعة 2 الظهر" وسأقوم بجدولته فوراً.',
    'أنا هنا لمساعدتك في تنظيم وإدارة مهامك وأولوياتك بدقة. ما هو الموعد الذي تود إضافته الآن؟',
    'الوقت هو أثمن مواردك. حدد لي أي التزام أو مهمة وسأتولى حفظها وتذكيرك بها في موعدها. ⚡',
  ];
  return {
    text: withNotice(executiveReplies[Math.floor(Math.random() * executiveReplies.length)]),
  };
}
