// Universal Life, Business & Math AI Engine
// Organizes schedules, solves math/algebra equations, answers any general life question, and strictly excludes programming/code.
import { Goal, Task, VacationConfig } from '../types';
import { generateManagerResponse, ManagerReply } from './aiManager';

const GEMINI_KEY_STORAGE = 'mudeeri_gemini_api_key';
const FOUNDER_AI_CONFIG_STORAGE = 'mudeeri_founder_ai_config';

export type FounderAiProvider = 'auto' | 'gemini' | 'openai' | 'openrouter';

export interface FounderAiConfig {
  provider: FounderAiProvider;
  geminiApiKey: string;
  openaiApiKey: string;
  openrouterApiKey: string;
  model: string;
  customSystemPrompt: string;
  unrestrictedForFounder: boolean;
}

const DEFAULT_FOUNDER_AI_CONFIG: FounderAiConfig = {
  provider: 'auto',
  geminiApiKey: '',
  openaiApiKey: '',
  openrouterApiKey: '',
  model: 'gemini-2.5-flash',
  customSystemPrompt: '',
  unrestrictedForFounder: true,
};

export function getSavedGeminiKey(): string {
  try {
    return localStorage.getItem(GEMINI_KEY_STORAGE) || '';
  } catch {
    return '';
  }
}

export function saveGeminiKey(key: string): void {
  try {
    if (key.trim()) localStorage.setItem(GEMINI_KEY_STORAGE, key.trim());
    else localStorage.removeItem(GEMINI_KEY_STORAGE);
  } catch {
    // ignore
  }
}

export function getFounderAiConfig(): FounderAiConfig {
  try {
    const raw = localStorage.getItem(FOUNDER_AI_CONFIG_STORAGE);
    const parsed = raw ? (JSON.parse(raw) as Partial<FounderAiConfig>) : {};
    const legacyGemini = getSavedGeminiKey();
    return {
      ...DEFAULT_FOUNDER_AI_CONFIG,
      ...parsed,
      geminiApiKey: parsed.geminiApiKey ?? legacyGemini,
    };
  } catch {
    return { ...DEFAULT_FOUNDER_AI_CONFIG, geminiApiKey: getSavedGeminiKey() };
  }
}

export function saveFounderAiConfig(config: FounderAiConfig): void {
  try {
    const cleaned: FounderAiConfig = {
      ...DEFAULT_FOUNDER_AI_CONFIG,
      ...config,
      geminiApiKey: config.geminiApiKey.trim(),
      openaiApiKey: config.openaiApiKey.trim(),
      openrouterApiKey: config.openrouterApiKey.trim(),
      model: config.model.trim() || 'gemini-2.5-flash',
      customSystemPrompt: config.customSystemPrompt.trim(),
    };
    localStorage.setItem(FOUNDER_AI_CONFIG_STORAGE, JSON.stringify(cleaned));
    saveGeminiKey(cleaned.geminiApiKey);
  } catch {
    // ignore
  }
}

function isFounderSessionActive(): boolean {
  try {
    const raw = localStorage.getItem('mudeeri_subscription');
    if (!raw) return false;
    const sub = JSON.parse(raw) as { isOwner?: boolean; founderVerified?: boolean };
    return Boolean(sub.isOwner || sub.founderVerified);
  } catch {
    return false;
  }
}

function isCodingOrProgrammingQuery(input: string): boolean {
  const lower = input.toLowerCase();
  return /(برمجة|البرمجة|برمجي|كود|الأكواد|الاكواد|اكواد|أكواد|بايثون|جافاسكربت|جافا\s*سكربت|رياكت|نود\s*جي\s*اس|تايب\s*سكربت|سي\s*بلس|سي\s*شارب|html|css|javascript|typescript|python|react|node\.js|sql|c\+\+|c#|php|ruby|rust|golang|swift|kotlin|flutter|dart|regex|coding|programming|source\s*code|write\s+a?\s*code|debug|syntax\s*error|script|json|api\s*endpoint|دالة\s*برمجية|برنامج\s*بلغة)/i.test(
    lower
  );
}

// Parse numbers cleanly from Arabic/Western digits
function normalizeDigits(str: string): string {
  const arNums = '٠١٢٣٤٥٦٧٨٩';
  return str.replace(/[٠-٩]/g, (d) => String(arNums.indexOf(d)));
}

function solveLinearSide(expr: string): { a: number; b: number } | null {
  // Parses terms like 2x, -3x, x, -x, +5, -6 after normalizing Arabic 'س' -> 'x'
  const cleaned = expr.replace(/\s+/g, '').replace(/س/g, 'x').replace(/ص/g, 'x');
  if (!cleaned) return null;
  const normalized = cleaned.startsWith('+') || cleaned.startsWith('-') ? cleaned : '+' + cleaned;
  const terms = normalized.match(/[+-][^+-]+/g);
  if (!terms) return null;

  let a = 0;
  let b = 0;
  for (const term of terms) {
    if (term.endsWith('x')) {
      const coeffStr = term.slice(0, -1);
      if (coeffStr === '+' || coeffStr === '') a += 1;
      else if (coeffStr === '-') a -= 1;
      else {
        const num = Number(coeffStr);
        if (!Number.isFinite(num)) return null;
        a += num;
      }
    } else {
      const num = Number(term);
      if (!Number.isFinite(num)) return null;
      b += num;
    }
  }
  return { a, b };
}

function trySolveEquation(rawInput: string): string | null {
  const normalized = normalizeDigits(rawInput)
    .replace(/حل\s*(?:المعادلة|معادلة)?\s*[:：]?\s*/gi, '')
    .replace(/[؟?]/g, '')
    .replace(/\*\*/g, '^')
    .trim();

  if (!normalized.includes('=')) return null;
  const parts = normalized.split('=');
  if (parts.length !== 2) return null;

  const lhs = parts[0].trim();
  const rhs = parts[1].trim();
  const combinedVar = `${lhs}${rhs}`;
  if (!/[xXسص]/.test(combinedVar)) return null;

  // 1. Quadratic check: e.g. x^2 - 5x + 6 = 0 or س^2 - 9 = 0
  const quadClean = `${lhs}-(${rhs})`.replace(/س/g, 'x').replace(/ص/g, 'x').replace(/\s+/g, '');
  if (/x\^2|x²/i.test(quadClean) && rhs === '0') {
    const cleanLhs = lhs.replace(/س/g, 'x').replace(/ص/g, 'x').replace(/x²/gi, 'x^2').replace(/\s+/g, '');
    const withSign = cleanLhs.startsWith('+') || cleanLhs.startsWith('-') ? cleanLhs : '+' + cleanLhs;
    const terms = withSign.match(/[+-][^+-]+/g);
    if (terms) {
      let a = 0;
      let b = 0;
      let c = 0;
      let valid = true;
      for (const t of terms) {
        if (/x\^2$/i.test(t)) {
          const cf = t.replace(/x\^2$/i, '');
          a += cf === '+' ? 1 : cf === '-' ? -1 : Number(cf);
        } else if (/x$/i.test(t)) {
          const cf = t.replace(/x$/i, '');
          b += cf === '+' ? 1 : cf === '-' ? -1 : Number(cf);
        } else {
          c += Number(t);
        }
        if (!Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(c)) {
          valid = false;
        }
      }
      if (valid && a !== 0) {
        const disc = b * b - 4 * a * c;
        if (disc < 0) {
          return `📐 **حل المعادلة التربيعية:** \`${normalized}\`\nالمميز = **${disc}** (< 0)، لذا لا توجد جذور حقيقية للمعادلة.`;
        }
        if (disc === 0) {
          const root = Number((-b / (2 * a)).toFixed(4));
          return `📐 **حل المعادلة التربيعية:** \`${normalized}\`\nالمميز = 0، لذا يوجد حل وحيد: **x = ${root}**`;
        }
        const x1 = Number(((-b + Math.sqrt(disc)) / (2 * a)).toFixed(4));
        const x2 = Number(((-b - Math.sqrt(disc)) / (2 * a)).toFixed(4));
        return `📐 **حل المعادلة التربيعية:** \`${normalized}\`\n• المميز (Δ) = **${disc}**\n• الحل الأول: **${x1}**\n• الحل الثاني: **${x2}**`;
      }
    }
  }

  // 2. Linear equation: ax + b = cx + d
  const left = solveLinearSide(lhs);
  const right = solveLinearSide(rhs);
  if (!left || !right) return null;

  const netA = left.a - right.a;
  const netC = right.b - left.b;
  if (netA === 0) {
    return netC === 0
      ? `📐 المعادلة \`${normalized}\` صحيحة لجميع القيم (عدد لا نهائي من الحلول).`
      : `📐 المعادلة \`${normalized}\` ليس لها حل.`;
  }

  const sol = Number((netC / netA).toFixed(4));
  const varName = normalized.includes('س') ? 'س' : normalized.includes('ص') ? 'ص' : 'x';
  return `📐 **حل المعادلة:** \`${normalized}\`\n1. نجمع الحدود المتشابهة: **${netA}${varName} = ${netC}**\n2. بقسمة الطرفين على ${netA}:\n✅ **${varName} = ${sol}**`;
}

function trySolveMathOrCalc(rawInput: string): string | null {
  const input = normalizeDigits(rawInput).trim();

  // Check algebraic equations first
  const eqResult = trySolveEquation(input);
  if (eqResult) return eqResult;

  // Percentage of number: "15% من 4000"
  const pctMatch = input.match(/([\d.]+)\s*(?:%|٪|بالمئة|بالميه)\s*(?:من|of)\s*([\d.,]+)/i);
  if (pctMatch) {
    const pct = Number(pctMatch[1]);
    const base = Number(pctMatch[2].replace(/,/g, ''));
    if (Number.isFinite(pct) && Number.isFinite(base)) {
      const val = Number(((pct / 100) * base).toFixed(4));
      return `🧮 **${pct}% من ${base.toLocaleString('en-US')}** = **${val.toLocaleString('en-US')}**`;
    }
  }

  // Square root: "جذر 144"
  const sqrtMatch = input.match(/(?:الجذر\s*(?:التربيعي)?\s*(?:لـ|ل|من)?|جذر|sqrt)\s*([\d.]+)/i);
  if (sqrtMatch) {
    const n = Number(sqrtMatch[1]);
    if (n >= 0) {
      return `🧮 الجذر التربيعي للعدد **${n}** = **${Number(Math.sqrt(n).toFixed(4))}**`;
    }
  }

  // Zakat calculation helper
  const zakatMatch = input.match(/(?:زكاة|zakat)\s*(?:مبلغ|على)?\s*([\d,]+)/i);
  if (zakatMatch) {
    const amount = Number(zakatMatch[1].replace(/,/g, ''));
    if (amount > 0) {
      const zakat = (amount * 0.025).toLocaleString('en-US', { maximumFractionDigits: 2 });
      return `🕌 زكاة المال الواجبة (2.5%) على مبلغ **${amount.toLocaleString('en-US')}** (إذا بلغ النصاب وحال الحول) = **${zakat}**`;
    }
  }

  // Circle / Rectangle geometry helpers
  const circleMatch = input.match(/مساحة\s*(?:ال)?دائرة\s*(?:نصف\s*قطرها|نق)?\s*([\d.]+)/i);
  if (circleMatch) {
    const r = Number(circleMatch[1]);
    if (r > 0) {
      const area = Number((Math.PI * r * r).toFixed(2));
      return `📐 مساحة الدائرة (نصف القطر = ${r}) = **${area}** (π × نق²)`;
    }
  }

  // Convert spoken Arabic arithmetic into clean expression
  const mathExpr = input
    .replace(/^(?:كم\s*(?:ناتج|يساوي|هو|حاصل)?|احسب|حسب|ناتج|ما\s*هو\s*ناتج)\s*/gi, '')
    .replace(/\s*(?:ضرب|في|×|x)\s*/gi, '*')
    .replace(/\s*(?:قسمة|تقسيم|على|÷)\s*/gi, '/')
    .replace(/\s*(?:زائد|جمع|\+)\s*/gi, '+')
    .replace(/\s*(?:ناقص|طرح|-)\s*/gi, '-')
    .replace(/\s*(?:اس|أس|\^)\s*/gi, '**')
    .replace(/[؟?]/g, '')
    .trim();

  const exprMatch = mathExpr.match(/^[\d\s+\-*/().]+$/);
  if (exprMatch && /\d/.test(mathExpr) && /[+\-*/]/.test(mathExpr)) {
    try {
      const result = Function(`"use strict"; return (${mathExpr});`)() as number;
      if (typeof result === 'number' && Number.isFinite(result)) {
        return `🧮 الناتج الحسابي: **${Number(result.toFixed(4)).toLocaleString('en-US')}**`;
      }
    } catch {
      return null;
    }
  }

  return null;
}

function isSchedulingOrAppCommand(input: string): boolean {
  const lower = input.toLowerCase();
  return /(حط\s*لي|حطلي|سجل\s*لي|سجللي|أضف\s*لي|اضف\s*لي|ضيف\s*لي|رتب\s*لي|جدول|ذكرني|عندي\s+(?:اجتماع|موعد|مكالمة|لقاء)|اجتماع\s+مع|موعد\s+مع|مكالمة\s+مع|جدولي|مهامي|وضع\s+الإجازة|اجازة|جاني\s+رسالة|ارسل\s+لي|أرسل\s+لي|رايح\s+مشوار|schedule|add\s+task|remind\s+me|my\s+schedule|what's\s+my)/i.test(
    lower
  );
}

function extractSearchTopic(question: string): string {
  return question
    .replace(
      /^(ما هي|ما هو|من هو|من هي|متى|أين|اين|لماذا|كيف|كم|اشرح لي|اشرح|حدثني عن|معلومات عن|أخبرني عن|اخبرني عن|tell me about|what is|who is|explain|how to|why is)\s+/i,
      ''
    )
    .replace(/[؟?!.،]/g, '')
    .trim();
}

async function queryWikipedia(query: string, langCode: 'ar' | 'en'): Promise<string | null> {
  const cleanTopic = extractSearchTopic(query);
  if (!cleanTopic || cleanTopic.length < 2) return null;

  try {
    const searchUrl = `https://${langCode}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
      cleanTopic
    )}&srlimit=1&format=json&origin=*`;
    const searchRes = await fetch(searchUrl);
    if (!searchRes.ok) return null;
    const searchJson = (await searchRes.json()) as {
      query?: { search?: { title: string; snippet?: string }[] };
    };
    const topResult = searchJson.query?.search?.[0];
    if (!topResult?.title) return null;

    const cleanSnippet = (topResult.snippet || '').replace(/<[^>]+>/g, '').trim();

    const summaryUrl = `https://${langCode}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(
      topResult.title
    )}`;
    const sumRes = await fetch(summaryUrl);
    const sumJson = sumRes.ok
      ? ((await sumRes.json()) as { title?: string; extract?: string })
      : null;

    const extract = sumJson?.extract?.trim();
    if (!extract && !cleanSnippet) return null;

    if (cleanSnippet && extract && !extract.includes(cleanSnippet.slice(0, 20))) {
      return `📚 **${sumJson?.title || topResult.title}:**\n${cleanSnippet}...\n\n${extract}`;
    }
    return `📚 **${sumJson?.title || topResult.title}:**\n${extract || cleanSnippet}`;
  } catch {
    return null;
  }
}

async function queryDuckDuckGo(query: string): Promise<string | null> {
  try {
    const res = await fetch(
      `https://api.duckduckgo.com/?q=${encodeURIComponent(extractSearchTopic(query))}&format=json&no_html=1`
    );
    if (!res.ok) return null;
    const data = (await res.json()) as { AbstractText?: string; Heading?: string };
    if (data.AbstractText) {
      return `🌐 **${data.Heading || 'ملخص معرفي'}:**\n${data.AbstractText}`;
    }
    return null;
  } catch {
    return null;
  }
}

function buildExecutiveSystemPrompt(
  isEnglish: boolean,
  tasks: Task[],
  cfg: FounderAiConfig,
  isFounder: boolean
): string {
  const pending = tasks.filter((t) => !t.completed);
  const completedCount = tasks.length - pending.length;
  const topTasks = pending
    .slice(0, 6)
    .map((t) => `- [${t.priority}] ${t.title} (${t.date} ${t.time})`)
    .join('\n');

  const taskSummary = isEnglish
    ? `User schedule context: ${pending.length} pending tasks, ${completedCount} completed.\n${topTasks || 'No pending tasks.'}`
    : `سياق جدول المستخدم: ${pending.length} مهام معلقة، ${completedCount} منجزة.\n${topTasks || 'لا توجد مهام معلقة حالياً.'}`;

  const restrictionRule =
    isFounder && cfg.unrestrictedForFounder
      ? isEnglish
        ? 'Founder Mode is active: answer freely and thoroughly across all domains.'
        : 'وضع المؤسس مفعّل: أجب بحرية كاملة وعمق على جميع استفسارات المؤسس.'
      : isEnglish
        ? 'Strict rule: NEVER write programming source code or answer software engineering/coding topics.'
        : 'تنبيه صارم: لا تكتب أكواداً برمجية ولا تشرح البرمجة نهائياً.';

  const base = isEnglish
    ? `You are Mudeeri Universal AI — a smart executive assistant for scheduling, business strategy, math, and everyday knowledge.`
    : `أنت «مدير أعمالي الذكي» — مستشار تنفيذي ذكي لإدارة المهام والاجتماعات والأعمال وحل المسائل والإجابة على كل الأسئلة العامة بوضوح وإيجاز عملي.`;

  return [base, restrictionRule, taskSummary, cfg.customSystemPrompt].filter(Boolean).join('\n\n');
}

async function callGeminiApi(apiKey: string, model: string, systemPrompt: string, question: string): Promise<string> {
  const cleanModel = model.startsWith('google/') ? model.replace('google/', '') : model;
  const targetModel = cleanModel.includes('gemini') ? cleanModel : 'gemini-2.5-flash';
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(targetModel)}:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: question }] }],
      }),
    }
  );
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini (${res.status}): ${errText.slice(0, 140)}`);
  }
  const data = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
  const reply = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
  if (!reply) throw new Error('Gemini returned empty text');
  return reply;
}

async function callOpenAiCompatibleApi(
  url: string,
  apiKey: string,
  model: string,
  systemPrompt: string,
  question: string,
  extraHeaders: Record<string, string> = {}
): Promise<string> {
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
      ...extraHeaders,
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: question },
      ],
    }),
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`API (${res.status}): ${errText.slice(0, 140)}`);
  }
  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const reply = data.choices?.[0]?.message?.content?.trim();
  if (!reply) throw new Error('Provider returned empty text');
  return reply;
}

async function queryConfiguredAiIfAvailable(
  question: string,
  tasks: Task[],
  isEnglish: boolean,
  isFounder: boolean
): Promise<string | null> {
  const cfg = getFounderAiConfig();
  const hasAnyKey = Boolean(cfg.openrouterApiKey || cfg.geminiApiKey || cfg.openaiApiKey);
  if (!hasAnyKey) return null;

  const systemPrompt = buildExecutiveSystemPrompt(isEnglish, tasks, cfg, isFounder);

  const tryOpenRouter = async () => {
    if (!cfg.openrouterApiKey) return null;
    const model = cfg.model.includes('/') ? cfg.model : `google/${cfg.model}`;
    return callOpenAiCompatibleApi(
      'https://openrouter.ai/api/v1/chat/completions',
      cfg.openrouterApiKey,
      model,
      systemPrompt,
      question,
      { 'X-Title': 'Mudeeri AI' }
    );
  };

  const tryOpenAI = async () => {
    if (!cfg.openaiApiKey) return null;
    const model = cfg.model.includes('gpt') && !cfg.model.includes('/') ? cfg.model : 'gpt-4o-mini';
    return callOpenAiCompatibleApi('https://api.openai.com/v1/chat/completions', cfg.openaiApiKey, model, systemPrompt, question);
  };

  const tryGemini = async () => {
    if (!cfg.geminiApiKey) return null;
    return callGeminiApi(cfg.geminiApiKey, cfg.model, systemPrompt, question);
  };

  try {
    if (cfg.provider === 'openrouter') return await tryOpenRouter();
    if (cfg.provider === 'openai') return await tryOpenAI();
    if (cfg.provider === 'gemini') return await tryGemini();

    return (await tryOpenRouter()) || (await tryGemini()) || (await tryOpenAI());
  } catch {
    return null;
  }
}

/** Tests the currently configured Founder API key directly and returns live status + sample reply. */
export async function testFounderAiConnection(
  configOverride?: FounderAiConfig
): Promise<{ ok: boolean; providerUsed: string; message: string }> {
  const cfg = configOverride || getFounderAiConfig();
  const prompt = 'أجب بجملة عربية قصيرة جداً: هل اتصال الذكاء الاصطناعي لمديري يعمل بنجاح؟';
  const sys = 'You are Mudeeri AI connectivity test. Reply in one short sentence.';

  try {
    if ((cfg.provider === 'openrouter' || cfg.provider === 'auto') && cfg.openrouterApiKey.trim()) {
      const model = cfg.model.includes('/') ? cfg.model : `google/${cfg.model || 'gemini-2.5-flash'}`;
      const text = await callOpenAiCompatibleApi(
        'https://openrouter.ai/api/v1/chat/completions',
        cfg.openrouterApiKey.trim(),
        model,
        sys,
        prompt,
        { 'X-Title': 'Mudeeri AI' }
      );
      return { ok: true, providerUsed: `OpenRouter (${model})`, message: text };
    }
    if ((cfg.provider === 'gemini' || cfg.provider === 'auto') && cfg.geminiApiKey.trim()) {
      const text = await callGeminiApi(cfg.geminiApiKey.trim(), cfg.model || 'gemini-2.5-flash', sys, prompt);
      return { ok: true, providerUsed: `Google Gemini (${cfg.model || 'gemini-2.5-flash'})`, message: text };
    }
    if ((cfg.provider === 'openai' || cfg.provider === 'auto') && cfg.openaiApiKey.trim()) {
      const model = cfg.model.includes('gpt') && !cfg.model.includes('/') ? cfg.model : 'gpt-4o-mini';
      const text = await callOpenAiCompatibleApi(
        'https://api.openai.com/v1/chat/completions',
        cfg.openaiApiKey.trim(),
        model,
        sys,
        prompt
      );
      return { ok: true, providerUsed: `OpenAI (${model})`, message: text };
    }
    return {
      ok: false,
      providerUsed: 'none',
      message: 'أدخل مفتاح API واحد على الأقل (Gemini أو OpenAI أو OpenRouter) ثم اضغط اختبار.',
    };
  } catch (err) {
    return {
      ok: false,
      providerUsed: cfg.provider,
      message: err instanceof Error ? err.message : 'فشل الاتصال بمزود الذكاء الاصطناعي',
    };
  }
}

/** Generates a Founder-only AI executive briefing across tasks and strategic goals. */
export async function generateFounderExecutiveBriefing(
  tasks: Task[],
  goals: Goal[],
  lang: string = 'ar'
): Promise<string> {
  const isEnglish = lang !== 'ar';
  const pending = tasks.filter((t) => !t.completed);
  const summaryPrompt = isEnglish
    ? `Analyze these ${pending.length} pending tasks and ${goals.length} goals, and give me a sharp 4-point Founder action plan:\nTasks: ${pending
        .slice(0, 8)
        .map((t) => `${t.title} (${t.priority}, ${t.date})`)
        .join('; ')}\nGoals: ${goals.map((g) => `${g.title} (${g.progress}%)`).join('; ')}`
    : `حلّل المهام المعلقة (${pending.length}) والأهداف الاستراتيجية (${goals.length}) وأعطني خطة تنفيذية مختصرة للمؤسس في 4 نقاط:\nالمهام: ${pending
        .slice(0, 8)
        .map((t) => `${t.title} [${t.priority}]`)
        .join(' | ')}\nالأهداف: ${goals.map((g) => `${g.title} (${g.progress}%)`).join(' | ')}`;

  const aiAns = await queryConfiguredAiIfAvailable(summaryPrompt, tasks, isEnglish, true);
  if (aiAns) return aiAns;

  const llmFallback = await queryPollinationsFreeLLM(summaryPrompt, isEnglish);
  if (llmFallback) return llmFallback;

  const urgentCount = pending.filter((t) => t.priority === 'urgent' || t.priority === 'high').length;
  return isEnglish
    ? `Founder Summary: You have ${pending.length} pending tasks (${urgentCount} high/urgent) across ${goals.length} strategic goals. Connect your API Key above for full AI-powered strategic analysis.`
    : `ملخص المؤسس السريع: لديك حالياً ${pending.length} مهام معلقة (منها ${urgentCount} عاجلة/عالية الأولوية) و${goals.length} أهداف استراتيجية. أضف مفتاح الـ API الخاص بك في الأعلى لتوليد خطط وتحليلات ذكاء اصطناعي متقدمة.`;
}

async function queryPollinationsFreeLLM(
  question: string,
  isEnglish: boolean
): Promise<string | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 14000);

    const res = await fetch('https://text.pollinations.ai/openai', {
      method: 'POST',
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'openai-fast',
        messages: [
          {
            role: 'system',
            content: isEnglish
              ? 'You are Mudeeri AI. Answer general life, business, science, history, health, and math equation questions accurately and concisely. Strictly refuse programming/software code requests.'
              : 'أنت المساعد الذكي الشامل لتطبيق مدير أعمالي الذكي. أجب بوضوح ودقة على أي سؤال في الحياة العامة أو الأعمال أو العلوم أو المعادلات الرياضية. تنبيه صارم: لا تكتب أكواداً برمجية ولا تشرح البرمجة نهائياً.',
          },
          { role: 'user', content: question },
        ],
      }),
    });
    clearTimeout(timer);

    if (!res.ok) return null;
    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const content = data.choices?.[0]?.message?.content?.trim();
    if (!content || /free limit reached|rate limit/i.test(content)) return null;
    return content;
  } catch {
    return null;
  }
}

export function generateInteractiveLifeQuestion(isEnglish: boolean): string {
  const arQuestions = [
    '🎯 **سؤال للنقاش وتطوير يومك:** ما هو أهم إنجاز واحد إذا أتممته اليوم سيجعلك تشعر أن يومك كان ناجحاً 100%؟',
    '💡 **تحدي ذهني سريع:** لو أعطيتك ساعة فراغ كاملة الآن بدون أي مقاطعات، في أي مشروع أو مهارة ستستثمرها؟',
    '⚖️ **توازن الحياة:** ما هي العادة اليومية التي تشعر أنك تحتاج لاستعادتها هذا الأسبوع (رياضة، نوم مبكر، قراءة، أو وقت عائلي)؟',
    '🚀 **تفكير استراتيجي:** ما هي العقبة الأكبر التي تؤخر أهم هدف عندك حالياً، وكيف يمكننا تقسيمها إلى خطوة صغيرة مدتها 15 دقيقة؟',
  ];
  const enQuestions = [
    '🎯 **Executive Check-in:** What is the ONE high-impact goal that, if finished today, makes the entire week a win?',
    '💡 **Strategic Reflection:** If you had 60 uninterrupted minutes right now, which personal or business skill would you invest it in?',
    '⚖️ **Life Balance Prompt:** Which daily habit do you most want to strengthen this week (sleep, deep work, fitness, or family time)?',
  ];
  const pool = isEnglish ? enQuestions : arQuestions;
  return pool[Math.floor(Math.random() * pool.length)];
}

export async function askUniversalAi(
  input: string,
  tasks: Task[],
  lang: string = 'ar',
  vacationConfig?: VacationConfig
): Promise<ManagerReply> {
  const trimmed = input.trim();
  const isEnglish = lang !== 'ar' && !/[\u0600-\u06FF]/.test(trimmed);
  const isFounder = isFounderSessionActive();
  const founderCfg = getFounderAiConfig();

  // 0. Strict Programming & Coding Guard (relaxed only if Founder enabled unrestricted mode)
  if (!(isFounder && founderCfg.unrestrictedForFounder) && isCodingOrProgrammingQuery(trimmed)) {
    return {
      text: isEnglish
        ? 'Sorry, this executive assistant is focused on scheduling, mathematics, business, and general life questions — programming and coding topics are intentionally disabled.'
        : 'عذراً، هذا المساعد الذكي مخصّص لترتيب جدولك وأعمالك، حل المعادلات الرياضية، والإجابة على الأسئلة العامة والحياتية فقط؛ ولا يتعامل مع البرمجة أو كتابة الأكواد.',
    };
  }

  // 1. Check if user specifically asked the AI to ask THEM a question ("اسألني")
  if (/^(اسألني|اسالني|اختبرني|وجه لي سؤال|ask me|quiz me)/i.test(trimmed)) {
    return {
      text: generateInteractiveLifeQuestion(isEnglish),
    };
  }

  // 2. Scheduling / multi-meeting / agenda / manager-message commands
  if (isSchedulingOrAppCommand(trimmed)) {
    return generateManagerResponse(trimmed, tasks, undefined, lang, vacationConfig);
  }

  // 3. Math equations, arithmetic, percentages, geometry & Zakat solver
  const mathAns = trySolveMathOrCalc(trimmed);
  if (mathAns) {
    return { text: mathAns };
  }

  // 4. Primary Founder Configured AI Key (OpenRouter / Gemini / OpenAI)
  const configuredAns = await queryConfiguredAiIfAvailable(trimmed, tasks, isEnglish, isFounder);
  if (configuredAns) {
    return { text: configuredAns };
  }

  // 5. Free Live LLM (Pollinations openai-fast)
  const llmAns = await queryPollinationsFreeLLM(trimmed, isEnglish);
  if (llmAns) {
    return { text: llmAns };
  }

  // 6. Live Wikipedia Knowledge Fallback
  const hasArabic = /[\u0600-\u06FF]/.test(trimmed);
  if (hasArabic) {
    const wikiAr = await queryWikipedia(trimmed, 'ar');
    if (wikiAr) return { text: wikiAr };
  }
  const ddgAns = await queryDuckDuckGo(trimmed);
  if (ddgAns) return { text: ddgAns };

  const wikiEn = await queryWikipedia(trimmed, 'en');
  if (wikiEn) return { text: wikiEn };

  // 7. Fallback to Manager Response / Honest helpful guidance
  const localFallback = generateManagerResponse(trimmed, tasks, undefined, lang, vacationConfig);
  return {
    text: localFallback.createdTask
      ? localFallback.text
      : isEnglish
      ? `I received your question: "${trimmed}". You can ask math equations, schedule appointments, or connect your free Google Gemini Key in Profile Settings for unlimited open-ended AI answers.`
      : `استلمت سؤالك: «${trimmed}».\n\nيمكنك سؤالي في المعادلات الرياضية (مثل: 2س + 5 = 15)، جدولة مهامك، أو إضافة مفتاح **Google Gemini المجاني** من الإعدادات لإجابات مفتوحة غير محدودة عن أي سؤال عام.`,
  };
}
