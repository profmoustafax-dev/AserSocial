import {create} from 'zustand';
import {persist} from 'zustand/middleware';
import {ALL_ARCHETYPES, APP_META, getArchetypeById} from '../data/curriculumIndex';
import {
  buildOfflineDailyPlan,
  computeArchetypeRoi,
  computeDaysUntilExam,
  type DailyPlanPayload,
  type SealedMirrorGradeResult,
} from '../lib/grading';
import type {WiseFeedback} from '../types/curriculum';

export interface ArchetypeProgress {
  archetypeId: string;
  securedRatio: number; // 0..1
  consecutiveMisses: number;
  fadeLevel: 3 | 2 | 1 | 0; // 3 = full scaffold, 0 = independent
  attempts: number;
  passedItemIds: string[];
  passedIndependentClones: number;
  memorizationFlag: boolean;
  lastTrapAr: string | null;
  parkedDate: string | null; // YYYY-MM-DD if 3-fail breaker triggered
  lastStudiedAt: string | null;
}

export interface RescueCheckpoint {
  archetypeId: string;
  itemIndex: number;
  returnPath: string;
  savedDraft?: string;
}

export interface ScreenContext {
  currentScreen: string;
  currentArchetypeId: string | null;
  currentArchetypeTitle: string | null;
  currentAudioScript: string | null;
  visibleControls: string[];
  isSealedExam: boolean;
}

export interface AserState {
  progressByArchetype: Record<string, ArchetypeProgress>;
  completedRescues: string[];
  rescueCheckpoint: RescueCheckpoint | null;
  sealedResults: Record<string, SealedMirrorGradeResult>;
  ifThenCue: string;
  paperPracticeDates: string[];
  dailyPlan: DailyPlanPayload | null;
  dailyPlanFetchedThisSession: boolean;
  screenContext: ScreenContext;
  askTutorOpen: boolean;
  myPlanOpen: boolean;

  // Actions
  recordPracticeResult: (
    archetypeId: string,
    itemId: string,
    variantLabel: 'guiding-model' | 'isomorphic-clone' | 'transfer',
    feedback: WiseFeedback,
    hintUsed: boolean,
  ) => void;
  recordGuidedMission: (archetypeId: string, attempts: number, passes: number) => void;
  setRescueCheckpoint: (cp: RescueCheckpoint | null) => void;
  markRescueCompleted: (rescueId: string) => void;
  recordSealedResult: (result: SealedMirrorGradeResult) => void;
  setIfThenCue: (cue: string) => void;
  markPaperPracticeToday: () => void;
  setDailyPlan: (plan: DailyPlanPayload) => void;
  markDailyPlanFetched: () => void;
  setScreenContext: (ctx: Partial<ScreenContext>) => void;
  setAskTutorOpen: (open: boolean) => void;
  setMyPlanOpen: (open: boolean) => void;
  resetProgress: () => void;
}

const DEFAULT_PROGRESS = (id: string): ArchetypeProgress => ({
  archetypeId: id,
  securedRatio: 0,
  consecutiveMisses: 0,
  fadeLevel: 2,
  attempts: 0,
  passedItemIds: [],
  passedIndependentClones: 0,
  memorizationFlag: false,
  lastTrapAr: null,
  parkedDate: null,
  lastStudiedAt: null,
});

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export const useAserStore = create<AserState>()(
  persist(
    (set) => ({
      progressByArchetype: {},
      completedRescues: [],
      rescueCheckpoint: null,
      sealedResults: {},
      ifThenCue: 'بعد المغرب — مهمة واحدة (٢٠ دقيقة)',
      paperPracticeDates: [],
      dailyPlan: null,
      dailyPlanFetchedThisSession: false,
      screenContext: {
        currentScreen: 'Exam Cockpit',
        currentArchetypeId: null,
        currentArchetypeTitle: null,
        currentAudioScript: null,
        visibleControls: ['Ask Tutor', 'My Plan', 'Start Mission', 'Library', 'Mirror Exam'],
        isSealedExam: false,
      },
      askTutorOpen: false,
      myPlanOpen: false,

      recordPracticeResult: (archetypeId, itemId, variantLabel, feedback, hintUsed) =>
        set((state) => {
          const prev = state.progressByArchetype[archetypeId] || DEFAULT_PROGRESS(archetypeId);
          const arch = getArchetypeById(archetypeId);
          const totalItems = arch ? arch.practiceItems.length : 3;

          const passed = feedback.isFullCredit;
          const nextPassedIds =
            passed && !prev.passedItemIds.includes(itemId)
              ? [...prev.passedItemIds, itemId]
              : prev.passedItemIds;

          const nextConsecutiveMisses = passed ? 0 : prev.consecutiveMisses + 1;
          const nextFadeLevel: 3 | 2 | 1 | 0 = passed
            ? (Math.max(0, prev.fadeLevel - 1) as 3 | 2 | 1 | 0)
            : nextConsecutiveMisses >= 2
              ? 3
              : (Math.min(3, prev.fadeLevel + 1) as 3 | 2 | 1 | 0);

          const isIndependentClone =
            passed && !hintUsed && (variantLabel === 'isomorphic-clone' || variantLabel === 'transfer');
          const nextClones = prev.passedIndependentClones + (isIndependentClone ? 1 : 0);

          // Memorization detector: passed guiding-model easily but missed unseen clone
          const gmPassed = nextPassedIds.some((id) =>
            arch?.practiceItems.some((it) => it.id === id && it.variantLabel === 'guiding-model'),
          );
          const memorizationFlag =
            nextClones >= 2
              ? false
              : prev.memorizationFlag ||
                (gmPassed && !passed && (variantLabel === 'isomorphic-clone' || variantLabel === 'transfer'));

          // Supported hints never increment full independent mastery beyond 0.65
          const rawRatio = Math.min(1, nextPassedIds.length / Math.max(1, totalItems));
          const cappedRatio = memorizationFlag
            ? Math.min(prev.securedRatio, 0.5)
            : hintUsed
              ? Math.max(prev.securedRatio, Math.min(0.65, rawRatio))
              : Math.max(prev.securedRatio, rawRatio);

          const nextParkedDate = nextConsecutiveMisses >= 3 ? todayIsoDate() : null;

          return {
            progressByArchetype: {
              ...state.progressByArchetype,
              [archetypeId]: {
                ...prev,
                securedRatio: Number(cappedRatio.toFixed(2)),
                consecutiveMisses: nextConsecutiveMisses,
                fadeLevel: nextFadeLevel,
                attempts: prev.attempts + 1,
                passedItemIds: nextPassedIds,
                passedIndependentClones: nextClones,
                memorizationFlag,
                lastTrapAr: passed ? prev.lastTrapAr : feedback.trapBeatAr,
                parkedDate: nextParkedDate,
                lastStudiedAt: new Date().toISOString(),
              },
            },
          };
        }),

      recordGuidedMission: (archetypeId, attempts, passes) =>
        set((state) => {
          if (attempts <= 0) return state;
          const prev = state.progressByArchetype[archetypeId] || DEFAULT_PROGRESS(archetypeId);
          const ratio = Math.min(1, Math.max(0, passes / attempts));
          const nextSecuredRatio = Number(Math.max(prev.securedRatio, ratio).toFixed(2));
          const nextConsecutiveMisses = ratio >= 0.6 ? 0 : prev.consecutiveMisses + 1;
          const nextFadeLevel: 3 | 2 | 1 | 0 =
            ratio >= 0.8
              ? (Math.max(0, prev.fadeLevel - 1) as 3 | 2 | 1 | 0)
              : prev.fadeLevel;

          return {
            progressByArchetype: {
              ...state.progressByArchetype,
              [archetypeId]: {
                ...prev,
                securedRatio: nextSecuredRatio,
                consecutiveMisses: nextConsecutiveMisses,
                fadeLevel: nextFadeLevel,
                attempts: prev.attempts + attempts,
                passedIndependentClones:
                  prev.passedIndependentClones + (ratio >= 0.8 ? 1 : 0),
                memorizationFlag: ratio >= 0.8 ? false : prev.memorizationFlag,
                parkedDate: null,
                lastStudiedAt: new Date().toISOString(),
              },
            },
          };
        }),

      setRescueCheckpoint: (cp) => set({rescueCheckpoint: cp}),

      markRescueCompleted: (rescueId) =>
        set((state) => ({
          completedRescues: state.completedRescues.includes(rescueId)
            ? state.completedRescues
            : [...state.completedRescues, rescueId],
        })),

      recordSealedResult: (result) =>
        set((state) => ({
          sealedResults: {
            ...state.sealedResults,
            [result.modelId]: result,
          },
        })),

      setIfThenCue: (cue) => set({ifThenCue: cue}),

      markPaperPracticeToday: () =>
        set((state) => {
          const today = todayIsoDate();
          if (state.paperPracticeDates.includes(today)) return state;
          return {paperPracticeDates: [...state.paperPracticeDates, today]};
        }),

      setDailyPlan: (plan) => set({dailyPlan: plan}),
      markDailyPlanFetched: () => set({dailyPlanFetchedThisSession: true}),

      setScreenContext: (ctx) =>
        set((state) => ({
          screenContext: {
            ...state.screenContext,
            ...ctx,
          },
        })),

      setAskTutorOpen: (open) => set({askTutorOpen: open}),
      setMyPlanOpen: (open) => set({myPlanOpen: open}),

      resetProgress: () =>
        set({
          progressByArchetype: {},
          completedRescues: [],
          rescueCheckpoint: null,
          sealedResults: {},
          paperPracticeDates: [],
          dailyPlan: null,
        }),
    }),
    {
      name: 'aser-social-prep3-v1',
      partialize: (state) => ({
        progressByArchetype: state.progressByArchetype,
        completedRescues: state.completedRescues,
        rescueCheckpoint: state.rescueCheckpoint,
        sealedResults: state.sealedResults,
        ifThenCue: state.ifThenCue,
        paperPracticeDates: state.paperPracticeDates,
        dailyPlan: state.dailyPlan,
      }),
    },
  ),
);

export function computeSecuredMarks(progressMap: Record<string, ArchetypeProgress>): {
  geoSecured: number;
  histSecured: number;
  totalSecured: number;
  geoTotal: number;
  histTotal: number;
  totalMax: number;
} {
  let geoEarned = 0;
  let geoTotal = 0;
  let histEarned = 0;
  let histTotal = 0;

  for (const arch of ALL_ARCHETYPES) {
    const prog = progressMap[arch.id];
    const ratio = prog ? prog.securedRatio : 0;
    if (arch.branch === 'geography') {
      geoTotal += arch.examMarksWeight;
      geoEarned += arch.examMarksWeight * ratio;
    } else {
      histTotal += arch.examMarksWeight;
      histEarned += arch.examMarksWeight * ratio;
    }
  }

  // Scale cleanly to official 10 Geo + 10 Hist = 20 Certificate Marks
  const geoScaled = geoTotal > 0 ? Math.round(((geoEarned / geoTotal) * APP_META.geographyMarks) * 2) / 2 : 0;
  const histScaled = histTotal > 0 ? Math.round(((histEarned / histTotal) * APP_META.historyMarks) * 2) / 2 : 0;

  return {
    geoSecured: Math.min(APP_META.geographyMarks, geoScaled),
    histSecured: Math.min(APP_META.historyMarks, histScaled),
    totalSecured: Math.min(APP_META.totalMarks, Math.round((geoScaled + histScaled) * 2) / 2),
    geoTotal: APP_META.geographyMarks,
    histTotal: APP_META.historyMarks,
    totalMax: APP_META.totalMarks,
  };
}

export function getTopTwoHomeMissions(progressMap: Record<string, ArchetypeProgress>) {
  const today = todayIsoDate();
  const candidates = ALL_ARCHETYPES.filter((arch) => {
    const p = progressMap[arch.id];
    return !p || p.parkedDate !== today;
  }).map((arch) => {
    const p = progressMap[arch.id];
    const ratio = p ? p.securedRatio : 0;
    const misses = p ? p.consecutiveMisses : 0;
    const roi = computeArchetypeRoi(arch.id, ratio, misses);
    return {arch, progress: p, roi};
  });

  candidates.sort((a, b) => b.roi - a.roi);
  // Balance 1 Geography + 1 History if both exist and are unmastered
  const topGeo = candidates.find((c) => c.arch.branch === 'geography' && (c.progress?.securedRatio || 0) < 1);
  const topHist = candidates.find((c) => c.arch.branch === 'history' && (c.progress?.securedRatio || 0) < 1);

  if (topGeo && topHist) {
    return [topGeo, topHist].sort((a, b) => b.roi - a.roi);
  }
  return candidates.slice(0, 2);
}

export function getOfflinePlanFromStore(progressMap: Record<string, ArchetypeProgress>): DailyPlanPayload {
  const slim: Record<string, {securedRatio: number; consecutiveMisses: number; attempts: number}> = {};
  for (const [k, v] of Object.entries(progressMap)) {
    slim[k] = {
      securedRatio: v.securedRatio,
      consecutiveMisses: v.consecutiveMisses,
      attempts: v.attempts,
    };
  }
  return buildOfflineDailyPlan(slim, computeDaysUntilExam());
}
