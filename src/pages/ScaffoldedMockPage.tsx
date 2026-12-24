import React, {useEffect, useState} from 'react';
import {Link, useNavigate} from 'react-router-dom';
import {ArrowLeft, CheckCircle2, ClipboardCheck} from 'lucide-react';
import {SCAFFOLDED_MOCK_ITEMS} from '../data/curriculumIndex';
import {PracticeWidget} from '../components/widgets/PracticeWidget';
import {useAserStore} from '../store/useAserStore';
import type {WiseFeedback} from '../types/curriculum';

export const ScaffoldedMockPage: React.FC = () => {
  const navigate = useNavigate();
  const setScreenContext = useAserStore((s) => s.setScreenContext);
  const recordPracticeResult = useAserStore((s) => s.recordPracticeResult);
  const setRescueCheckpoint = useAserStore((s) => s.setRescueCheckpoint);

  const [idx, setIdx] = useState(0);
  const [scores, setScores] = useState<Record<string, WiseFeedback>>({});

  useEffect(() => {
    setScreenContext({
      currentScreen: 'Scaffolded Mock (Layer 3)',
      currentArchetypeId: SCAFFOLDED_MOCK_ITEMS[idx]?.archetypeId || null,
      currentArchetypeTitle: 'الاختبار التجريبي المساعَد (النماذج ١–١٠)',
      currentAudioScript:
        'ده الاختبار التدريبي المساعَد من النماذج ١ لـ ١٠. تقدر تستخدم زرار Speak للرد بصوتك أو تفتح التلميح بخصم نص درجة. لما تخلصه خش على الامتحان المغلق.',
      visibleControls: ['Unlock Hint', 'Speak (Arabic STT)', 'Check Answer', 'Next Question', 'Ask Tutor', 'My Plan'],
      isSealedExam: false,
    });
  }, [idx, setScreenContext]);

  const current = SCAFFOLDED_MOCK_ITEMS[idx];
  const totalMax = SCAFFOLDED_MOCK_ITEMS.reduce((s, it) => s + it.marks, 0);
  const totalEarned = Object.values(scores).reduce((s, fb) => s + fb.earnedMarks, 0);
  const gradedCount = Object.keys(scores).length;

  const handleGraded = (fb: WiseFeedback, hintUsed: boolean) => {
    setScores((prev) => ({...prev, [current.id]: fb}));
    recordPracticeResult(current.archetypeId, current.id, current.variantLabel, fb, hintUsed);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link to="/" className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-sky-300">
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Exam Cockpit</span>
        </Link>
        <div className="text-xs text-slate-400 flex items-center gap-2">
          <span className="text-amber-300 font-semibold">Practice Estimate — Supported</span>
          <span>·</span>
          <span className="font-mono-num text-slate-200">
            {totalEarned} / {totalMax} Marks
          </span>
        </div>
      </div>

      <div className="rounded-xl bg-slate-800/80 border border-slate-700/80 p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-sm font-bold text-slate-100">
            <ClipboardCheck className="w-4 h-4 text-amber-400" />
            <span>Scaffolded Practice Mock (Models 1–10)</span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5" dir="rtl">
            أسئلة مختارة من النماذج ١–١٠ فقط مع تلميحات مقنّنة وإدخال صوتي (نماذج ١١–١٣ محجوزة للمرآة المغلقة).
          </p>
        </div>
        <div className="font-mono-num text-xs text-sky-300 font-bold">
          Question {idx + 1} / {SCAFFOLDED_MOCK_ITEMS.length}
        </div>
      </div>

      {/* Question Number Strip */}
      <div className="flex flex-wrap gap-1.5">
        {SCAFFOLDED_MOCK_ITEMS.map((item, i) => {
          const fb = scores[item.id];
          const isCurr = i === idx;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setIdx(i)}
              className={`min-w-[40px] min-h-[40px] rounded-lg text-xs font-mono-num font-bold border transition-colors ${
                isCurr
                  ? 'bg-sky-500 text-slate-950 border-sky-400'
                  : fb?.isFullCredit
                    ? 'bg-emerald-950/50 text-emerald-300 border-emerald-500/50'
                    : fb
                      ? 'bg-amber-950/50 text-amber-300 border-amber-500/50'
                      : 'bg-slate-800 text-slate-300 border-slate-700'
              }`}
            >
              {i + 1}
            </button>
          );
        })}
      </div>

      <PracticeWidget
        item={current}
        fadeLevel={1}
        allowHint
        allowVoice
        onGraded={handleGraded}
        onOpenRescue={(rescueId) => {
          setRescueCheckpoint({
            archetypeId: current.archetypeId,
            itemIndex: 0,
            returnPath: '/mock',
          });
          navigate(`/rescue/${rescueId}`);
        }}
        showNextButton={idx < SCAFFOLDED_MOCK_ITEMS.length - 1}
        nextLabel="Next Mock Question"
        onNext={() => setIdx((i) => Math.min(SCAFFOLDED_MOCK_ITEMS.length - 1, i + 1))}
      />

      {gradedCount === SCAFFOLDED_MOCK_ITEMS.length && (
        <div className="rounded-xl bg-emerald-950/40 border border-emerald-500/50 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-bold text-emerald-200" dir="rtl">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            <span>
              خلصت الاختبار التجريبي بدرجة {totalEarned} من {totalMax}! جاهز تدخل امتحان مرآة مغلق دلوقتي.
            </span>
          </div>
          <Link
            to="/mirror"
            className="px-5 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs min-h-[44px] inline-flex items-center"
          >
            Go to Sealed Mirrors
          </Link>
        </div>
      )}
    </div>
  );
};
