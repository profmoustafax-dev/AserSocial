import React, {useEffect} from 'react';
import {Link, useNavigate} from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  FilePenLine,
  Lock,
  Sparkles,
} from 'lucide-react';
import {APP_META} from '../data/curriculumIndex';
import {OfflineAudioCard} from '../components/OfflineAudioCard';
import {computeDaysUntilExam} from '../lib/grading';
import {
  computeSecuredMarks,
  getTopTwoHomeMissions,
  useAserStore,
} from '../store/useAserStore';

const IF_THEN_CUES = [
  'بعد المغرب — مهمة واحدة (٢٠ دقيقة)',
  'بعد العشاء — خريطة + سؤالين مقالي',
  'بعد المدرسة مباشرة — ١٥ دقيقة تركيز',
  'قبل النوم — مراجعة صوتية واحدة',
];

export const CockpitHome: React.FC = () => {
  const navigate = useNavigate();
  const progressByArchetype = useAserStore((s) => s.progressByArchetype);
  const sealedResults = useAserStore((s) => s.sealedResults);
  const rescueCheckpoint = useAserStore((s) => s.rescueCheckpoint);
  const ifThenCue = useAserStore((s) => s.ifThenCue);
  const setIfThenCue = useAserStore((s) => s.setIfThenCue);
  const paperPracticeDates = useAserStore((s) => s.paperPracticeDates);
  const markPaperPracticeToday = useAserStore((s) => s.markPaperPracticeToday);
  const setScreenContext = useAserStore((s) => s.setScreenContext);
  const setMyPlanOpen = useAserStore((s) => s.setMyPlanOpen);

  useEffect(() => {
    setScreenContext({
      currentScreen: 'Exam Cockpit Home',
      currentArchetypeId: null,
      currentArchetypeTitle: 'الشاشة الرئيسية — متتبع الدرجات وأعلى مهمتين',
      currentAudioScript:
        'دي شاشة Exam Cockpit الرئيسية. فوق فيها عداد الدرجات المضمونة من ٢٠ درجة (١٠ جغرافيا و١٠ تاريخ)، وتحتها أعلى مهمتين يجيبوا درجات في أسرع وقت.',
      visibleControls: [
        'Ask Tutor',
        'My Plan',
        'Start Mission',
        'Full Library',
        'Scaffolded Mock',
        'Sealed Mirror Exams',
      ],
      isSealedExam: false,
    });
  }, [setScreenContext]);

  const marks = computeSecuredMarks(progressByArchetype);
  const topTwo = getTopTwoHomeMissions(progressByArchetype);
  const daysLeft = computeDaysUntilExam();
  const todayStr = new Date().toISOString().slice(0, 10);
  const didPaperToday = paperPracticeDates.includes(todayStr);

  const sealedCount = Object.keys(sealedResults).length;
  const bestSealed = Object.values(sealedResults).reduce(
    (best, r) => (r.totalEarned > best ? r.totalEarned : best),
    0,
  );

  return (
    <div className="max-w-5xl mx-auto px-4 py-5 space-y-6">
      {/* Resume Checkpoint Banner if returning from 90s Tool Unlock */}
      {rescueCheckpoint && (
        <div className="rounded-xl bg-sky-950/50 border border-sky-500/50 p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm text-sky-100" dir="rtl">
            عندك خطوة مفتوحة في <span className="font-bold">{rescueCheckpoint.archetypeId}</span> جاهزة تكملها من مكان ما وقفت.
          </div>
          <Link
            to={rescueCheckpoint.returnPath}
            className="px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold min-h-[40px] inline-flex items-center gap-1.5"
          >
            <span>Resume Step</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}

      {/* HERO: MARK-RESCUE TRACKER */}
      <section className="rounded-2xl bg-slate-800/80 border border-slate-700/80 p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <span className="text-sky-400 font-semibold">Prep 3 Certificate · Term 1</span>
              <span>·</span>
              <span className="font-mono-num">{APP_META.examLabelEn}</span>
              <span>·</span>
              <span className="text-amber-300 font-mono-num font-semibold">{daysLeft} Days Left</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-50 tracking-tight" dir="rtl">
              الدراسات الاجتماعية — خطة تأمين الـ ٢٠ درجة
            </h1>
            <p className="text-sm text-slate-300" dir="rtl">
              بص يا آسر، تركيزنا على الـ ٧٠٪ المقالي والخريطة الصماء من النماذج الرسمية — اختار مهمة واحدة من الاتنين تحت وابدأ.
            </p>
          </div>

          <div className="shrink-0 bg-slate-900/90 border border-slate-700 rounded-xl p-4 min-w-[220px]">
            <div className="text-xs text-slate-400 font-medium">Secured Certificate Marks</div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-3xl font-extrabold font-mono-num text-emerald-400">
                {marks.totalSecured}
              </span>
              <span className="text-base font-mono-num text-slate-400">/ {marks.totalMax}</span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 text-xs border-t border-slate-800 pt-2.5">
              <div>
                <div className="text-slate-400">Geography</div>
                <div className="font-mono-num font-bold text-sky-300">
                  {marks.geoSecured} / {marks.geoTotal}
                </div>
              </div>
              <div>
                <div className="text-slate-400">History</div>
                <div className="font-mono-num font-bold text-emerald-300">
                  {marks.histSecured} / {marks.histTotal}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Clean Progress Bar */}
        <div className="mt-5">
          <div className="h-2 rounded-full bg-slate-900 overflow-hidden">
            <div
              className="h-full bg-emerald-500 transition-all duration-300"
              style={{width: `${Math.min(100, (marks.totalSecured / marks.totalMax) * 100)}%`}}
            />
          </div>
        </div>
      </section>

      {/* ANTI-OVERLOAD HOME RULE: AT MOST 2 HIGH-ROI TACTICAL MISSIONS */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-100">Top 2 High-ROI Missions</h2>
            <p className="text-xs text-slate-400">
              Ranked by Marks Recoverable / Hour · 15–20 min each
            </p>
          </div>
          <button
            type="button"
            onClick={() => setMyPlanOpen(true)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-300 hover:text-sky-200 px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 min-h-[40px]"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Full Daily Plan</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {topTwo.map(({arch, progress, roi}) => {
            const pct = Math.round((progress?.securedRatio || 0) * 100);
            const isGeo = arch.branch === 'geography';
            return (
              <div
                key={arch.id}
                className="rounded-xl bg-slate-800/80 border border-slate-700/80 hover:border-sky-500/60 p-4 flex flex-col justify-between gap-4 transition-colors"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className={`font-bold ${isGeo ? 'text-sky-400' : 'text-emerald-400'}`}>
                      {isGeo ? 'Geography' : 'History'} · {arch.id}
                    </span>
                    <span className="font-mono-num text-amber-300 font-semibold">
                      +{arch.examMarksWeight} Marks · ROI {roi}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-slate-50 leading-snug" dir="rtl">
                    {arch.titleAr}
                  </h3>
                  <p className="text-xs text-slate-300 leading-relaxed" dir="rtl">
                    {arch.subtitleAr}
                  </p>

                  <div className="flex items-center gap-2 text-[11px] text-slate-400 pt-1">
                    <span dir="rtl">{arch.sourceModels}</span>
                    <span>·</span>
                    <span className="font-mono-num">Secured {pct}%</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => navigate(`/archetype/${arch.id}`)}
                  className="w-full py-3 px-4 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm min-h-[48px] inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <span>Start Mission</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* SECONDARY NAVIGATION MODULES */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Link
          to="/library"
          className="rounded-xl bg-slate-800/70 hover:bg-slate-800 border border-slate-700/80 p-4 flex flex-col justify-between gap-3 transition-colors"
        >
          <div className="flex items-center justify-between">
            <BookOpen className="w-5 h-5 text-sky-400" />
            <span className="text-xs font-mono-num text-slate-400">16 Lessons · 5 Rescues</span>
          </div>
          <div>
            <div className="text-sm font-bold text-slate-100">Curriculum Library</div>
            <div className="text-xs text-slate-400 mt-0.5" dir="rtl">
              كل دروس الجغرافيا والتاريخ وأدوات الإنقاذ السريعة
            </div>
          </div>
        </Link>

        <Link
          to="/mock"
          className="rounded-xl bg-slate-800/70 hover:bg-slate-800 border border-slate-700/80 p-4 flex flex-col justify-between gap-3 transition-colors"
        >
          <div className="flex items-center justify-between">
            <ClipboardCheck className="w-5 h-5 text-amber-400" />
            <span className="text-xs font-mono-num text-slate-400">Models 1–10</span>
          </div>
          <div>
            <div className="text-sm font-bold text-slate-100">Scaffolded Mock</div>
            <div className="text-xs text-slate-400 mt-0.5" dir="rtl">
              اختبار تدريبي مساعَد بتلميحات مقنّنة وإدخال صوتي
            </div>
          </div>
        </Link>

        <Link
          to="/mirror"
          className="rounded-xl bg-slate-800/70 hover:bg-slate-800 border border-slate-700/80 p-4 flex flex-col justify-between gap-3 transition-colors"
        >
          <div className="flex items-center justify-between">
            <Lock className="w-5 h-5 text-emerald-400" />
            <span className="text-xs font-mono-num text-slate-400">
              {sealedCount > 0 ? `Best ${bestSealed}/20` : 'Models 11–13'}
            </span>
          </div>
          <div>
            <div className="text-sm font-bold text-slate-100">Sealed Mirror Exams</div>
            <div className="text-xs text-slate-400 mt-0.5" dir="rtl">
              ٣ نماذج رسمية مغلقة (٢٠ درجة · ١٢٠ دقيقة) + تحليل العائد
            </div>
          </div>
        </Link>
      </section>

      {/* PAPER READINESS & IF-THEN PLAN */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl bg-slate-800/60 border border-slate-700/70 p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-200">
            <FilePenLine className="w-4 h-4 text-sky-400" />
            <span>Daily Booklet Handwriting Check</span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed" dir="rtl">
            اكتب إجابة سؤال مقالي واحد النهاردة في كراسة خارجية وقارنها بنموذج الوزارة عشان إيدك تفضل سريعة في لجنة الشهادة.
          </p>
          <button
            type="button"
            onClick={markPaperPracticeToday}
            disabled={didPaperToday}
            className={`px-4 py-2.5 rounded-lg text-xs font-bold min-h-[44px] inline-flex items-center gap-2 transition-colors ${
              didPaperToday
                ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-500/40'
                : 'bg-slate-900 hover:bg-slate-700 text-slate-100 border border-slate-700'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{didPaperToday ? 'Completed Today' : 'Mark Today’s Paper Drill Done'}</span>
          </button>
        </div>

        <div className="rounded-xl bg-slate-800/60 border border-slate-700/70 p-4 space-y-3">
          <div className="flex items-center justify-between text-xs font-bold text-slate-200">
            <span className="inline-flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-emerald-400" />
              <span>If-Then Session Cue</span>
            </span>
            <Compass className="w-4 h-4 text-slate-500" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2" dir="rtl">
            {IF_THEN_CUES.map((cue) => (
              <button
                key={cue}
                type="button"
                onClick={() => setIfThenCue(cue)}
                className={`px-3 py-2 rounded-lg text-right text-xs font-medium min-h-[42px] border transition-colors ${
                  ifThenCue === cue
                    ? 'bg-sky-500/15 border-sky-400 text-sky-200'
                    : 'bg-slate-900/80 border-slate-700/80 text-slate-300 hover:border-slate-500'
                }`}
              >
                {cue}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Permanent IndexedDB Offline Audio Download for iPhone / PWA */}
      <OfflineAudioCard />
    </div>
  );
};
