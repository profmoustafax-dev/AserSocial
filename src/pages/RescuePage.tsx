import React, {useEffect, useState} from 'react';
import {Link, useNavigate, useParams} from 'react-router-dom';
import {ArrowLeft, CheckCircle2, RotateCcw, Wrench} from 'lucide-react';
import {getRescueById} from '../data/curriculumIndex';
import {ZoomableWhiteboard} from '../components/whiteboards/ZoomableWhiteboard';
import {CairoAudioPlayer} from '../components/CairoAudioPlayer';
import {PracticeWidget} from '../components/widgets/PracticeWidget';
import {useAserStore} from '../store/useAserStore';
import type {WiseFeedback} from '../types/curriculum';

export const RescuePage: React.FC = () => {
  const {id} = useParams<{id: string}>();
  const navigate = useNavigate();
  const rescue = id ? getRescueById(id) : undefined;

  const rescueCheckpoint = useAserStore((s) => s.rescueCheckpoint);
  const markRescueCompleted = useAserStore((s) => s.markRescueCompleted);
  const setScreenContext = useAserStore((s) => s.setScreenContext);

  const [passedChecks, setPassedChecks] = useState<string[]>([]);

  useEffect(() => {
    setPassedChecks([]);
  }, [id]);

  useEffect(() => {
    if (!rescue) return;
    setScreenContext({
      currentScreen: `Tool Unlock ${rescue.id}`,
      currentArchetypeId: rescue.id,
      currentArchetypeTitle: rescue.titleAr,
      currentAudioScript: rescue.audioScriptAr,
      visibleControls: ['Zoom Whiteboard', 'Listen (Charon Rescue)', 'Micro-Checks', 'Return to Checkpoint', 'Ask Tutor', 'My Plan'],
      isSealedExam: false,
    });
  }, [rescue, setScreenContext]);

  if (!rescue) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-10 text-center space-y-4">
        <p className="text-slate-300">Tool Unlock not found.</p>
        <Link to="/library" className="text-sky-400 underline text-sm">
          Back to Library
        </Link>
      </div>
    );
  }

  const handleCheckGraded = (itemId: string, fb: WiseFeedback) => {
    if (fb.isFullCredit && !passedChecks.includes(itemId)) {
      const next = [...passedChecks, itemId];
      setPassedChecks(next);
      if (next.length >= rescue.microChecks.length) {
        markRescueCompleted(rescue.id);
      }
    }
  };

  const allDone = passedChecks.length >= rescue.microChecks.length;

  return (
    <div className="max-w-4xl mx-auto px-4 py-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          to={rescueCheckpoint?.returnPath || '/library'}
          className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-sky-300"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{rescueCheckpoint ? 'Back to Suspended Step' : 'Back to Library'}</span>
        </Link>
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300">
          <Wrench className="w-3.5 h-3.5" />
          <span>
            Tool Unlock · <span className="font-mono-num">{rescue.id}</span> ·{' '}
            <span dir="rtl">{rescue.durationLabel}</span>
          </span>
        </span>
      </div>

      <div className="space-y-1.5" dir="rtl">
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-50">{rescue.titleAr}</h1>
        <p className="text-sm text-sky-300 font-medium">{rescue.hookAr}</p>
        <p className="text-xs text-slate-300 leading-relaxed">{rescue.contrastAr}</p>
      </div>

      <ZoomableWhiteboard visualId={rescue.whiteboardId} captionAr={`خريطة الإنقاذ — ${rescue.titleAr}`} />

      <CairoAudioPlayer
        cacheKey={`rescue-${rescue.id}`}
        scriptAr={rescue.audioScriptAr}
        mode="ar-EG-rescue"
        titleAr={`إنقاذ سريع ${rescue.id} (بصوت Charon — ١.١٥×)`}
      />

      {/* 2 Quick Micro-Checks */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-100">
            Quick Micro-Checks ({passedChecks.length}/{rescue.microChecks.length})
          </h2>
          {allDone && (
            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-400">
              <CheckCircle2 className="w-4 h-4" />
              Tool Unlocked
            </span>
          )}
        </div>

        {rescue.microChecks.map((mc) => (
          <PracticeWidget
            key={mc.id}
            item={mc}
            fadeLevel={2}
            allowHint={false}
            allowVoice
            onGraded={(fb) => handleCheckGraded(mc.id, fb)}
          />
        ))}
      </section>

      {/* Return to Checkpoint CTA */}
      <div className="rounded-xl bg-slate-800/80 border border-slate-700 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="text-sm text-slate-200" dir="rtl">
          {allDone
            ? 'تمام يا آسر — الأداة اتثبتت. ارجع دلوقتي كمّل سؤالك من مكان ما وقفت.'
            : 'حل السؤالين الصغيرين فوق أو ارجع في أي وقت تكمل خطوتك.'}
        </div>
        <button
          type="button"
          onClick={() => {
            if (allDone) markRescueCompleted(rescue.id);
            navigate(rescueCheckpoint?.returnPath || `/archetype/${rescue.linkedArchetypes[0] || 'G01'}`);
          }}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm min-h-[48px]"
        >
          <RotateCcw className="w-4 h-4" />
          <span>{rescueCheckpoint ? 'Return to Checkpoint' : 'Practice Linked Lesson'}</span>
        </button>
      </div>
    </div>
  );
};
