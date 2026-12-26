import React, { useCallback, useMemo } from 'react';
import { ALL_ARCHETYPES, getArchetypeById } from '../data/curriculumIndex';
import { TOOL_RESCUES } from '../data/rescues';
import { SEALED_MIRROR_MODELS } from '../data/sealedMirrors';
import { ZoomableWhiteboard } from '../components/whiteboards/ZoomableWhiteboard';
import { CairoAudioPlayer } from '../components/CairoAudioPlayer';
import { gradePracticeItem, gradeWrittenAnswer } from '../lib/grading';
import { useAserStore } from '../store/useAserStore';
import { parseDrop } from './contract';
import {
  GuidedMissionWizard,
  pickDiverseQuestions,
  shuffleArray,
  shuffleMcqOptions,
  type WizardAnswer,
  type WizardLessonBundle,
  type WizardQuestion,
} from './GuidedMissionWizard';
import type {
  ArchetypeDef,
  PracticeItem,
  SealedExamQuestion,
  SealedMirrorModel,
} from '../types/curriculum';

function practiceItemToQuestion(
  item: PracticeItem,
  arch: ArchetypeDef,
  suffix: string,
): WizardQuestion | null {
  const baseId = item.id;

  if (item.format === 'map-pin' && item.mapPins && item.mapPins.length > 0) {
    const steps = item.mapPins.map((pin) => ({
      id: String(pin.pinNumber),
      label: `رقم (${pin.pinNumber}) — ${pin.label}`,
      options: shuffleArray(pin.choices),
      dir: 'rtl' as const,
    }));
    const modelDisplay = item.mapPins
      .map((p) => `(${p.pinNumber}) ${p.correctAnswer}`)
      .join(' · ');

    return {
      id: `${baseId}-${suffix}`,
      baseId,
      formatBadge: 'Map Pin',
      kind: 'multi_step',
      dir: 'rtl',
      visual: (
        <ZoomableWhiteboard
          visualId={item.mapVisualId ?? arch.whiteboardId}
          captionAr="تأمل الخريطة الصماء وحدد مدلول الأرقام"
          hideLabelsForExam
        />
      ),
      prompt: item.promptAr,
      hint: arch.trapBoxAr,
      steps,
      grade: (ans: WizardAnswer) => {
        const mapAnswers: Record<number, string> = {};
        for (const pin of item.mapPins!) {
          mapAnswers[pin.pinNumber] = ans.multiStep?.[String(pin.pinNumber)] ?? '';
        }
        const fb = gradePracticeItem(item, { mapAnswers });
        const userStr = item.mapPins!
          .map((p) => `(${p.pinNumber}) ${mapAnswers[p.pinNumber] || '—'}`)
          .join(' · ');
        return {
          isCorrect: fb.isFullCredit,
          userAnswerDisplay: userStr,
          modelAnswerDisplay: modelDisplay,
          whyRight: `${fb.creditBeatAr} ${fb.trapBeatAr}`,
          whyWrong: `${fb.creditBeatAr} ${fb.fixBeatAr}`,
          explanation: `${fb.trapBeatAr} ${fb.fixBeatAr}`,
        };
      },
    };
  }

  if (item.format === 'chronological' && item.events && item.events.length >= 2) {
    const shuffledEvents = shuffleArray(item.events);
    return {
      id: `${baseId}-${suffix}`,
      baseId,
      formatBadge: 'Chronological',
      kind: 'order',
      dir: 'rtl',
      prompt: item.promptAr,
      hint: item.trapFeedbackAr,
      orderItems: shuffledEvents.map((ev) => ({ id: ev.id, label: ev.label })),
      grade: (ans: WizardAnswer) => {
        const orderedIds = ans.orderedIds ?? [];
        const fb = gradePracticeItem(item, { orderedEventIds: orderedIds });
        const userLabels = orderedIds
          .map((id, i) => `${i + 1}) ${item.events!.find((e) => e.id === id)?.label ?? id}`)
          .join(' ← ');
        return {
          isCorrect: fb.isFullCredit,
          userAnswerDisplay: userLabels || '—',
          modelAnswerDisplay: item.modelAnswerAr,
          whyRight: `${fb.creditBeatAr} ${fb.trapBeatAr}`,
          whyWrong: `${fb.creditBeatAr} ${fb.fixBeatAr}`,
          explanation: `${fb.trapBeatAr} ${fb.fixBeatAr}`,
        };
      },
    };
  }

  if (item.format === 'cause-effect') {
    return {
      id: `${baseId}-${suffix}`,
      baseId,
      formatBadge: 'Cause & Effect',
      kind: 'textarea',
      dir: 'rtl',
      inputDir: 'rtl',
      context: arch.titleAr,
      prompt: item.promptAr,
      placeholder: 'اكتب السبب أو النتيجة بإيجاز ووضوح...',
      hint: item.scaffoldChips?.join(' · ') || arch.trapBoxAr,
      grade: (ans: WizardAnswer) => {
        const raw = (ans.text ?? '').trim();
        const fb = gradeWrittenAnswer(
          raw,
          item.rubricPoints,
          item.marks,
          item.modelAnswerAr,
          item.trapFeedbackAr,
          item.correctFeedbackAr,
          item.acceptedAnswers,
          item.promptAr,
        );
        return {
          isCorrect: fb.isFullCredit || fb.earnedMarks >= item.marks * 0.75,
          userAnswerDisplay: raw || '—',
          modelAnswerDisplay: item.modelAnswerAr,
          whyRight: `${fb.creditBeatAr} ${fb.trapBeatAr}`,
          whyWrong: `${fb.creditBeatAr} ${fb.trapBeatAr} ${fb.fixBeatAr}`,
          explanation: `${fb.trapBeatAr} ${fb.fixBeatAr}`,
        };
      },
    };
  }

  // Render `who-did-it` with choices as proper shuffled MCQ (matches official MOE person-match format)
  if (
    (item.format === 'mcq' || item.format === 'who-did-it') &&
    item.choices &&
    item.choices.length >= 2 &&
    item.correctChoice
  ) {
    const rawCorrectIdx = Math.max(0, item.choices.indexOf(item.correctChoice));
    const { options, correctIndex } = shuffleMcqOptions(item.choices, rawCorrectIdx);
    return {
      id: `${baseId}-${suffix}`,
      baseId,
      formatBadge: item.format === 'who-did-it' ? 'Who / Match' : 'MCQ',
      kind: 'mcq',
      dir: 'rtl',
      context: arch.titleAr,
      prompt: item.promptAr,
      options,
      correctIndex,
      hint: item.trapFeedbackAr || arch.trapBoxAr,
      grade: (ans: WizardAnswer) => {
        const ok = ans.mcqIndex === correctIndex;
        const picked = typeof ans.mcqIndex === 'number' ? options[ans.mcqIndex] : '—';
        return {
          isCorrect: ok,
          userAnswerDisplay: picked,
          modelAnswerDisplay: options[correctIndex],
          whyRight: item.correctFeedbackAr,
          whyWrong: `${item.trapFeedbackAr} — الإجابة الصحيحة: ${options[correctIndex]}.`,
          explanation: item.correctFeedbackAr,
        };
      },
    };
  }

  // Fallback for `correct-underlined` or text-only `who-did-it` (accepts flexible connectors via grading.ts)
  if (item.format === 'correct-underlined' || item.format === 'who-did-it') {
    const accepted =
      item.acceptedAnswers && item.acceptedAnswers.length > 0
        ? item.acceptedAnswers
        : item.correctChoice
          ? [item.correctChoice, item.modelAnswerAr]
          : [item.modelAnswerAr];

    return {
      id: `${baseId}-${suffix}`,
      baseId,
      formatBadge: item.format === 'correct-underlined' ? 'Correct Underlined' : 'Who / Complete',
      kind: 'text',
      dir: 'rtl',
      inputDir: 'rtl',
      context: item.underlinedTerm ? `الكلمة التي تحتها خط: «${item.underlinedTerm}»` : arch.titleAr,
      prompt: item.promptAr,
      placeholder: 'اكتب الإجابة الصحيحة...',
      hint: item.trapFeedbackAr,
      grade: (ans: WizardAnswer) => {
        const raw = (ans.text ?? '').trim();
        const fb = gradeWrittenAnswer(
          raw,
          item.rubricPoints,
          item.marks,
          item.correctChoice ?? item.modelAnswerAr,
          item.trapFeedbackAr,
          item.correctFeedbackAr,
          accepted,
          item.promptAr,
        );
        return {
          isCorrect: fb.isFullCredit,
          userAnswerDisplay: raw || '—',
          modelAnswerDisplay: item.correctChoice ?? item.modelAnswerAr,
          whyRight: `${fb.creditBeatAr} ${fb.trapBeatAr}`,
          whyWrong: `${fb.trapBeatAr} ${fb.fixBeatAr}`,
          explanation: `${fb.trapBeatAr}`,
        };
      },
    };
  }

  return null;
}

function sealedQuestionToWizardQuestion(
  q: SealedExamQuestion,
  model: SealedMirrorModel,
  arch: ArchetypeDef,
  suffix: string,
): WizardQuestion | null {
  const baseId = `${model.id}-Q${q.qNum}`;

  if ((q.format === 'mcq' || q.format === 'map-mcq') && q.choices && q.choices.length >= 2 && q.correctChoice) {
    const rawCorrectIdx = Math.max(0, q.choices.indexOf(q.correctChoice));
    const { options, correctIndex } = shuffleMcqOptions(q.choices, rawCorrectIdx);

    return {
      id: `${baseId}-${suffix}`,
      baseId,
      formatBadge: q.format === 'map-mcq' ? 'Map Pin' : 'MCQ',
      kind: 'mcq',
      dir: 'rtl',
      context: `${arch.titleAr} · نموذج الوزارة ${model.modelNumber}`,
      visual:
        q.format === 'map-mcq' ? (
          <ZoomableWhiteboard
            visualId={model.mapVisualId}
            captionAr={model.mapCaptionAr}
            activePin={q.mapPinNum ?? null}
            hideLabelsForExam
            compact
          />
        ) : undefined,
      prompt: q.promptAr,
      options,
      correctIndex,
      hint: arch.trapBoxAr,
      grade: (ans: WizardAnswer) => {
        const ok = ans.mcqIndex === correctIndex;
        const picked = typeof ans.mcqIndex === 'number' ? options[ans.mcqIndex] : '—';
        return {
          isCorrect: ok,
          userAnswerDisplay: picked,
          modelAnswerDisplay: q.modelAnswerAr || options[correctIndex],
          whyRight: `صح يا آسر — إجابة نموذج الوزارة المعتمد (${options[correctIndex]}).`,
          whyWrong: `الإجابة الصحيحة في نموذج الوزارة ${model.modelNumber} هي: ${q.modelAnswerAr || options[correctIndex]}.`,
          explanation: arch.trapBoxAr,
        };
      },
    };
  }

  if (q.format === 'written') {
    const hintLabels = (q.rubricPoints || []).map((p) => p.label).join(' · ');
    return {
      id: `${baseId}-${suffix}`,
      baseId,
      formatBadge: 'Written',
      kind: 'textarea',
      dir: 'rtl',
      inputDir: 'rtl',
      context: `${arch.titleAr} · نموذج الوزارة ${model.modelNumber}`,
      prompt: q.promptAr,
      placeholder: 'اكتب إجابتك بإيجاز ووضوح...',
      hint: hintLabels || arch.trapBoxAr,
      grade: (ans: WizardAnswer) => {
        const raw = (ans.text ?? '').trim();
        const fb = gradeWrittenAnswer(
          raw,
          q.rubricPoints,
          q.marks,
          q.modelAnswerAr,
          arch.trapBoxAr,
          'إجابة مطابقة لنموذج الوزارة الرسمي.',
          undefined,
          q.promptAr,
        );
        return {
          isCorrect: fb.isFullCredit || fb.earnedMarks >= q.marks * 0.75,
          userAnswerDisplay: raw || '—',
          modelAnswerDisplay: q.modelAnswerAr,
          whyRight: `${fb.creditBeatAr} ${fb.trapBeatAr}`,
          whyWrong: `${fb.creditBeatAr} ${fb.fixBeatAr}`,
          explanation: `${fb.trapBeatAr} ${fb.fixBeatAr}`,
        };
      },
    };
  }

  return null;
}

export const GuidedMissionHost: React.FC = () => {
  const params = useMemo(() => parseDrop(window.location.search), []);
  const recordGuidedMission = useAserStore((s) => s.recordGuidedMission);

  const arch = useMemo(() => {
    if (!params) return null;
    return getArchetypeById(params.archetypeId) ?? ALL_ARCHETYPES[0];
  }, [params]);

  const handleRecordVerified = useCallback(
    (attempts: number, passes: number) => {
      if (!arch) return;
      recordGuidedMission(arch.id, attempts, passes);
    },
    [arch, recordGuidedMission],
  );

  const lesson = useMemo<WizardLessonBundle | null>(() => {
    if (!params || !arch) return null;

    const buildPracticePool = (list: ArchetypeDef[], suffix: string): WizardQuestion[] => {
      const out: WizardQuestion[] = [];
      for (const a of list) {
        for (const pi of a.practiceItems) {
          const q = practiceItemToQuestion(pi, a, suffix);
          if (q) out.push(q);
        }
      }
      return out;
    };

    const buildRescuePool = (targetArchIds: Set<string>, suffix: string): WizardQuestion[] => {
      const out: WizardQuestion[] = [];
      for (const rescue of TOOL_RESCUES) {
        for (const mc of rescue.microChecks) {
          if (!targetArchIds.has(mc.archetypeId)) continue;
          const owner = getArchetypeById(mc.archetypeId) ?? arch;
          const q = practiceItemToQuestion(mc, owner, suffix);
          if (q) out.push(q);
        }
      }
      return out;
    };

    const buildSealedPool = (targetArchIds: Set<string>, suffix: string): WizardQuestion[] => {
      const out: WizardQuestion[] = [];
      for (const model of SEALED_MIRROR_MODELS) {
        for (const sq of model.questions) {
          if (!targetArchIds.has(sq.archetypeId)) continue;
          const owner = getArchetypeById(sq.archetypeId) ?? arch;
          const q = sealedQuestionToWizardQuestion(sq, model, owner, suffix);
          if (q) out.push(q);
        }
      }
      return out;
    };

    const ownSet = new Set([arch.id]);
    const sameBranchPeers = ALL_ARCHETYPES.filter((a) => a.id !== arch.id && a.branch === arch.branch);
    const otherBranchPeers = ALL_ARCHETYPES.filter((a) => a.id !== arch.id && a.branch !== arch.branch);
    const sameBranchSet = new Set(sameBranchPeers.map((a) => a.id));

    // Target-archetype pools: own practice items + matching rescue micro-checks + verbatim MOE Model 11-13 Qs
    const ownPracticePool = [
      ...buildPracticePool([arch], 'p'),
      ...buildRescuePool(ownSet, 'p'),
      ...buildSealedPool(ownSet, 'p'),
    ];
    const peerPracticePool = [
      ...buildPracticePool(sameBranchPeers, 'p'),
      ...buildSealedPool(sameBranchSet, 'p'),
      ...buildPracticePool(otherBranchPeers, 'p'),
    ];

    // Practice (5): Strongly stay on the target archetype (up to 5/5 on-lesson!), falling back to same-branch peers only if needed
    const pOwnPicked = pickDiverseQuestions(ownPracticePool, 'social', 5);
    const pExclude = new Set(pOwnPicked.map((q) => q.baseId ?? q.id));
    const pFormats = new Set(pOwnPicked.map((q) => q.formatBadge));
    const pFallback =
      pOwnPicked.length < 5
        ? pickDiverseQuestions(peerPracticePool, 'social', 5 - pOwnPicked.length, pExclude, pFormats)
        : [];
    const practice5 = [...pOwnPicked, ...pFallback].slice(0, 5);

    // Exam (5): Strictly separate items from practice5, prioritizing target-archetype verbatim MOE questions
    const examExclude = new Set(practice5.map((q) => q.baseId ?? q.id));
    const ownExamPool = [
      ...buildSealedPool(ownSet, 'e'),
      ...buildPracticePool([arch], 'e'),
      ...buildRescuePool(ownSet, 'e'),
    ];
    const peerExamPool = [
      ...buildSealedPool(sameBranchSet, 'e'),
      ...buildPracticePool(sameBranchPeers, 'e'),
      ...buildPracticePool(otherBranchPeers, 'e'),
    ];

    const availableOwnExam = ownExamPool.filter(
      (q) => !examExclude.has(q.baseId ?? q.id) && !examExclude.has(q.id),
    );
    const eOwnPicked =
      availableOwnExam.length > 0
        ? pickDiverseQuestions(availableOwnExam, 'social', Math.min(5, availableOwnExam.length), examExclude)
        : [];
    const eExclude2 = new Set([...examExclude, ...eOwnPicked.map((q) => q.baseId ?? q.id)]);
    const eFormats = new Set(eOwnPicked.map((q) => q.formatBadge));
    const eFallback =
      eOwnPicked.length < 5
        ? pickDiverseQuestions(peerExamPool, 'social', 5 - eOwnPicked.length, eExclude2, eFormats)
        : [];
    const exam5 = [...eOwnPicked, ...eFallback].slice(0, 5);

    return {
      subjectId: 'social',
      subjectLabelEn: 'Social Studies',
      archetypeId: arch.id,
      title: arch.titleAr,
      titleDir: 'rtl',
      keyRule: arch.trapBoxAr,
      keyRuleDir: 'rtl',
      whiteboard: <ZoomableWhiteboard visualId={arch.whiteboardId} captionAr={arch.subtitleAr} />,
      audioPlayer: (
        <CairoAudioPlayer
          cacheKey={`arch-${arch.id}`}
          scriptAr={arch.audioScriptAr}
          titleAr="Listen to Cairo Explanation"
        />
      ),
      practice5,
      exam5,
    };
  }, [params, arch]);

  if (!params || !lesson) return null;
  return (
    <GuidedMissionWizard
      params={params}
      lesson={lesson}
      onRecordVerified={handleRecordVerified}
    />
  );
};
