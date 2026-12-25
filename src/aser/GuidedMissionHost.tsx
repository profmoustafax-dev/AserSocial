import React, { useMemo } from 'react';
import { ALL_ARCHETYPES, getArchetypeById } from '../data/curriculumIndex';
import { ZoomableWhiteboard } from '../components/whiteboards/ZoomableWhiteboard';
import { CairoAudioPlayer } from '../components/CairoAudioPlayer';
import { parseDrop } from './contract';
import {
  GuidedMissionWizard,
  type WizardExamQuestion,
  type WizardLessonBundle,
  type WizardPracticeQuestion,
} from './GuidedMissionWizard';
import type { ArchetypeDef, PracticeItem } from '../types/curriculum';

function itemToMcqs(item: PracticeItem, arch: ArchetypeDef): WizardPracticeQuestion[] {
  const out: WizardPracticeQuestion[] = [];
  if (item.choices && item.choices.length >= 2 && item.correctChoice) {
    const idx = Math.max(0, item.choices.indexOf(item.correctChoice));
    out.push({
      id: item.id,
      prompt: item.promptAr,
      options: item.choices,
      correctIndex: idx,
      hint: arch.trapBoxAr,
      whyRight: item.correctFeedbackAr,
      whyWrong: `${item.trapFeedbackAr} — الإجابة الصحيحة: ${item.correctChoice}.`,
      dir: 'rtl',
    });
  } else if (item.mapPins && item.mapPins.length > 0) {
    for (const pin of item.mapPins) {
      const idx = Math.max(0, pin.choices.indexOf(pin.correctAnswer));
      out.push({
        id: `${item.id}-p${pin.pinNumber}`,
        context: arch.titleAr,
        prompt: `على الخريطة — اختر الظاهرة الصحيحة: ${pin.label}`,
        options: pin.choices,
        correctIndex: idx,
        hint: arch.trapBoxAr,
        whyRight: item.correctFeedbackAr,
        whyWrong: `${pin.trapNoteAr ?? item.trapFeedbackAr} — الإجابة الصحيحة: ${pin.correctAnswer}.`,
        dir: 'rtl',
      });
    }
  } else if (item.scaffoldChips && item.scaffoldChips.length >= 2) {
    const distractors = [
      'بسبب بُعد المنطقة عن خطوط الطول الرئيسية فقط',
      'بسبب قلة عدد السكان وانعدام الموارد الطبيعية',
    ];
    const options = [item.modelAnswerAr, ...distractors];
    out.push({
      id: item.id,
      prompt: item.promptAr,
      options,
      correctIndex: 0,
      hint: item.scaffoldChips.join(' + '),
      whyRight: item.correctFeedbackAr,
      whyWrong: `${item.trapFeedbackAr} — الإجابة النموذجية: ${item.modelAnswerAr}`,
      dir: 'rtl',
    });
  }
  return out;
}

export const GuidedMissionHost: React.FC = () => {
  const params = useMemo(() => parseDrop(window.location.search), []);

  const lesson = useMemo<WizardLessonBundle | null>(() => {
    if (!params) return null;
    const arch = getArchetypeById(params.archetypeId) ?? ALL_ARCHETYPES[0];

    const ownQs: WizardPracticeQuestion[] = [];
    for (const pi of arch.practiceItems) {
      ownQs.push(...itemToMcqs(pi, arch));
    }

    const peerQs: WizardPracticeQuestion[] = [];
    const peers = ALL_ARCHETYPES.filter((a) => a.id !== arch.id && a.branch === arch.branch).concat(
      ALL_ARCHETYPES.filter((a) => a.id !== arch.id && a.branch !== arch.branch),
    );
    for (const p of peers) {
      for (const pi of p.practiceItems) {
        const qs = itemToMcqs(pi, p);
        if (qs.length > 0) peerQs.push(qs[0]);
      }
      if (peerQs.length >= 8) break;
    }

    const allCombined = [...ownQs, ...peerQs];
    const practice2 = allCombined.slice(0, 2);
    const exam5: WizardExamQuestion[] = allCombined.slice(2, 7).map((q, i) => ({
      id: `${q.id}-ex-${i}`,
      context: q.context,
      prompt: q.prompt,
      options: q.options,
      correctIndex: q.correctIndex,
      explanation: q.whyRight,
      dir: 'rtl',
    }));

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
      practice2,
      exam5,
    };
  }, [params]);

  if (!params || !lesson) return null;
  return <GuidedMissionWizard params={params} lesson={lesson} />;
};
