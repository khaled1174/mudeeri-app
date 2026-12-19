import React, { useState } from 'react';
import { Task, Priority } from '../types';
import { X, FileText, CheckCircle2, Mic, MicOff, Plus, Check } from 'lucide-react';
import { useSpeechRecognition } from '../utils/useSpeechRecognition';
import { playTaskCompleteSound, playClickSound } from '../utils/soundEffects';
import confetti from 'canvas-confetti';

interface MeetingNotesModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddTasks: (tasks: Task[]) => void;
}

interface ExtractedActionItem {
  id: string;
  title: string;
  priority: Priority;
  time: string;
  selected: boolean;
}

interface AnalysisResult {
  summary: string;
  decisions: string[];
  actionItems: ExtractedActionItem[];
}

export const MeetingNotesModal: React.FC<MeetingNotesModalProps> = ({
  isOpen,
  onClose,
  onAddTasks,
}) => {
  const [inputText, setInputText] = useState('');
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const { isListening, startListening, stopListening, isSupported, error: micError } = useSpeechRecognition((newText) => {
    setInputText((prev) => (prev ? prev + ' ' : '') + newText);
  });

  if (!isOpen) return null;

  const handleSampleText = () => {
    playClickSound();
    setInputText(
      `اجتماع فريق التطوير والتسويق - مناقشة إطلاق الحملة:
- تم الاتفاق على موعد إطلاق الحملة التسويقية يوم الخميس القادم.
- مراجعة التصاميم النهائية للشعار وبانرات السوشيال ميديا قبل الساعة 2 ظهراً (ضروري جداً).
- تجهيز مسودة العقد القانوني مع المؤثرين وإرسالها للمدير التنفيذي الساعة 4 عصراً.
- اعتماد الميزانية المخصصة للإعلانات بقيمة 15 ألف ريال.
- الاتصال مع شركة الاستضافة لترقية السيرفر وضمان عدم توقف الموقع.`
    );
  };

  const analyzeNotes = () => {
    if (!inputText.trim()) return;
    playClickSound();
    setIsAnalyzing(true);

    setTimeout(() => {
      const lines = inputText.split('\n').filter((l) => l.trim().length > 0);
      const actionItems: ExtractedActionItem[] = [];
      const decisions: string[] = [];

      lines.forEach((line, index) => {
        const clean = line.replace(/^[-*•\d.]\s*/, '').trim();
        if (!clean) return;

        if (clean.includes('اتفاق') || clean.includes('اعتماد') || clean.includes('تقرر') || clean.includes('الموافقة')) {
          decisions.push(clean);
        } else {
          const isUrgent = clean.includes('عاجل') || clean.includes('ضروري') || clean.includes('حاسم') || clean.includes('اليوم');
          let suggestedTime = '11:00';
          if (clean.includes('2') || clean.includes('ظهراً')) suggestedTime = '14:00';
          if (clean.includes('4') || clean.includes('عصراً')) suggestedTime = '16:00';
          if (clean.includes('صباحاً')) suggestedTime = '09:30';

          actionItems.push({
            id: `action-${index}-${Date.now()}`,
            title: clean,
            priority: isUrgent ? 'urgent' : 'high',
            time: suggestedTime,
            selected: true,
          });
        }
      });

      if (actionItems.length === 0) {
        actionItems.push({
          id: `action-def-1`,
          title: 'مراجعة وتوثيق مخرجات محضر الاجتماع',
          priority: 'high',
          time: '12:00',
          selected: true,
        });
      }

      setAnalysis({
        summary: `تم تحليل الاجتماع واستخراج ${decisions.length} قرارات رئيسية و ${actionItems.length} مهام تنفيذية موجهة لفريقك.`,
        decisions: decisions.length > 0 ? decisions : ['تم استعراض خطة العمل والتوافق على جدول المتابعة.'],
        actionItems,
      });

      setIsAnalyzing(false);
    }, 600);
  };

  const handleToggleSelect = (id: string) => {
    if (!analysis) return;
    setAnalysis({
      ...analysis,
      actionItems: analysis.actionItems.map((item) =>
        item.id === id ? { ...item, selected: !item.selected } : item
      ),
    });
  };

  const handleImportTasks = () => {
    if (!analysis) return;
    const selected = analysis.actionItems.filter((i) => i.selected);
    if (selected.length === 0) return;

    const newTasks: Task[] = selected.map((item) => ({
      id: `task-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      title: item.title,
      time: item.time,
      date: 'اليوم',
      priority: item.priority,
      category: 'meeting',
      completed: false,
      estimatedMinutes: 30,
    }));

    onAddTasks(newTasks);
    playTaskCompleteSound();
    confetti({
      particleCount: 60,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#38BDF8', '#E0F2FE', '#0284C7'],
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
      <div className="marble-card border border-[#38BDF8]/35 rounded-3xl p-6 w-full max-w-lg text-right relative shadow-2xl max-h-[90vh] flex flex-col">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 left-4 text-slate-400 hover:text-[#7DD3FC] p-1.5 rounded-xl hover:bg-[#1E293B] cursor-pointer transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-2.5 mb-1">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-[#0284C7] via-[#38BDF8] to-[#E0F2FE] text-[#050814] flex items-center justify-center font-bold">
            <FileText className="w-4 h-4 stroke-[2.2]" />
          </div>
          <div>
            <h3 className="text-base font-bold text-[#F8FAFC]">محوّل الاجتماعات التنفيذي</h3>
            <p className="text-xs text-slate-400">
              الصق مسودة الاجتماع أو تحدث، وسيقوم المدير باستخراج المهام والقرارات تلقائياً
            </p>
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto space-y-4 my-3 pr-1 pl-1">
          {!analysis ? (
            <div className="space-y-3">
              <div className="relative">
                <textarea
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="الصق هنا ملاحظات الاجتماع، أو اضغط على الميكروفون للتحدث والإملاء..."
                  rows={7}
                  className="w-full marble-card border border-[#38BDF8]/25 rounded-2xl p-3.5 text-xs text-[#F8FAFC] placeholder:text-slate-500 focus:outline-none focus:border-[#38BDF8] leading-relaxed resize-none"
                />

                {/* Mic Floating Button */}
                {isSupported && (
                  <button
                    onClick={isListening ? stopListening : startListening}
                    type="button"
                    className={`absolute bottom-3 left-3 p-2 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 text-xs font-bold ${
                      isListening
                        ? 'bg-rose-600 text-white shadow-lg'
                        : 'bg-[#1E293B] text-slate-300 border border-[#38BDF8]/25'
                    }`}
                    title={isListening ? 'إيقاف التسجيل' : 'تحدث الآن'}
                  >
                    {isListening ? (
                      <>
                        <MicOff className="w-4 h-4" />
                        <span className="text-[10px]">جارِ الاستماع...</span>
                      </>
                    ) : (
                      <>
                        <Mic className="w-4 h-4 text-[#38BDF8]" />
                        <span className="text-[10px]">إملاء صوتي</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              {micError && (
                <p className="text-[11px] text-rose-400 bg-rose-950/40 p-2 rounded-xl border border-rose-500/30">
                  {micError}
                </p>
              )}

              <div className="flex items-center justify-between">
                <button
                  onClick={handleSampleText}
                  className="text-xs text-[#7DD3FC] hover:text-[#BAE6FD] font-semibold underline underline-offset-4 cursor-pointer"
                >
                  تجربة نموذج اجتماع جاهز
                </button>
                <span className="text-[11px] text-slate-500">
                  {inputText.trim() ? `${inputText.trim().split('\n').length} أسطر` : ''}
                </span>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Summary Banner */}
              <div className="bg-[#0F172A] border border-[#38BDF8]/30 rounded-2xl p-3 text-xs text-[#7DD3FC]">
                <span className="font-bold block mb-0.5">📌 التقرير التنفيذي:</span>
                {analysis.summary}
              </div>

              {/* Decisions Section */}
              {analysis.decisions.length > 0 && (
                <div className="marble-card rounded-2xl p-3.5 border border-[#38BDF8]/20">
                  <h4 className="text-xs font-bold text-slate-200 mb-2 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-[#38BDF8]" />
                    <span>القرارات المتفق عليها:</span>
                  </h4>
                  <ul className="space-y-1.5 text-xs text-slate-300">
                    {analysis.decisions.map((dec, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-[#38BDF8] mt-0.5">•</span>
                        <span>{dec}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Extracted Action Items */}
              <div>
                <h4 className="text-xs font-bold text-slate-200 mb-2 flex items-center justify-between">
                  <span>المهام التنفيذية المستخرجة ({analysis.actionItems.length}):</span>
                  <span className="text-[10px] text-slate-400 font-normal">
                    حدد المهام التي ترغب بجدولتها
                  </span>
                </h4>

                <div className="space-y-2 max-h-56 overflow-y-auto">
                  {analysis.actionItems.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => handleToggleSelect(item.id)}
                      className={`p-3 rounded-xl border flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                        item.selected
                          ? 'border-[#38BDF8]/60 bg-[#16161A] text-[#F8FAFC]'
                          : 'marble-card text-slate-500'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`w-5 h-5 rounded-lg border flex items-center justify-center transition-colors ${
                            item.selected
                              ? 'btn-gold'
                              : 'border-slate-700 bg-[#050814]'
                          }`}
                        >
                          {item.selected && <Check className="w-3.5 h-3.5 stroke-[3] text-[#050814]" />}
                        </div>
                        <div>
                          <p className={`text-xs font-medium leading-snug ${item.selected ? 'text-[#F8FAFC]' : 'text-slate-500 line-through'}`}>
                            {item.title}
                          </p>
                          <span className="text-[10px] text-slate-400">
                            الوقت المقترح: {item.time}
                          </span>
                        </div>
                      </div>

                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase shrink-0 ${
                          item.priority === 'urgent'
                            ? 'bg-rose-950/40 text-rose-300 border border-rose-500/30'
                            : 'bg-[#38BDF8]/15 text-[#7DD3FC] border border-[#38BDF8]/30'
                        }`}
                      >
                        {item.priority === 'urgent' ? 'عاجل' : 'مهم'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between gap-3">
          {!analysis ? (
            <button
              onClick={analyzeNotes}
              disabled={!inputText.trim() || isAnalyzing}
              className={`w-full py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                inputText.trim() && !isAnalyzing
                  ? 'btn-gold'
                  : 'marble-card text-slate-500 cursor-not-allowed'
              }`}
            >
              <span>{isAnalyzing ? 'جارِ التحليل واستخراج المهام...' : 'استخراج المهام والقرارات'}</span>
            </button>
          ) : (
            <div className="flex items-center gap-2 w-full">
              <button
                onClick={() => setAnalysis(null)}
                className="py-2.5 px-4 rounded-xl text-xs font-semibold marble-card text-slate-300 hover:text-[#7DD3FC] transition-colors cursor-pointer"
              >
                تعديل الملاحظات
              </button>
              <button
                onClick={handleImportTasks}
                className="flex-1 py-2.5 rounded-xl text-xs font-bold btn-gold flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                <span>إضافة المهام المحددة لجدولي</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
