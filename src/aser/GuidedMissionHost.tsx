import React, { useMemo } from 'react';
import { ALL_ARCHETYPES, getArchetypeById } from '../data/curriculumIndex';
import { ZoomableWhiteboard } from '../components/whiteboards/ZoomableWhiteboard';
import { CairoAudioPlayer } from '../components/CairoAudioPlayer';
import { gradePracticeItem, gradeWrittenAnswer } from '../lib/grading';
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
import type { ArchetypeDef, PracticeItem } from '../types/curriculum';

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
          captionAr={arch.subtitleAr}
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

  if (item.format === 'mcq' && item.choices && item.choices.length >= 2 && item.correctChoice) {
    const rawCorrectIdx = Math.max(0, item.choices.indexOf(item.correctChoice));
    const { options, correctIndex } = shuffleMcqOptions(item.choices, rawCorrectIdx);
    return {
      id: `${baseId}-${suffix}`,
      baseId,
      formatBadge: 'MCQ',
      kind: 'mcq',
      dir: 'rtl',
      context: arch.titleAr,
      prompt: item.promptAr,
      options,
      correctIndex,
      hint: arch.trapBoxAr,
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

  return null;
}

export const GuidedMissionHost: React.FC = () => {
  const params = useMemo(() => parseDrop(window.location.search), []);

  const lesson = useMemo<WizardLessonBundle | null>(() => {
    if (!params) return null;
    const arch = getArchetypeById(params.archetypeId) ?? ALL_ARCHETYPES[0];

    const buildPool = (list: ArchetypeDef[], suffix: string): WizardQuestion[] => {
      const out: WizardQuestion[] = [];
      for (const a of list) {
        for (const pi of a.practiceItems) {
          const q = practiceItemToQuestion(pi, a, suffix);
          if (q) out.push(q);
        }
      }
      return out;
    };

    const peers = ALL_ARCHETYPES.filter((a) => a.id !== arch.id && a.branch === arch.branch).concat(
      ALL_ARCHETYPES.filter((a) => a.id !== arch.id && a.branch !== arch.branch),
    );

    const ownPractice = buildPool([arch], 'p');
    const peerPractice = buildPool(peers, 'p');

    // Practice (5): Anchor with 2 from this lesson + diverse MOE formats (Map Pin, Cause & Effect, Chronological, Who/Complete, MCQ)
    const pAnchor = pickDiverseQuestions(ownPractice, 'social', 2);
    const pExclude = new Set(pAnchor.map((q) => q.baseId ?? q.id));
    const pFormats = new Set(pAnchor.map((q) => q.formatBadge));
    const pRest = pickDiverseQuestions(peerPractice, 'social', 5 - pAnchor.length, pExclude, pFormats);
    const practice5 = [...pAnchor, ...pRest].slice(0, 5);

    // Exam (5): Strictly separate items, covering all 5 real MOE Social formats
    const examExclude = new Set(practice5.map((q) => q.baseId ?? q.id));
    const ownExam = buildPool([arch], 'e');
    const peerExam = buildPool(peers, 'e');
    const eAnchor = pickDiverseQuestions(ownExam, 'social', 1, examExclude);
    const eExclude2 = new Set([...examExclude, ...eAnchor.map((q) => q.baseId ?? q.id)]);
    const eFormats = new Set(eAnchor.map((q) => q.formatBadge));
    const eRest = pickDiverseQuestions(peerExam, 'social', 5 - eAnchor.length, eExclude2, eFormats);
    const exam5 = [...eAnchor, ...eRest].slice(0, 5);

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
  }, [params]);

  if (!params || !lesson) return null;
  return <GuidedMissionWizard params={params} lesson={lesson} />;
};
