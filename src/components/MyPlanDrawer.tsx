import React, {useCallback, useEffect, useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {ArrowRight, CalendarCheck2, Clock, Loader2, RefreshCw, X} from 'lucide-react';
import {ALL_ARCHETYPES} from '../data/curriculumIndex';
import {apiUrl} from '../lib/apiConfig';
import {computeDaysUntilExam, type DailyPlanMission, type DailyPlanPayload} from '../lib/grading';
import {computeSecuredMarks, getOfflinePlanFromStore, useAserStore} from '../store/useAserStore';

interface CoachPlanMissionRaw {
  id?: string;
  type?: string;
  targetId?: string;
  archetypeId?: string;
  titleAr?: string;
  title?: string;
  reasonAr?: string;
  reason?: string;
  durationMin?: number;
  roiMarksLabel?: string;
  route?: string;
}

function normalizeLiveMissions(raw: CoachPlanMissionRaw[]): DailyPlanMission[] {
  return raw.slice(0, 3).map((m, i) => {
    const target = m.targetId || m.archetypeId || ALL_ARCHETYPES[i]?.id || 'G01';
    const type: DailyPlanMission['type'] =
      m.type === 'rescue' || target.startsWith('R')
        ? 'rescue'
        : m.type === 'mock' || target.includes('mock')
          ? 'mock'
          : m.type === 'mirror' || target.startsWith('model-')
            ? 'mirror'
            : 'archetype';

    const route =
      m.route ||
      (type === 'rescue'
        ? `/rescue/${target}`
        : type === 'mock'
          ? '/mock'
          : type === 'mirror'
            ? `/mirror/${target}`
            : `/archetype/${target}`);

    return {
      id: m.id || `live-m-${i}`,
      type,
      targetId: target,
      titleAr: m.titleAr || m.title || target,
      reasonAr: m.reasonAr || m.reason || 'مهمة بأعلى عائد درجات لليوم.',
      durationMin: m.durationMin || 18,
      roiMarksLabel: m.roiMarksLabel || 'عائد مرتفع',
      route,
    };
  });
}

export const MyPlanDrawer: React.FC = () => {
  const navigate = useNavigate();
  const open = useAserStore((s) => s.myPlanOpen);
  const setOpen = useAserStore((s) => s.setMyPlanOpen);
  const progressByArchetype = useAserStore((s) => s.progressByArchetype);
  const dailyPlan = useAserStore((s) => s.dailyPlan);
  const dailyPlanFetchedThisSession = useAserStore((s) => s.dailyPlanFetchedThisSession);
  const setDailyPlan = useAserStore((s) => s.setDailyPlan);
  const markDailyPlanFetched = useAserStore((s) => s.markDailyPlanFetched);

  const [refreshing, setRefreshing] = useState(false);

  const fetchPlan = useCallback(async () => {
    setRefreshing(true);
    const daysUntilExam = computeDaysUntilExam();
    const marks = computeSecuredMarks(progressByArchetype);

    const weakArchetypes = ALL_ARCHETYPES.filter((a) => {
      const p = progressByArchetype[a.id];
      return p && (p.consecutiveMisses >= 1 || (p.attempts > 0 && p.securedRatio < 0.7));
    }).map((a) => ({id: a.id, titleAr: a.titleAr, weight: a.examMarksWeight}));

    const unstudiedArchetypes = ALL_ARCHETYPES.filter(
      (a) => !progressByArchetype[a.id] || progressByArchetype[a.id].attempts === 0,
    ).map((a) => ({id: a.id, titleAr: a.titleAr, weight: a.examMarksWeight}));

    const recentTraps = Object.values(progressByArchetype)
      .filter((p) => p.lastTrapAr)
      .map((p) => `${p.archetypeId}: ${p.lastTrapAr}`)
      .slice(0, 5);

    try {
      const res = await fetch(apiUrl('/api/coach'), {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          requestKind: 'daily_plan',
          subjectId: 'social-prep3',
          studentAlias: 'Aser',
          daysUntilExam,
          securedMarks: marks.totalSecured,
          totalMarks: 20,
          weakArchetypes,
          unstudiedArchetypes,
          recentTraps,
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as {
        summaryAr?: string;
        plan?: {summaryAr?: string; missions?: CoachPlanMissionRaw[]};
        missions?: CoachPlanMissionRaw[];
      };
      const rawMissions = data.plan?.missions ?? data.missions;
      if (Array.isArray(rawMissions) && rawMissions.length > 0) {
        const livePlan: DailyPlanPayload = {
          summaryAr:
            data.plan?.summaryAr ||
            data.summaryAr ||
            `بص يا آسر، باقي ${daysUntilExam} يوم على امتحان الدراسات — دي خطة النهاردة بأعلى عائد درجات.`,
          generatedAtISO: new Date().toISOString(),
          source: 'live',
          missions: normalizeLiveMissions(rawMissions),
        };
        setDailyPlan(livePlan);
      } else {
        setDailyPlan(getOfflinePlanFromStore(progressByArchetype));
      }
    } catch {
      setDailyPlan(getOfflinePlanFromStore(progressByArchetype));
    } finally {
      markDailyPlanFetched();
      setRefreshing(false);
    }
  }, [progressByArchetype, setDailyPlan, markDailyPlanFetched]);

  // Auto-run once on fresh app open so My Plan is always up to date
  useEffect(() => {
    if (!dailyPlanFetchedThisSession) {
      // Seed immediately with deterministic offline plan, then refresh live in background
      if (!dailyPlan) {
        setDailyPlan(getOfflinePlanFromStore(progressByArchetype));
      }
      fetchPlan();
    }
  }, [dailyPlanFetchedThisSession, dailyPlan, progressByArchetype, setDailyPlan, fetchPlan]);

  if (!open) return null;

  const activePlan = dailyPlan || getOfflinePlanFromStore(progressByArchetype);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex justify-end" role="dialog" aria-modal="true" aria-label="My Plan">
      <div className="w-full max-w-md bg-[#0F172A] border-l border-slate-700/80 h-full flex flex-col">
        <div className="px-4 py-3.5 border-b border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CalendarCheck2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <div>
              <div className="text-sm font-bold text-slate-100">My Plan — Today’s Missions</div>
              <div className="text-[11px] text-slate-400">
                Auto-refreshed · Sun 17 Jan ({computeDaysUntilExam()}d left)
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={fetchPlan}
              disabled={refreshing}
              className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-slate-700 text-xs font-bold min-h-[38px]"
            >
              {refreshing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" />
              )}
              <span>Refresh Plan</span>
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 min-h-[38px] min-w-[38px] flex items-center justify-center"
              aria-label="Close My Plan"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <div
            className="rounded-xl bg-slate-800/80 border border-slate-700/80 p-3.5 text-sm text-slate-200 leading-relaxed"
            dir="rtl"
          >
            {activePlan.summaryAr}
          </div>

          <div className="space-y-3">
            {activePlan.missions.map((m, idx) => (
              <div
                key={m.id}
                className="rounded-xl bg-slate-800/75 border border-slate-700/80 p-4 space-y-3"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-emerald-400 inline-flex items-center gap-1.5">
                    <span className="font-mono-num">Mission #{idx + 1}</span>
                    <span>·</span>
                    <span dir="rtl">{m.roiMarksLabel}</span>
                  </span>
                  <span className="inline-flex items-center gap-1 text-slate-400 font-mono-num">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{m.durationMin}m</span>
                  </span>
                </div>

                <div className="space-y-1" dir="rtl">
                  <h3 className="text-sm font-bold text-slate-50">{m.titleAr}</h3>
                  <p className="text-xs text-slate-300 leading-relaxed">{m.reasonAr}</p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    navigate(m.route);
                  }}
                  className="w-full py-2.5 px-4 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs min-h-[44px] inline-flex items-center justify-center gap-1.5"
                >
                  <span>Start</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
