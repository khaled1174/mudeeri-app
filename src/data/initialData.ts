import { Task, Goal, ChatMessage, ManagerProfile } from '../types';
import { getTodayISO } from '../utils/dateUtils';

const today = getTodayISO();

export const initialManager: ManagerProfile = {
  name: 'مدير أعمالي الذكي',
  title: 'المستشار التنفيذي الأول',
  avatar: '💼',
};

export const initialTasks: Task[] = [
  {
    id: 't-demo-1',
    title: 'اجتماع مجلس الإدارة ومناقشة تقرير الأرباح الربع سنوي',
    description: 'استعراض مؤشرات الأداء المالي واعتماد الميزانية التوسعية مع الشركاء',
    time: '10:30',
    date: today,
    priority: 'urgent',
    category: 'meeting',
    completed: false,
    estimatedMinutes: 45,
  },
  {
    id: 't-demo-2',
    title: 'اعتماد وتوقيع مسودة الشراكة التقنية الاستراتيجية',
    description: 'مراجعة البنود القانونية وتجهيز التوقيع الرقمي عبر المنصة',
    time: '13:15',
    date: today,
    priority: 'high',
    category: 'work',
    completed: false,
    estimatedMinutes: 30,
  },
  {
    id: 't-demo-3',
    title: 'جلسة عصف ذهني لمشاريع الذكاء الاصطناعي 2027',
    description: 'مناقشة أتمتة العمليات وابتكارات تجربة العملاء',
    time: '16:00',
    date: today,
    priority: 'medium',
    category: 'strategic',
    completed: true,
    completedAt: '09:15 ص',
    estimatedMinutes: 60,
  },
];

export const initialGoals: Goal[] = [
  {
    id: 'g-demo-1',
    title: 'التوسع التجاري والاستثماري للمجموعة وتحقيق نمو 30%',
    category: 'أعمال ومشاريع',
    targetDate: 'نهاية الربع',
    progress: 67,
    milestones: [
      { title: 'اعتماد دراسة الجدوى وتحديد الميزانية التشغيلية', done: true },
      { title: 'توقيع عقود التحالف الاستراتيجي مع الشركاء', done: true },
      { title: 'إطلاق الحملة الإعلامية والتدشين الرسمي للمنصة', done: false },
    ],
  },
  {
    id: 'g-demo-2',
    title: 'تطوير الكفاءة الرقمية والقيادة التنفيذية',
    category: 'تطوير ومؤسسات',
    targetDate: 'الشهر القادم',
    progress: 50,
    milestones: [
      { title: 'أتمتة فرز البريد واستخراج المهام اليومية بالذكاء', done: true },
      { title: 'اعتماد جلسات التركيز العميق (Deep Work) اليومية', done: false },
    ],
  },
];

export const initialChatMessages: ChatMessage[] = [
  {
    id: 'm-1',
    sender: 'manager',
    text: 'مرحباً بك يا سعادة المدير في «مدير أعمالي الذكي». تم ترتيب جدول أعمالك وأولوياتك التنفيذية بدقة متناهية. اجتماع مجلس الإدارة هو أولويتك القادمة الساعة 10:30 صباحاً. كيف يمكنني مساندتك الآن؟',
    timestamp: '09:00 ص',
  },
];
