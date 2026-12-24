import React, {useEffect, useState} from 'react';
import {Link} from 'react-router-dom';
import {ArrowLeft, CheckCircle2, Globe2, Landmark, Wrench} from 'lucide-react';
import {GEOGRAPHY_ARCHETYPES} from '../data/geographyArchetypes';
import {HISTORY_ARCHETYPES} from '../data/historyArchetypes';
import {TOOL_RESCUES} from '../data/rescues';
import {useAserStore} from '../store/useAserStore';

type TabKey = 'geography' | 'history' | 'rescues';

export const LibraryPage: React.FC = () => {
  const [tab, setTab] = useState<TabKey>('geography');
  const progressByArchetype = useAserStore((s) => s.progressByArchetype);
  const completedRescues = useAserStore((s) => s.completedRescues);
  const setScreenContext = useAserStore((s) => s.setScreenContext);

  useEffect(() => {
    setScreenContext({
      currentScreen: 'Curriculum Library',
      currentArchetypeId: null,
      currentArchetypeTitle: 'مكتبة المنهج — ١٦ درس + ٥ أدوات إنقاذ',
      currentAudioScript:
        'هنا كل دروس الجغرافيا (G01 لحد G08) وكل دروس التاريخ (H01 لحد H08) وأدوات الإنقاذ السريعة (R01 لحد R05). اختار أي درس وابدأ بالسبورة والصوت.',
      visibleControls: ['Geography Tab', 'History Tab', 'Tool Unlocks Tab', 'Ask Tutor', 'My Plan'],
      isSealedExam: false,
    });
  }, [setScreenContext]);

  const list = tab === 'geography' ? GEOGRAPHY_ARCHETYPES : HISTORY_ARCHETYPES;

  return (
    <div className="max-w-5xl mx-auto px-4 py-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-sky-300 mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Exam Cockpit</span>
          </Link>
          <h1 className="text-xl font-bold text-slate-50">Curriculum Library</h1>
        </div>

        <div className="flex items-center gap-1.5 bg-slate-900 p-1 rounded-xl border border-slate-700/80">
          <button
            type="button"
            onClick={() => setTab('geography')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold min-h-[40px] transition-colors ${
              tab === 'geography'
                ? 'bg-sky-500 text-slate-950'
                : 'text-slate-300 hover:text-slate-100'
            }`}
          >
            <Globe2 className="w-3.5 h-3.5" />
            <span>Geography (8)</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('history')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold min-h-[40px] transition-colors ${
              tab === 'history'
                ? 'bg-emerald-500 text-slate-950'
                : 'text-slate-300 hover:text-slate-100'
            }`}
          >
            <Landmark className="w-3.5 h-3.5" />
            <span>History (8)</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('rescues')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold min-h-[40px] transition-colors ${
              tab === 'rescues'
                ? 'bg-amber-500 text-slate-950'
                : 'text-slate-300 hover:text-slate-100'
            }`}
          >
            <Wrench className="w-3.5 h-3.5" />
            <span>Tool Unlocks (5)</span>
          </button>
        </div>
      </div>

      {tab === 'rescues' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {TOOL_RESCUES.map((r) => {
            const done = completedRescues.includes(r.id);
            return (
              <Link
                key={r.id}
                to={`/rescue/${r.id}`}
                className="rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 hover:border-amber-500/60 p-4 flex flex-col justify-between gap-3 transition-colors"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-amber-400">
                      <span className="font-mono-num">{r.id}</span> · <span dir="rtl">{r.durationLabel}</span>
                    </span>
                    {done && (
                      <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Unlocked
                      </span>
                    )}
                  </div>
                  <h2 className="text-base font-bold text-slate-50" dir="rtl">
                    {r.titleAr}
                  </h2>
                  <p className="text-xs text-slate-300 leading-relaxed" dir="rtl">
                    {r.hookAr}
                  </p>
                </div>
                <div className="text-[11px] text-slate-400 font-mono-num">
                  Covers: {r.linkedArchetypes.join(', ')}
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {list.map((arch) => {
            const prog = progressByArchetype[arch.id];
            const pct = Math.round((prog?.securedRatio || 0) * 100);
            return (
              <Link
                key={arch.id}
                to={`/archetype/${arch.id}`}
                className="rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 hover:border-sky-500/60 p-4 flex flex-col justify-between gap-3 transition-colors"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono-num font-bold text-sky-400">
                      {arch.id} · {arch.examMarksWeight} Marks
                    </span>
                    <span
                      className={`font-mono-num font-semibold ${
                        pct >= 80 ? 'text-emerald-400' : pct > 0 ? 'text-amber-300' : 'text-slate-400'
                      }`}
                    >
                      {pct}% Secured
                    </span>
                  </div>
                  <h2 className="text-base font-bold text-slate-50 leading-snug" dir="rtl">
                    {arch.titleAr}
                  </h2>
                  <p className="text-xs text-slate-300 leading-relaxed" dir="rtl">
                    {arch.subtitleAr}
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="h-1.5 rounded-full bg-slate-900 overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 transition-all"
                      style={{width: `${pct}%`}}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span dir="rtl">{arch.sourceModels}</span>
                    <span>{arch.practiceItems.length} Exercises</span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
};
