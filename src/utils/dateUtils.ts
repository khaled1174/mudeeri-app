export const ARABIC_MONTHS = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
];

export const ENGLISH_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const ARABIC_WEEKDAYS = [
  'الأحد',
  'الإثنين',
  'الثلاثاء',
  'الأربعاء',
  'الخميس',
  'الجمعة',
  'السبت',
];

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTomorrowISO(): string {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const y = tomorrow.getFullYear();
  const m = String(tomorrow.getMonth() + 1).padStart(2, '0');
  const d = String(tomorrow.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function normalizeDate(dateStr?: string): string {
  if (!dateStr || dateStr === 'اليوم' || dateStr.toLowerCase() === 'today') {
    return getTodayISO();
  }
  if (
    dateStr === 'بكره' ||
    dateStr === 'بكرة' ||
    dateStr === 'غداً' ||
    dateStr === 'غدا' ||
    dateStr.toLowerCase() === 'tomorrow'
  ) {
    return getTomorrowISO();
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return dateStr;
  }
  return dateStr;
}

export function formatArabicDate(isoStr?: string): string {
  if (!isoStr) return 'اليوم';
  const clean = normalizeDate(isoStr);
  const parts = clean.split('-');
  if (parts.length !== 3) return isoStr;
  const y = parseInt(parts[0]);
  const m = parseInt(parts[1]) - 1;
  const d = parseInt(parts[2]);

  const monthName = ARABIC_MONTHS[m] || `شهر ${m + 1}`;
  const todayISO = getTodayISO();
  const tomorrowISO = getTomorrowISO();

  if (clean === todayISO) {
    return `اليوم (${d} ${monthName})`;
  }
  if (clean === tomorrowISO) {
    return `غداً (${d} ${monthName})`;
  }

  return `${d} ${monthName} ${y}`;
}

export function formatDayOfWeek(isoStr?: string): string {
  if (!isoStr) return '';
  const clean = normalizeDate(isoStr);
  const d = new Date(clean + 'T12:00:00');
  return ARABIC_WEEKDAYS[d.getDay()] || '';
}

export function getDaysInMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate();
}

export function getFirstDayOfWeek(year: number, monthIndex: number): number {
  return new Date(year, monthIndex, 1).getDay();
}

export interface ParsedDateTimeResult {
  hasDateMatch: boolean;
  dateISO: string;
  dateDisplay: string;
  time: string;
  timeDisplay: string;
  cleanTitle: string;
  isMeeting: boolean;
  attendee?: string;
  priority: 'urgent' | 'high' | 'medium' | 'low';
}

export function extractEssenceTitle(rawInput: string, isMeeting: boolean, attendee?: string): string {
  let clean = rawInput.trim();

  // 1. Strip Arabic & English command/polite filler phrases repeatedly from start or standalone
  const commandFillers =
    /(?:^|\s)(?:حط\s*لي|حطلي|حط|سجل\s*لي|سجللي|سجل|أضف\s*لي|اضف\s*لي|أضف|اضف|ضيف\s*لي|ضيف|اكتب\s*لي|اكتب|رتب\s*لي|رتب|جهز\s*لي|جدول\s*لي|جدول|ذكرني\s*(?:بـ|اني|أن|ان)?|لا\s*أنسى|عندي|لدي|أبغى|ابغى|ابغا|أبغا|ودي|أريد|اريد|لازم|ممكن|لو\s*سمحت|تكفى|يا\s*مدير|يا\s*ذكي|من\s*فضلك|الرجاء|أشغال|اشغال|تذكير\s*بـ?|please|schedule\s*(?:a|an)?|add\s*(?:a|an)?\s*(?:task|meeting)?|remind\s*me\s*(?:to|about)?|i\s*have\s*(?:a|an)?)(?=\s|$)/gi;

  for (let pass = 0; pass < 3; pass++) {
    clean = clean.replace(commandFillers, ' ').trim();
  }

  // 2. Strip time expressions FIRST (before numeric dates so "الساعة 2" isn't eaten by numeric date regex), then dates & priorities
  clean = clean
    .replace(/(?:الساعة|ساعة|الساعه|at)\s*\d{1,2}(?::\d{2})?\s*(?:ونصف|ونص|وربع|وثلث|إلا\s*ربع|الا\s*ربع)?\s*(?:الصباح|صباحاً|صباحا|صباح|صبح|الظهر|ظهراً|ظهرا|ظهر|العصر|عصراً|عصرا|عصر|المغرب|العشاء|المساء|مساءً|مساءا|مساء|الليل|بالليل|am|pm)?/gi, ' ')
    .replace(/(?:^|\s)(?:بعد\s+بكره|بعد\s+بكرة|بعد\s+غد|اليوم|بكره|بكرة|غداً|غدا|الليلة|الآن|الان|حالاً|فوراً|tomorrow|today|tonight|now)(?=\s|$)/gi, ' ')
    .replace(/(?:^|\s)(?:يوم\s+)?(?:الأحد|الاحد|الإثنين|الاثنين|الثلاثاء|الأربعاء|الاربعاء|الخميس|الجمعة|الجمعه|السبت)(?=\s|$)/gi, ' ')
    .replace(/(?:يوم\s*\d{1,2}\s*(?:في|ف|من)?\s*(?:شهر\s*)?[\u0600-\u06FF\d]+|\d{1,2}\s*(?:في|ف|من)?\s*شهر\s*[\u0600-\u06FF\d]+|\d{1,2}\s*(?:يناير|فبراير|مارس|أبريل|مايو|يونيو|يوليو|أغسطس|سبتمبر|أكتوبر|نوفمبر|ديسمبر))/gi, ' ')
    .replace(/\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?/g, ' ')
    .replace(/(?:^|\s)(?:الساعة|الساعه|الصباح|صباحاً|صباحا|صباح|الظهر|ظهراً|ظهرا|العصر|عصراً|عصرا|المساء|مساءً|مساءا|مساء|الليل|بالليل|ضروري|عاجل|طارئ|مهم\s*جداً|مهم\s*جدا|أولوية\s*عالية|أولوية\s*قصوى)(?=\s|$)/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // 3. Tighten "اجتماع مع محمد" -> "اجتماع محمد", "لقاء مع فهد" -> "لقاء فهد", "اتصال مع/بـ خالد" -> "اتصال خالد"
  clean = clean
    .replace(/(اجتماع|موعد|لقاء|مكالمة|اتصال|مقابلة|جلسة)\s+(?:مع|معا|بـ|ب|على|عند|لـ|ل)\s+/gi, '$1 ')
    .replace(/^(?:في|ف|مع|معا|عند|على|بـ|لـ)\s+/gi, '')
    .replace(/\s+(?:في|ف|مع|عند|على)$/gi, '')
    .replace(/\b(meeting|call|appointment)\s+(?:with)\s+/gi, '$1 ')
    .replace(/[،,.;:]+$/g, '')
    .trim();

  // Strip stray generic prefix "مهمة " if followed by concrete title
  clean = clean.replace(/^(?:مهمة\s+)(?=.{3,})/i, '').trim();

  if (!clean || clean.length < 2) {
    if (isMeeting) {
      return attendee ? `اجتماع ${attendee}` : 'اجتماع عمل';
    }
    return 'مهمة عمل';
  }

  return clean;
}

export function parseNaturalLanguageDateTime(input: string): ParsedDateTimeResult {
  const trimmed = input.trim();
  const lower = trimmed.toLowerCase();

  const now = new Date();
  let targetYear = now.getFullYear();
  let targetMonth = now.getMonth(); // 0-based
  let targetDay = now.getDate();
  let hasDateMatch = false;

  const isMeeting =
    lower.includes('اجتماع') ||
    lower.includes('موعد') ||
    lower.includes('لقاء') ||
    lower.includes('مكالمة') ||
    lower.includes('اتصال') ||
    lower.includes('مقابلة') ||
    lower.includes('meeting') ||
    lower.includes('call');

  let attendee: string | undefined = undefined;
  const withMatch = trimmed.match(/(?:مع|معا|with)\s+([\u0600-\u06FFa-zA-Z\s]+?)(?=\s+(?:الساعة|في|يوم|غدا|غداً|بكره|بكرة|اليوم|at|$))/i);
  if (withMatch && withMatch[1]) {
    attendee = withMatch[1].trim();
  }

  // 1. Relative dates
  if (lower.includes('بعد بكره') || lower.includes('بعد بكرة') || lower.includes('بعد غد')) {
    const d = new Date();
    d.setDate(d.getDate() + 2);
    targetYear = d.getFullYear();
    targetMonth = d.getMonth();
    targetDay = d.getDate();
    hasDateMatch = true;
  } else if (lower.includes('بكره') || lower.includes('بكرة') || lower.includes('غداً') || lower.includes('غدا') || lower.includes('tomorrow')) {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    targetYear = d.getFullYear();
    targetMonth = d.getMonth();
    targetDay = d.getDate();
    hasDateMatch = true;
  } else if (lower.includes('اليوم') || lower.includes('today')) {
    hasDateMatch = true;
  } else {
    for (let mi = 0; mi < ARABIC_MONTHS.length; mi++) {
      const mName = ARABIC_MONTHS[mi];
      const dayMonthRegex = new RegExp(
        `(?:يوم\\s*)?(\\d{1,2})\\s*(?:في|من)?\\s*(?:شهر\\s*)?${mName}`,
        'i'
      );
      const match = trimmed.match(dayMonthRegex);
      if (match) {
        targetMonth = mi;
        targetDay = parseInt(match[1]);
        hasDateMatch = true;
        break;
      }

      const monthDayRegex = new RegExp(`شهر\\s*${mName}\\s*(?:يوم\\s*)?(\\d{1,2})`, 'i');
      const match2 = trimmed.match(monthDayRegex);
      if (match2) {
        targetMonth = mi;
        targetDay = parseInt(match2[1]);
        hasDateMatch = true;
        break;
      }
    }

    if (!hasDateMatch) {
      const numMonthRegex = /(?:يوم\s*)?(\d{1,2})\s*(?:في|ف|من)?\s*شهر\s*(\d{1,2})/;
      const match = trimmed.match(numMonthRegex);
      if (match) {
        targetDay = parseInt(match[1]);
        const m = parseInt(match[2]);
        if (m >= 1 && m <= 12) {
          targetMonth = m - 1;
          hasDateMatch = true;
        }
      }
    }

    if (!hasDateMatch) {
      const slashRegex = /(\d{1,2})[/-](\d{1,2})(?:[/-](\d{4}))?/;
      const match = trimmed.match(slashRegex);
      if (match) {
        targetDay = parseInt(match[1]);
        const m = parseInt(match[2]);
        if (m >= 1 && m <= 12) {
          targetMonth = m - 1;
          if (match[3]) {
            targetYear = parseInt(match[3]);
          }
          hasDateMatch = true;
        }
      }
    }

    if (!hasDateMatch) {
      for (let wi = 0; wi < ARABIC_WEEKDAYS.length; wi++) {
        const wName = ARABIC_WEEKDAYS[wi];
        if (trimmed.includes(wName)) {
          const currentDayOfWeek = now.getDay();
          let diff = wi - currentDayOfWeek;
          if (diff <= 0) diff += 7;
          const d = new Date();
          d.setDate(d.getDate() + diff);
          targetYear = d.getFullYear();
          targetMonth = d.getMonth();
          targetDay = d.getDate();
          hasDateMatch = true;
          break;
        }
      }
    }
  }

  const mm = String(targetMonth + 1).padStart(2, '0');
  const dd = String(targetDay).padStart(2, '0');
  const dateISO = `${targetYear}-${mm}-${dd}`;
  const dateDisplay = formatArabicDate(dateISO);

  // 2. Time parsing
  let extractedTime = '11:00';
  let timeDisplay = '11:00 صباحاً';

  const timeMatch = trimmed.match(/(?:الساعة|ساعة|الساعه|at)\s*(\d{1,2})(?::(\d{2}))?/i);
  if (timeMatch) {
    let hour = parseInt(timeMatch[1]);
    let minute = timeMatch[2] ? parseInt(timeMatch[2]) : 0;

    if (lower.includes('ونصف') || lower.includes('ونص')) {
      minute = 30;
    } else if (lower.includes('وربع')) {
      minute = 15;
    } else if (lower.includes('وثلث')) {
      minute = 20;
    }

    const isAfternoon = lower.includes('الظهر') || lower.includes('ظهر');
    const isAsr = lower.includes('العصر') || lower.includes('عصر');
    const isEvening =
      lower.includes('المساء') ||
      lower.includes('مساء') ||
      lower.includes('المغرب') ||
      lower.includes('العشاء') ||
      lower.includes('الليل') ||
      lower.includes('بالليل') ||
      lower.includes('pm');
    const isMorning = lower.includes('الصباح') || lower.includes('صباح') || lower.includes('صبح') || lower.includes('am');

    if (isAsr && hour < 12) {
      hour += 12;
    } else if (isEvening && hour < 12) {
      hour += 12;
    } else if (isAfternoon && hour < 12 && hour !== 12) {
      if (hour <= 3) hour += 12;
    } else if (isMorning && hour === 12) {
      hour = 0;
    } else if (!isMorning && hour >= 1 && hour <= 6 && !isEvening && !isAsr && !isAfternoon) {
      hour += 12;
    }

    extractedTime = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
    const period = hour >= 12 ? 'عصراً/مساءً' : 'صباحاً';
    const displayHour = hour > 12 ? hour - 12 : hour === 0 ? 12 : hour;
    timeDisplay = `${displayHour}:${String(minute).padStart(2, '0')} ${period}`;
  } else if (lower.includes('الظهر') || lower.includes('ظهرا')) {
    extractedTime = '12:30';
    timeDisplay = '12:30 ظهراً';
  } else if (lower.includes('العصر') || lower.includes('عصرا')) {
    extractedTime = '16:00';
    timeDisplay = '04:00 عصراً';
  } else if (lower.includes('الصباح') || lower.includes('صباحا')) {
    extractedTime = '09:30';
    timeDisplay = '09:30 صباحاً';
  } else if (lower.includes('المساء') || lower.includes('الليل') || lower.includes('مساء')) {
    extractedTime = '20:00';
    timeDisplay = '08:00 مساءً';
  }

  // 3. Priority
  let priority: 'urgent' | 'high' | 'medium' | 'low' = isMeeting ? 'high' : 'medium';
  if (lower.includes('ضروري') || lower.includes('عاجل') || lower.includes('مهم جدا') || lower.includes('مهم جداً') || lower.includes('طارئ')) {
    priority = 'urgent';
  } else if (lower.includes('أولوية عالية') || lower.includes('أولوية قصوى')) {
    priority = 'high';
  }

  // 4. Clean Crisp Essence Title
  const cleanTitle = extractEssenceTitle(trimmed, isMeeting, attendee);

  return {
    hasDateMatch,
    dateISO,
    dateDisplay,
    time: extractedTime,
    timeDisplay,
    cleanTitle,
    isMeeting,
    attendee,
    priority,
  };
}

// Splits multi-meeting/multi-task commands into independent clean items
// e.g. "حط لي اليوم اجتماع مع محمد الساعة 2 وبكره اجتماع مع فهد الساعة 5" -> ["اجتماع محمد", "اجتماع فهد"]
export function parseMultipleTasksFromSpeech(input: string): ParsedDateTimeResult[] {
  const normalized = input.trim();
  if (!normalized) return [];

  const splitRegex =
    /(?:\s*[،;\n]+\s*|\s+(?:ثم|كمان|وبعدين|وبعدها)\s+|\s+و(?=(?:حط|سجل|أضف|اضف|ضيف|عندي|لدي|بكره|بكرة|غداً|غدا|اليوم|بعد\s+بكره|اجتماع|موعد|لقاء|مكالمة|اتصال|مهمة|لازم|أبغى|ابغى|ودي)(?=\s|$))|\s+(?:and\s+then|then|and)\s+(?=(?:schedule|add|remind|i\s+have|meeting|call|appointment|tomorrow|today)\b))/gi;

  const rawChunks = normalized
    .split(splitRegex)
    .map((c) => c.trim())
    .filter((c) => c.length >= 2);

  if (rawChunks.length <= 1) {
    return [parseNaturalLanguageDateTime(normalized)];
  }

  const parsedItems: ParsedDateTimeResult[] = [];
  let lastDateISO: string | null = null;
  let lastDateDisplay: string | null = null;

  for (const chunk of rawChunks) {
    const item = parseNaturalLanguageDateTime(chunk);
    // Ignore tiny leftover fragments with no meaningful essence
    if (!item.cleanTitle || item.cleanTitle.length < 2) continue;
    if (item.hasDateMatch) {
      lastDateISO = item.dateISO;
      lastDateDisplay = item.dateDisplay;
    } else if (lastDateISO && lastDateDisplay) {
      item.dateISO = lastDateISO;
      item.dateDisplay = lastDateDisplay;
    }
    parsedItems.push(item);
  }

  return parsedItems.length > 0 ? parsedItems : [parseNaturalLanguageDateTime(normalized)];
}
