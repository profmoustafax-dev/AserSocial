import React, {useState} from 'react';
import {Loader2, Lock, MessageSquareText, Send, Volume2, X} from 'lucide-react';
import {apiUrl} from '../lib/apiConfig';
import {audioEngine} from '../lib/audioEngine';
import {getArchetypeById} from '../data/curriculumIndex';
import {useAserStore} from '../store/useAserStore';
import {VoiceInputButton} from './VoiceInputButton';

interface ChatTurn {
  id: string;
  role: 'user' | 'assistant';
  textAr: string;
}

const NORMAL_CHIPS = [
  'احكيلي القصة/السبب بطريقة أسهل',
  'الزرار ده بيعمل إيه؟',
  'إيه اللخبطة اللي بتيجي في الامتحان هنا؟',
];

const SEALED_UI_CHIPS = [
  'الزرار ده بيعمل إيه؟',
  'إزاي أكبّر الخريطة أو أسلّم الامتحان؟',
];

function isUiControlQuestion(q: string): boolean {
  return /زرار|زر|تسليم|أسلم|أكبر|كبر|خريطة|شاشة|فلتر|وقت|تايمر|button|zoom|submit|timer/i.test(q);
}

function buildOfflineTutorReply(
  question: string,
  screen: ReturnType<typeof useAserStore.getState>['screenContext'],
): string {
  if (screen.isSealedExam) {
    if (!isUiControlQuestion(question)) {
      return 'بص يا آسر، إحنا دلوقتي جوه امتحان المرآة المغلق — مقدرش أحل أو أشرح أسئلة الامتحان عشان درجتك تطلع حقيقية ١٠٠٪. اسألني بس عن أي زرار في الشاشة، وبعد ما تسلّم الامتحان هنشرح كل غلطة بالتفصيل.';
    }
    return `الأزرار اللي قدامك في الامتحان المغلق: زرار Zoom فوق الخريطة بيكبّرها من غير ما يغطي الأرقام، وتقدر تفلتر بين All و Geography و History، ولما تخلص اضغط Submit Exam فوق أو تحت وهيظهرلك تأكيد التسليم وبعده جدول أسرع درجات ترفع مجموعك.`;
  }

  if (isUiControlQuestion(question)) {
    return `بص يا آسر، في شاشة (${screen.currentScreen}) الأزرار المتاحة قدامك هي: ${screen.visibleControls.join(' · ')}. زرار Zoom بيكبّر السبورة، وListen بيشغّل شرح الأخ الكبير بسرعة ١.١٥×، وAsk Tutor وMy Plan ثابتين معاك في كل شاشة.`;
  }

  const arch = screen.currentArchetypeId ? getArchetypeById(screen.currentArchetypeId) : undefined;
  if (arch) {
    if (question.includes('لخبطة') || question.includes('فخ')) {
      return `خلي بالك يا آسر من أشهر فخ في (${arch.titleAr}): ${arch.trapBoxAr} — احفظ الفرق ده كويس وهتقفل السؤال في ثانية.`;
    }
    return `خليني أقولهالك ببساطة يا آسر من زاوية تانية: في درس «${arch.titleAr}» افتكر الخلاصة دي: ${arch.subtitleAr}. والفخ اللي لازم تاخد بالك منه دايماً: ${arch.trapBoxAr}. لو لسه واقف في حتة محددة اكتب اسمها بالضبط.`;
  }

  return 'بص يا آسر، اختار أي درس من الشاشة الرئيسية أو المكتبة وافتح السبورة والصوت، ولو في أي سبب تاريخي أو نقطة على الخريطة عايزها بمثال أبسط اكتبها هنا وهبسطهالك فوراً.';
}

export const AskTutorDrawer: React.FC = () => {
  const open = useAserStore((s) => s.askTutorOpen);
  const setOpen = useAserStore((s) => s.setAskTutorOpen);
  const screenContext = useAserStore((s) => s.screenContext);

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [turns, setTurns] = useState<ChatTurn[]>([]);

  if (!open) return null;

  const sendQuestion = async (rawQ: string) => {
    const q = rawQ.trim();
    if (!q || loading) return;

    const userTurn: ChatTurn = {id: `u-${Date.now()}`, role: 'user', textAr: q};
    setTurns((prev) => [...prev, userTurn]);
    setInput('');

    // Local Hermetic Guard in Layer 4 Sealed Mirror
    if (screenContext.isSealedExam && !isUiControlQuestion(q)) {
      setTurns((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          textAr: buildOfflineTutorReply(q, screenContext),
        },
      ]);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(apiUrl('/api/coach'), {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          requestKind: 'ask_tutor',
          subjectId: 'social-prep3',
          studentAlias: 'Aser',
          currentScreen: screenContext.currentScreen,
          currentArchetypeId: screenContext.currentArchetypeId,
          currentArchetypeTitle: screenContext.currentArchetypeTitle,
          currentAudioScript: screenContext.currentAudioScript,
          visibleControls: screenContext.visibleControls,
          isSealedExam: screenContext.isSealedExam,
          question: q,
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as {answerAr?: string; reply?: string};
      const replyText = (data.answerAr || data.reply || '').trim();
      setTurns((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          textAr: replyText || buildOfflineTutorReply(q, screenContext),
        },
      ]);
    } catch {
      setTurns((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          textAr: buildOfflineTutorReply(q, screenContext),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const chips = screenContext.isSealedExam ? SEALED_UI_CHIPS : NORMAL_CHIPS;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex justify-end" role="dialog" aria-modal="true" aria-label="Ask Tutor">
      <div className="w-full max-w-md bg-[#0F172A] border-l border-slate-700/80 h-full flex flex-col">
        {/* Drawer Header */}
        <div className="px-4 py-3.5 border-b border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {screenContext.isSealedExam ? (
              <Lock className="w-4 h-4 text-amber-400 shrink-0" />
            ) : (
              <MessageSquareText className="w-4 h-4 text-sky-400 shrink-0" />
            )}
            <div className="min-w-0">
              <div className="text-sm font-bold text-slate-100">
                Ask Tutor {screenContext.isSealedExam ? '(UI Help Only)' : ''}
              </div>
              <div className="text-[11px] text-slate-400 truncate" dir="rtl">
                {screenContext.currentArchetypeTitle || screenContext.currentScreen}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 min-h-[40px] min-w-[40px] flex items-center justify-center"
            aria-label="Close Ask Tutor"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sealed Mode Notice */}
        {screenContext.isSealedExam && (
          <div className="mx-4 mt-3 rounded-lg bg-amber-950/40 border border-amber-500/45 px-3 py-2 text-xs text-amber-200" dir="rtl">
            وضع الامتحان المغلق شغّال: بجاوب بس على أسئلة الأزرار وطريقة استخدام الشاشة — ممنوع شرح أو حل أي سؤال من الورقة.
          </div>
        )}

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3" dir="rtl">
          {turns.length === 0 && (
            <div className="rounded-xl bg-slate-800/70 border border-slate-700/70 p-3.5 text-sm text-slate-200 leading-relaxed">
              {screenContext.isSealedExam
                ? 'أهلاً يا آسر — لو في أي زرار مش واضح في ورقة الامتحان اسألني عليه هنا فوراً.'
                : 'أهلاً يا آسر — أي حتة ما فهمتهاش من السبورة أو الشرح الصوتي، أو أي زرار عايز تعرف بيعمل إيه، اسألني هنا وهشرحهالك بطريقة تانية أبسط.'}
            </div>
          )}

          {turns.map((t) => (
            <div
              key={t.id}
              className={`rounded-xl p-3 text-sm leading-relaxed ${
                t.role === 'user'
                  ? 'bg-sky-500/20 border border-sky-500/40 text-sky-50 mr-6'
                  : 'bg-slate-800/90 border border-slate-700 text-slate-100 ml-4 space-y-2'
              }`}
            >
              <p className="whitespace-pre-line">{t.textAr}</p>
              {t.role === 'assistant' && !screenContext.isSealedExam && (
                <div className="pt-1 flex justify-end" dir="ltr">
                  <button
                    type="button"
                    onClick={() => audioEngine.playScript(`tutor-${t.id}`, t.textAr, 'ar-EG-male')}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-700 text-sky-300 border border-slate-700 text-xs font-semibold min-h-[34px]"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Listen</span>
                  </button>
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className="inline-flex items-center gap-2 text-xs text-sky-300 bg-slate-800/80 px-3 py-2 rounded-lg">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>بجهّزلك الشرح بطريقة أسهل...</span>
            </div>
          )}
        </div>

        {/* Quick Cairo Chips + Input */}
        <div className="p-3 border-t border-slate-800 space-y-2.5 bg-slate-900/70">
          <div className="flex flex-wrap gap-1.5" dir="rtl">
            {chips.map((c) => (
              <button
                key={c}
                type="button"
                disabled={loading}
                onClick={() => sendQuestion(c)}
                className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] text-sky-300 font-semibold min-h-[34px]"
              >
                {c}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendQuestion(input);
            }}
            className="flex items-center gap-2"
          >
            {!screenContext.isSealedExam && (
              <VoiceInputButton
                label=""
                promptHint={screenContext.currentArchetypeTitle || 'دراسات اجتماعية'}
                onTranscript={(text) => setInput((prev) => (prev ? `${prev} ${text}` : text))}
              />
            )}
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              dir="rtl"
              placeholder={
                screenContext.isSealedExam
                  ? 'اسأل عن أي زرار في الشاشة...'
                  : 'اسألني بالعربي عن أي نقطة أو زرار...'
              }
              className="flex-1 rounded-lg bg-slate-900 border border-slate-700 focus:border-sky-400 focus:outline-none px-3 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 min-h-[44px]"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="p-2.5 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:opacity-40 text-slate-950 min-h-[44px] min-w-[44px] flex items-center justify-center shrink-0"
              aria-label="Send question"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
