import React, {useEffect, useMemo, useState} from 'react';
import {Link, useNavigate, useParams} from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Lock,
  RotateCcw,
  TrendingUp,
  Wrench,
} from 'lucide-react';
import {getSealedMirrorById} from '../data/curriculumIndex';
import {deterministicShuffle, gradeSealedMirrorExam, type SealedMirrorGradeResult} from '../lib/grading';
import {ZoomableWhiteboard} from '../components/whiteboards/ZoomableWhiteboard';
import {useAserStore} from '../store/useAserStore';

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const SealedMirrorExamPage: React.FC = () => {
  const {modelId} = useParams<{modelId: string}>();
  const navigate = useNavigate();
  const model = modelId ? getSealedMirrorById(modelId) : undefined;

  const recordSealedResult = useAserStore((s) => s.recordSealedResult);
  const setScreenContext = useAserStore((s) => s.setScreenContext);

  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [secondsLeft, setSecondsLeft] = useState<number>(120 * 60);
  const [confirmSubmit, setConfirmSubmit] = useState<boolean>(false);
  const [result, setResult] = useState<SealedMirrorGradeResult | null>(null);
  const [activeTab, setActiveTab] = useState<'all' | 'geography' | 'history'>('all');

  useEffect(() => {
    setAnswers({});
    setSecondsLeft(120 * 60);
    setConfirmSubmit(false);
    setResult(null);
    setActiveTab('all');
  }, [modelId]);

  // Hermetic Exam Guard context for Ask Tutor
  useEffect(() => {
    if (!model) return;
    setScreenContext({
      currentScreen: result ? `ROI Debrief — Model ${model.modelNumber}` : `Sealed Mirror Exam — Model ${model.modelNumber}`,
      currentArchetypeId: null,
      currentArchetypeTitle: model.titleAr,
      currentAudioScript: null,
      visibleControls: result
        ? ['ROI Debrief Table', 'Study Weakest Lesson', '90s Rescue', 'Review Answer Key', 'Retake Exam']
        : ['Zoom Blank Map', 'All / Geography / History Filter', 'Submit Exam Paper', 'Ask Tutor (UI Help Only)'],
      isSealedExam: !result,
    });
    return () => {
      setScreenContext({isSealedExam: false});
    };
  }, [model, result, setScreenContext]);

  // 120-minute exam countdown
  useEffect(() => {
    if (result) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [result]);

  const answeredCount = useMemo(() => {
    if (!model) return 0;
    return model.questions.filter((q) => (answers[q.qNum] || '').trim().length > 0).length;
  }, [model, answers]);

  // Deterministically shuffle MCQ / map-mcq choices per question to eliminate index-0 answer bias
  const shuffledChoicesByQNum = useMemo(() => {
    const map: Record<number, string[]> = {};
    if (!model) return map;
    for (const q of model.questions) {
      if (q.choices && q.choices.length > 1) {
        map[q.qNum] = deterministicShuffle(q.choices, `${model.id}-Q${q.qNum}`);
      }
    }
    return map;
  }, [model]);

  if (!model) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-10 text-center space-y-4">
        <p className="text-slate-300">Sealed Mirror Model not found.</p>
        <Link to="/mirror" className="text-sky-400 underline text-sm">
          Back to Sealed Mirrors
        </Link>
      </div>
    );
  }

  const handleGradeAndFinish = () => {
    const graded = gradeSealedMirrorExam(model, answers);
    setResult(graded);
    setConfirmSubmit(false);
    recordSealedResult(graded);
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  // RESULT & ROI DEBRIEF VIEW
  if (result) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-5 space-y-6">
        <div className="flex items-center justify-between gap-2">
          <Link to="/mirror" className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-sky-300">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>All Sealed Mirrors</span>
          </Link>
          <span className="text-xs font-mono-num text-slate-400">
            Official Blueprint Score · Model {model.modelNumber}
          </span>
        </div>

        {/* Score Summary Card */}
        <section className="rounded-2xl bg-slate-800/85 border border-slate-700 p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div dir="rtl">
              <div className="text-xs text-sky-400 font-bold mb-1">
                نتيجة امتحان المرآة المغلق — {model.titleAr}
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-50 font-mono-num" dir="ltr">
                {result.totalEarned} / {result.totalMax}{' '}
                <span className="text-lg text-slate-400">({result.percent}%)</span>
              </h1>
              <p className="text-xs text-slate-300 mt-1">
                الدرجة دي قياس واقعي لمستواك النهاردة على النموذج الرسمي — بص تحت على جدول أسرع درجات تعوّضها.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 shrink-0">
              <div className="rounded-xl bg-slate-900 border border-slate-700 px-4 py-3 text-center">
                <div className="text-[11px] text-slate-400">Geography</div>
                <div className="text-lg font-mono-num font-bold text-sky-300">
                  {result.geoEarned} / {result.geoMax}
                </div>
              </div>
              <div className="rounded-xl bg-slate-900 border border-slate-700 px-4 py-3 text-center">
                <div className="text-[11px] text-slate-400">History</div>
                <div className="text-lg font-mono-num font-bold text-emerald-300">
                  {result.histEarned} / {result.histMax}
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 border-t border-slate-700/70 pt-3">
            <span>
              Answered: <strong className="font-mono-num text-slate-200">{result.answeredCount}</strong> /{' '}
              {result.totalQuestions}
            </span>
            <button
              type="button"
              onClick={() => {
                setAnswers({});
                setResult(null);
                setSecondsLeft(120 * 60);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold min-h-[40px]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Retake Model {model.modelNumber}</span>
            </button>
          </div>
        </section>

        {/* ROI DEBRIEF TABLE (Marks Recoverable / Hour) */}
        <section className="rounded-xl bg-slate-800/80 border border-slate-700/80 p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-amber-400" />
                <span>ROI Debrief — Marks Recoverable / Hour</span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5" dir="rtl">
                مرتّب من أسرع درس يرفع مجموعك دلوقتي — اضغط Study أو 90s Rescue لأول سطرين فوراً.
              </p>
            </div>
          </div>

          {result.roiDebrief.length === 0 ? (
            <div className="rounded-lg bg-emerald-950/40 border border-emerald-500/40 p-4 text-sm text-emerald-200 flex items-center gap-2" dir="rtl">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
              <span>ممتاز يا آسر — قفّلت النموذج بالكامل بدون درجات ضايعة!</span>
            </div>
          ) : (
            <div className="space-y-2.5">
              {result.roiDebrief.map((row, i) => (
                <div
                  key={row.archetypeId}
                  className="rounded-lg bg-slate-900/90 border border-slate-700/80 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono-num font-bold text-amber-300">#{i + 1}</span>
                      <span className="font-mono-num font-bold text-sky-400">{row.archetypeId}</span>
                      <span>·</span>
                      <span className="font-mono-num text-slate-300">
                        Lost {row.missedMarks} / {row.maxMarks}m
                      </span>
                      <span>·</span>
                      <span className="font-mono-num text-emerald-300">ROI {row.roiScore}</span>
                    </div>
                    <div className="text-sm font-bold text-slate-100 truncate" dir="rtl">
                      {row.titleAr}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => navigate(`/rescue/${row.rescueId}`)}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/40 text-xs font-bold min-h-[40px]"
                    >
                      <Wrench className="w-3.5 h-3.5" />
                      <span>90s Rescue</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate(`/archetype/${row.archetypeId}`)}
                      className="px-3.5 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold min-h-[40px]"
                    >
                      Study Lesson
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Detailed Model Answer Key */}
        <section className="space-y-3">
          <h2 className="text-sm font-bold text-slate-200">Per-Question Official Model Answer Review</h2>
          <div className="space-y-2.5">
            {model.questions.map((q) => {
              const qr = result.results.find((r) => r.qNum === q.qNum)!;
              return (
                <div
                  key={q.qNum}
                  className={`rounded-xl p-3.5 border space-y-2 ${
                    qr.isCorrect
                      ? 'bg-emerald-950/25 border-emerald-500/40'
                      : 'bg-slate-800/75 border-slate-700'
                  }`}
                  dir="rtl"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-slate-200">
                      س{q.qNum} ({q.branch === 'geography' ? 'جغرافيا' : 'تاريخ'})
                    </span>
                    <span
                      className={`font-mono-num font-bold ${
                        qr.isCorrect
                          ? 'text-emerald-400'
                          : qr.earnedMarks > 0
                            ? 'text-amber-300'
                            : 'text-slate-400'
                      }`}
                    >
                      {qr.earnedMarks} / {qr.maxMarks}
                    </span>
                  </div>
                  <div className="text-sm font-semibold text-slate-100">{q.promptAr}</div>
                  <div className="text-xs text-slate-400">
                    إجابتك:{' '}
                    <span className="text-slate-200">{qr.isBlank ? '— (فارغ)' : qr.userAnswer}</span>
                  </div>
                  <div className="text-xs text-emerald-300 bg-slate-900/80 rounded-lg p-2.5 border border-slate-800">
                    نموذج الوزارة: {q.modelAnswerAr}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    );
  }

  // HERMETIC SEALED EXAM VIEW
  const visibleQuestions = model.questions.filter(
    (q) => activeTab === 'all' || q.branch === activeTab,
  );

  return (
    <div className="max-w-4xl mx-auto px-4 py-4 space-y-4 pb-16">
      {/* Hermetic Header Bar */}
      <div className="rounded-xl bg-slate-800/90 border border-slate-700 p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-950/70 border border-emerald-500/40 text-emerald-300 text-xs font-bold">
            <Lock className="w-3.5 h-3.5" />
            <span>Sealed Exam · Model {model.modelNumber}</span>
          </span>
          <span className="text-xs text-slate-400 font-mono-num">
            {answeredCount}/{model.questions.length} Answered
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div className="inline-flex items-center gap-1.5 font-mono-num text-sm font-bold text-amber-300">
            <Clock className="w-4 h-4" />
            <span>{formatTimer(secondsLeft)}</span>
          </div>
          <button
            type="button"
            onClick={() => setConfirmSubmit(true)}
            className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs min-h-[40px]"
          >
            Submit Exam
          </button>
        </div>
      </div>

      {/* Inline Submit Confirmation (Zero window.confirm) */}
      {confirmSubmit && (
        <div className="rounded-xl bg-amber-950/50 border border-amber-500/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-amber-100" dir="rtl">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span>
              أجبت على <strong className="font-mono-num">{answeredCount}</strong> من{' '}
              <strong className="font-mono-num">{model.questions.length}</strong> سؤال. أي سؤال فاضي بيتحسب{' '}
              <strong className="font-mono-num">0</strong> درجة. متأكد إنك عايز تسلّم الورقة دلوقتي؟
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setConfirmSubmit(false)}
              className="px-3.5 py-2 rounded-lg bg-slate-800 text-slate-200 text-xs font-bold min-h-[42px]"
            >
              Keep Writing
            </button>
            <button
              type="button"
              onClick={handleGradeAndFinish}
              className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold min-h-[42px]"
            >
              Confirm Submit
            </button>
          </div>
        </div>
      )}

      {/* Hermetic Notice + Branch Filter */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs text-slate-400" dir="rtl">
          ورقة الشهادة الإعدادية الرسمية (٢٠ درجة · ١٠ جغرافيا + ١٠ تاريخ) — بدون تلميحات أو صوت.
        </div>
        <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-lg border border-slate-700/80">
          {(['all', 'geography', 'history'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setActiveTab(t)}
              className={`px-3 py-1.5 rounded-md text-xs font-bold min-h-[36px] ${
                activeTab === t ? 'bg-sky-500 text-slate-950' : 'text-slate-300'
              }`}
            >
              {t === 'all' ? 'All' : t === 'geography' ? 'Geography (10m)' : 'History (10m)'}
            </button>
          ))}
        </div>
      </div>

      {/* Blank Map for Questions 1-3 */}
      {activeTab !== 'history' && (
        <ZoomableWhiteboard
          visualId={model.mapVisualId}
          captionAr={model.mapCaptionAr}
          hideLabelsForExam
          compact
        />
      )}

      {/* Exam Questions List (100% Arabic Paper) */}
      <div className="space-y-3" dir="rtl">
        {visibleQuestions.map((q) => {
          const val = answers[q.qNum] || '';
          return (
            <div
              key={q.qNum}
              className="rounded-xl bg-slate-800/75 border border-slate-700/80 p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                <span className="font-bold text-sky-300">
                  سؤال {q.qNum} · {q.branch === 'geography' ? 'الجغرافيا' : 'التاريخ'}
                </span>
                <span className="font-mono-num text-slate-300" dir="ltr">
                  {q.marks} {q.marks === 1 ? 'Mark' : 'Marks'}
                </span>
              </div>

              <div className="text-sm sm:text-base font-bold text-slate-100 leading-relaxed">
                {q.promptAr}
              </div>

              {(q.format === 'mcq' || q.format === 'map-mcq') && q.choices ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(shuffledChoicesByQNum[q.qNum] ?? q.choices).map((ch) => {
                    const picked = val === ch;
                    return (
                      <button
                        key={ch}
                        type="button"
                        onClick={() => setAnswers((prev) => ({...prev, [q.qNum]: ch}))}
                        className={`min-h-[48px] px-3.5 py-2.5 rounded-lg border text-right text-sm font-semibold transition-colors ${
                          picked
                            ? 'bg-sky-500/20 border-sky-400 text-sky-100'
                            : 'bg-slate-900/85 border-slate-700 text-slate-200 hover:border-slate-500'
                        }`}
                      >
                        {ch}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <textarea
                  value={val}
                  onChange={(e) => setAnswers((prev) => ({...prev, [q.qNum]: e.target.value}))}
                  rows={2}
                  placeholder="اكتب إجابتك هنا بالعربية..."
                  className="w-full rounded-lg bg-slate-900 border border-slate-700 focus:border-sky-400 focus:outline-none px-3.5 py-2.5 text-base text-slate-100 placeholder:text-slate-500"
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Bottom Submit Action */}
      <div className="pt-2 flex justify-end">
        <button
          type="button"
          onClick={() => setConfirmSubmit(true)}
          className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm min-h-[50px]"
        >
          Finish & Grade Sealed Exam
        </button>
      </div>
    </div>
  );
};
