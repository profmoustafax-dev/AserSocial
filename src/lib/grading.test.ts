import {describe, it} from 'node:test';
import assert from 'node:assert/strict';
import {ALL_ARCHETYPES, SCAFFOLDED_MOCK_ITEMS} from '../data/curriculumIndex.ts';
import {SEALED_MIRROR_MODELS} from '../data/sealedMirrors.ts';
import {
  buildOfflineDailyPlan,
  computeDaysUntilExam,
  gradePracticeItem,
  gradeSealedMirrorExam,
  gradeWrittenAnswer,
  normalizeArabic,
} from './grading.ts';

describe('Project Aser Social Studies — Deterministic Grading & Curriculum Integrity', () => {
  it('normalizes Arabic orthographic variants, tashkeel, and Eastern digits', () => {
    assert.equal(normalizeArabic('أَحمَد عُرَابي ١٨٨١م'), 'احمد عرابي 1881م');
    assert.equal(normalizeArabic('القناة — السويس، إنجليزية!'), 'القناه السويس انجليزيه');
    assert.equal(normalizeArabic('مصطفى كامل'), 'مصطفي كامل');
  });

  it('all 3 Sealed Mirror Models sum strictly to 20.0 marks (10.0 Geography + 10.0 History)', () => {
    assert.equal(SEALED_MIRROR_MODELS.length, 3);
    for (const model of SEALED_MIRROR_MODELS) {
      const geoSum = model.questions
        .filter((q) => q.branch === 'geography')
        .reduce((s, q) => s + q.marks, 0);
      const histSum = model.questions
        .filter((q) => q.branch === 'history')
        .reduce((s, q) => s + q.marks, 0);

      assert.equal(Number(geoSum.toFixed(2)), 10, `${model.id} geography marks must equal 10`);
      assert.equal(Number(histSum.toFixed(2)), 10, `${model.id} history marks must equal 10`);
      assert.equal(Number((geoSum + histSum).toFixed(2)), 20, `${model.id} total marks must equal 20`);
    }
  });

  it('blank submission on every Sealed Mirror strictly scores 0 / 20 (0%)', () => {
    for (const model of SEALED_MIRROR_MODELS) {
      const result = gradeSealedMirrorExam(model, {});
      assert.equal(result.totalEarned, 0, `${model.id} blank must score 0`);
      assert.equal(result.totalMax, 20);
      assert.equal(result.percent, 0);
      assert.equal(result.geoEarned, 0);
      assert.equal(result.histEarned, 0);
      assert.equal(result.answeredCount, 0);
      assert.ok(result.roiDebrief.length > 0, 'Blank exam must produce prioritized ROI debrief');
      // Verify ROI debrief is sorted descending
      for (let i = 1; i < result.roiDebrief.length; i++) {
        assert.ok(result.roiDebrief[i - 1].roiScore >= result.roiDebrief[i].roiScore);
      }
    }
  });

  it('perfect model answers on Sealed Mirror Model 11 score 20 / 20 (100%)', () => {
    const m11 = SEALED_MIRROR_MODELS[0];
    const answers: Record<number, string> = {};
    for (const q of m11.questions) {
      answers[q.qNum] = q.format === 'written' ? q.modelAnswerAr : q.correctChoice || '';
    }
    const result = gradeSealedMirrorExam(m11, answers);
    assert.equal(result.totalEarned, 20);
    assert.equal(result.percent, 100);
    assert.equal(result.roiDebrief.length, 0);
  });

  it('awards 0.5-mark partial credit on written rubrics and strict 0 on blank', () => {
    const rubric = [
      {id: 'p1', label: 'التربة والزراعة', keywords: ['محاصيل', 'انتاجيه'], marks: 0.5},
      {id: 'p2', label: 'الثروة الحيوانية', keywords: ['الحيوانيه', 'الافات'], marks: 0.5},
    ];
    const blankFb = gradeWrittenAnswer('   ', rubric, 1, 'النموذج', 'فخ', 'صح');
    assert.equal(blankFb.earnedMarks, 0);

    const partialFb = gradeWrittenAnswer('بسبب انخفاض إنتاجية بعض المحاصيل', rubric, 1, 'النموذج', 'فخ', 'صح');
    assert.equal(partialFb.earnedMarks, 0.5);
    assert.equal(partialFb.isPartial, true);

    const fullFb = gradeWrittenAnswer('انخفاض إنتاجية المحاصيل وتراجع الثروة الحيوانية', rubric, 1, 'النموذج', 'فخ', 'صح');
    assert.equal(fullFb.earnedMarks, 1);
    assert.equal(fullFb.isFullCredit, true);
  });

  it('grades map-pin, chronological, and MCQ practice items deterministically', () => {
    const g01Map = ALL_ARCHETYPES[0].practiceItems[0];
    assert.equal(g01Map.format, 'map-pin');
    const fullMap = gradePracticeItem(g01Map, {
      mapAnswers: {
        1: g01Map.mapPins![0].correctAnswer,
        2: g01Map.mapPins![1].correctAnswer,
        3: g01Map.mapPins![2].correctAnswer,
      },
    });
    assert.equal(fullMap.isFullCredit, true);
    assert.equal(fullMap.earnedMarks, g01Map.marks);

    const h01Chrono = ALL_ARCHETYPES.find((a) => a.id === 'H01')!.practiceItems[0];
    assert.equal(h01Chrono.format, 'chronological');
    const correctIds = [...h01Chrono.events!].sort((a, b) => a.orderIndex - b.orderIndex).map((e) => e.id);
    const fullChrono = gradePracticeItem(h01Chrono, {orderedEventIds: correctIds});
    assert.equal(fullChrono.isFullCredit, true);
    const reversedChrono = gradePracticeItem(h01Chrono, {orderedEventIds: [...correctIds].reverse()});
    assert.equal(reversedChrono.isFullCredit, false);
  });

  it('scaffolded mock strictly excludes Models 11-13 and generates valid offline daily plans', () => {
    for (const item of SCAFFOLDED_MOCK_ITEMS) {
      assert.ok(
        !item.sourceModel?.includes('١١') &&
          !item.sourceModel?.includes('١٢') &&
          !item.sourceModel?.includes('١٣'),
        `Scaffolded mock must never leak Models 11-13 (${item.id})`,
      );
    }
    const plan = buildOfflineDailyPlan({}, computeDaysUntilExam(new Date('2026-12-20T09:00:00+02:00')));
    assert.equal(plan.missions.length, 3);
    assert.ok(plan.summaryAr.includes('٢٨') || plan.summaryAr.includes('28'));
  });
});
