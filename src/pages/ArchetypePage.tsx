import React, {useEffect, useState} from 'react';
import {Link, useNavigate, useParams} from 'react-router-dom';
import {AlertTriangle, ArrowLeft, BookOpenCheck, CheckCircle2, ShieldAlert, Wrench} from 'lucide-react';
import {getArchetypeById} from '../data/curriculumIndex';
import {ZoomableWhiteboard} from '../components/whiteboards/ZoomableWhiteboard';
import {CairoAudioPlayer} from '../components/CairoAudioPlayer';
import {PracticeWidget} from '../components/widgets/PracticeWidget';
import {useAserStore} from '../store/useAserStore';
import type {WiseFeedback} from '../types/curriculum';

export const ArchetypePage: React.FC = () => {
  const {id} = useParams<{id: string}>();
  const navigate = useNavigate();
  const arch = id ? getArchetypeById(id) : undefined;

  const progress = useAserStore((s) => (id ? s.progressByArchetype[id] : undefined));
  const rescueCheckpoint = useAserStore((s) => s.rescueCheckpoint);
  const setRescueCheckpoint = useAserStore((s) => s.setRescueCheckpoint);
  const recordPracticeResult = useAserStore((s) => s.recordPracticeResult);
  const setScreenContext = useAserStore((s) => s.setScreenContext);

  const [activeTab, setActiveTab] = useState<'lesson' | 'practice'>('lesson');
  const [itemIndex, setItemIndex] = useState<number>(0);

  // Restore checkpoint automatically if returning from a 90s Tool Unlock for this archetype
  useEffect(() => {
    if (arch && rescueCheckpoint && rescueCheckpoint.archetypeId === arch.id) {
      setActiveTab('practice');
      setItemIndex(Math.min(rescueCheckpoint.itemIndex, arch.practiceItems.length - 1));
      setRescueCheckpoint(null);
    }
  }, [arch, rescueCheckpoint, setRescueCheckpoint]);

  useEffect(() => {
    if (!arch) return;
    setScreenContext({
      currentScreen: `Archetype ${arch.id}`,
      currentArchetypeId: arch.id,
      currentArchetypeTitle: arch.titleAr,
      currentAudioScript: arch.audioScriptAr,
      visibleControls: [
        'Briefing & Whiteboard',
        'Practice Loop',
        'Zoom Whiteboard',
        'Listen (Cairo Voice)',
        '90s Tool Unlock',
        'Ask Tutor',
        'My Plan',
      ],
      isSealedExam: false,
    });
  }, [arch, setScreenContext]);

  if (!arch) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-10 text-center space-y-4">
        <p className="text-slate-300">Lesson not found.</p>
        <Link to="/library" className="text-sky-400 underline text-sm">
          Back to Library
        </Link>
      </div>
    );
  }

  const currentItem = arch.practiceItems[itemIndex] || arch.practiceItems[0];
  const consecutiveMisses = progress?.consecutiveMisses || 0;
  const fadeLevel = progress?.fadeLevel ?? 2;
  const passedIds = progress?.passedItemIds || [];

  const handleGraded = (feedback: WiseFeedback, hintUsed: boolean) => {
    recordPracticeResult(arch.id, currentItem.id, currentItem.variantLabel, feedback, hintUsed);
  };

  const handleLaunchRescue = (rescueId: string) => {
    setRescueCheckpoint({
      archetypeId: arch.id,
      itemIndex,
      returnPath: `/archetype/${arch.id}`,
    });
    navigate(`/rescue/${rescueId}`);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-5 space-y-5">
      {/* Header */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            to="/library"
            className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-sky-300"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Library</span>
          </Link>
          <div className="text-xs text-slate-400 flex items-center gap-2">
            <span className="font-mono-num font-bold text-sky-400">{arch.id}</span>
            <span>·</span>
            <span className="font-mono-num">{arch.examMarksWeight} Marks</span>
            <span>·</span>
            <span dir="rtl">{arch.sourceModels}</span>
          </div>
        </div>

        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-50 leading-snug" dir="rtl">
          {arch.titleAr}
        </h1>
        <p className="text-sm text-slate-300" dir="rtl">
          {arch.subtitleAr}
        </p>
      </div>

      {/* Mode Switcher */}
      <div className="grid grid-cols-2 gap-2 bg-slate-900/90 p-1.5 rounded-xl border border-slate-700/80">
        <button
          type="button"
          onClick={() => setActiveTab('lesson')}
          className={`min-h-[46px] rounded-lg text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors ${
            activeTab === 'lesson'
              ? 'bg-sky-500 text-slate-950'
              : 'text-slate-300 hover:text-slate-100'
          }`}
        >
          <BookOpenCheck className="w-4 h-4" />
          <span>1. Whiteboard & Voice</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('practice')}
          className={`min-h-[46px] rounded-lg text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors ${
            activeTab === 'practice'
              ? 'bg-emerald-500 text-slate-950'
              : 'text-slate-300 hover:text-slate-100'
          }`}
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>
            2. Practice ({passedIds.length}/{arch.practiceItems.length})
          </span>
        </button>
      </div>

      {activeTab === 'lesson' ? (
        <div className="space-y-4">
          {/* Zoomable RTL Arabic Whiteboard */}
          <ZoomableWhiteboard
            visualId={arch.whiteboardId}
            captionAr={`السبورة البصرية — ${arch.titleAr}`}
          />

          {/* Uncapped Brisk Cairo Male Voice Player */}
          <CairoAudioPlayer
            cacheKey={`arch-${arch.id}`}
            scriptAr={arch.audioScriptAr}
            mode="ar-EG-male"
            titleAr={`شرح ${arch.id} بصوت الأخ الكبير (١.١٥×)`}
          />

          {/* Exam Trap Box (Red border highlight) */}
          <div
            className="rounded-xl bg-red-950/30 border border-red-500/45 p-4 space-y-1.5"
            dir="rtl"
          >
            <div className="flex items-center gap-2 text-xs font-bold text-red-300">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>فخ امتحان الشهادة في الدرس ده</span>
            </div>
            <p className="text-sm text-red-100 leading-relaxed">{arch.trapBoxAr}</p>
          </div>

          {/* Prerequisite Note + Action Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={() => handleLaunchRescue(arch.rescueId)}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/40 text-xs font-bold min-h-[48px]"
            >
              <Wrench className="w-4 h-4" />
              <span>90s Tool Unlock ({arch.rescueId})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('practice')}
              className="flex-1 sm:flex-none px-6 py-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm min-h-[48px]"
            >
              Start Isomorphic Practice
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* 2-Fail / 3-Fail Circuit Breaker Banner */}
          {consecutiveMisses >= 2 && (
            <div
              className="rounded-xl bg-amber-950/45 border border-amber-500/50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              dir="rtl"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-sm font-bold text-amber-200">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>
                    {consecutiveMisses >= 3
                      ? 'استراحة ذكية: سيب الدرس ده لبكرة وكمل في مهمة تانية مضمونة.'
                      : 'وقفت هنا مرتين ورا بعض — نفتح أداة الإنقاذ في ٩٠ ثانية ونرجع نكمل الخطوة دي.'}
                  </span>
                </div>
                <p className="text-xs text-slate-300">{arch.prereqNoteAr}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0" dir="ltr">
                <button
                  type="button"
                  onClick={() => handleLaunchRescue(arch.rescueId)}
                  className="px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold min-h-[44px]"
                >
                  Open 90s Rescue
                </button>
                {consecutiveMisses >= 3 && (
                  <Link
                    to="/"
                    className="px-3 py-2.5 rounded-lg bg-slate-800 text-slate-200 text-xs font-bold min-h-[44px] inline-flex items-center"
                  >
                    Park & Exit
                  </Link>
                )}
              </div>
            </div>
          )}

          {/* Memorization Flag Banner */}
          {progress?.memorizationFlag && (
            <div
              className="rounded-xl bg-sky-950/40 border border-sky-500/45 p-3 text-xs text-sky-200"
              dir="rtl"
            >
              خلّي بالك يا آسر: حلّيت نموذج الوزارة صح بس النسخة الموازية لسه محتاجة تثبيت — حل نسختين جداد من غير تلميح عشان نضمن الدرجة كاملة.
            </div>
          )}

          {/* Exercise Stepper Pills */}
          <div className="flex flex-wrap items-center gap-2">
            {arch.practiceItems.map((it, idx) => {
              const isDone = passedIds.includes(it.id);
              const isCurr = idx === itemIndex;
              return (
                <button
                  key={it.id}
                  type="button"
                  onClick={() => setItemIndex(idx)}
                  className={`px-3 py-2 rounded-lg text-xs font-bold min-h-[40px] border transition-colors ${
                    isCurr
                      ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                      : isDone
                        ? 'bg-emerald-950/40 border-emerald-500/50 text-emerald-300'
                        : 'bg-slate-800 border-slate-700 text-slate-300'
                  }`}
                >
                  Q{idx + 1} ·{' '}
                  {it.variantLabel === 'guiding-model'
                    ? 'Model'
                    : it.variantLabel === 'isomorphic-clone'
                      ? 'Clone'
                      : 'Transfer'}
                </button>
              );
            })}
          </div>

          <PracticeWidget
            item={currentItem}
            fadeLevel={fadeLevel}
            allowHint
            allowVoice
            onGraded={handleGraded}
            onOpenRescue={handleLaunchRescue}
            showNextButton={itemIndex < arch.practiceItems.length - 1}
            nextLabel="Next Variant"
            onNext={() => setItemIndex((i) => Math.min(arch.practiceItems.length - 1, i + 1))}
          />
        </div>
      )}
    </div>
  );
};
