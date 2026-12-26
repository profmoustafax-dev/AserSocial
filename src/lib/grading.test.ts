import {describe, it} from 'node:test';
import assert from 'node:assert/strict';
import {ALL_ARCHETYPES, SCAFFOLDED_MOCK_ITEMS} from '../data/curriculumIndex.ts';
import {GEOGRAPHY_ARCHETYPES} from '../data/geographyArchetypes.ts';
import {HISTORY_ARCHETYPES} from '../data/historyArchetypes.ts';
import {TOOL_RESCUES} from '../data/rescues.ts';
import {SEALED_MIRROR_MODELS} from '../data/sealedMirrors.ts';
import {
  buildOfflineDailyPlan,
  computeDaysUntilExam,
  deterministicShuffle,
  gradePracticeItem,
  gradeSealedMirrorExam,
  gradeSealedQuestion,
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

  it('100% of geographyArchetypes, historyArchetypes, rescues, and all 85 sealedMirrors model answers pass', () => {
    const allPractice = [
      ...GEOGRAPHY_ARCHETYPES.flatMap((a) => a.practiceItems),
      ...HISTORY_ARCHETYPES.flatMap((a) => a.practiceItems),
      ...TOOL_RESCUES.flatMap((r) => r.microChecks),
    ];

    for (const item of allPractice) {
      let fb;
      if (item.format === 'map-pin' && item.mapPins) {
        const mapAnswers: Record<number, string> = {};
        for (const p of item.mapPins) mapAnswers[p.pinNumber] = p.correctAnswer;
        fb = gradePracticeItem(item, {mapAnswers});
      } else if (item.format === 'chronological' && item.events) {
        const orderedEventIds = [...item.events].sort((a, b) => a.orderIndex - b.orderIndex).map((e) => e.id);
        fb = gradePracticeItem(item, {orderedEventIds});
      } else if (item.format === 'mcq' || item.format === 'who-did-it') {
        fb = gradePracticeItem(item, {selectedChoice: item.correctChoice || item.modelAnswerAr});
      } else {
        const textAnswer =
          item.acceptedAnswers && item.acceptedAnswers.length > 0
            ? item.acceptedAnswers[0]
            : item.modelAnswerAr;
        fb = gradePracticeItem(item, {textAnswer});
      }
      assert.equal(
        fb.isFullCredit,
        true,
        `Practice item ${item.id} model answer failed: earned ${fb.earnedMarks}/${fb.maxMarks} (missed: ${fb.missedPointLabels.join(', ')})`,
      );
    }

    let totalSealedQs = 0;
    for (const model of SEALED_MIRROR_MODELS) {
      totalSealedQs += model.questions.length;
      const answers: Record<number, string> = {};
      for (const q of model.questions) {
        answers[q.qNum] = q.format === 'written' ? q.modelAnswerAr : q.correctChoice || '';
      }
      const res = gradeSealedMirrorExam(model, answers);
      for (const r of res.results) {
        assert.equal(
          r.isCorrect,
          true,
          `Sealed ${model.id}-Q${r.qNum} model answer failed: earned ${r.earnedMarks}/${r.maxMarks} (missed: ${r.missedPointLabels.join(', ')})`,
        );
      }
      assert.equal(res.totalEarned, 20, `${model.id} must score 20/20 on model answers`);
      assert.equal(res.percent, 100);
    }
    assert.equal(totalSealedQs, 85, 'Expected 85 total questions across Models 11-13');
  });

  it('Wave-1 P0 grader invariants: prompt-echo=0, ignorance=0, hamza-al intact, word-boundary safe, inflections pass', () => {
    // 1) Prompt-echoing scores 0 across all written sealed & practice questions
    for (const model of SEALED_MIRROR_MODELS) {
      for (const q of model.questions) {
        if (q.format !== 'written') continue;
        const res = gradeSealedQuestion(q, q.promptAr);
        assert.equal(
          res.earnedMarks,
          0,
          `Prompt echo on ${model.id}-Q${q.qNum} must score 0, got ${res.earnedMarks}`,
        );
      }
    }

    // 2) Ignorance phrases strictly score 0 even if they contain a rubric keyword like "التعليم"
    const eduRubric = [{id: 'edu', label: 'التعليم', keywords: ['التعليم', 'مدارس'], marks: 1}];
    const ig1 = gradeWrittenAnswer('لا أعرف شيئاً عن التعليم', eduRubric, 1, 'نموذج', 'فخ', 'صح');
    assert.equal(ig1.earnedMarks, 0, '"لا أعرف شيئاً عن التعليم" must score 0');
    const ig2 = gradeWrittenAnswer('مش عارف عن المدارس', eduRubric, 1, 'نموذج', 'فخ', 'صح');
    assert.equal(ig2.earnedMarks, 0, '"مش عارف" must score 0');

    // 3) stripLeadingAl runs BEFORE أ/إ/آ -> ا so ألياف/إلزام are never corrupted to ياف/زام
    const yafRubric = [{id: 'yaf', label: 'ياف', keywords: ['ياف'], marks: 1}];
    assert.equal(
      gradeWrittenAnswer('ألياف النباتات', yafRubric, 1, 'ياف', 'فخ', 'صح').earnedMarks,
      0,
      'ألياف must never be stripped to ياف',
    );
    const zamRubric = [{id: 'zam', label: 'زام', keywords: ['زام'], marks: 1}];
    assert.equal(
      gradeWrittenAnswer('إلزام الفلاحين', zamRubric, 1, 'زام', 'فخ', 'صح').earnedMarks,
      0,
      'إلزام must never be stripped to زام',
    );
    const alyafRubric = [{id: 'alyaf', label: 'ألياف', keywords: ['ألياف'], marks: 1}];
    assert.equal(
      gradeWrittenAnswer('جسور معلقة من ألياف النباتات', alyafRubric, 1, 'ألياف', 'فخ', 'صح').earnedMarks,
      1,
      'ألياف must match ألياف',
    );

    // 4) Word-boundary matching: محمد != مد, مصري != ري, اقتصاد != صد
    assert.equal(
      gradeWrittenAnswer('محمد علي باشا', [{id: 'm', label: 'مد', keywords: ['مد'], marks: 1}], 1, 'مد', '', '').earnedMarks,
      0,
      'محمد must NOT match مد',
    );
    assert.equal(
      gradeWrittenAnswer('الجيش المصري', [{id: 'r', label: 'ري', keywords: ['ري'], marks: 1}], 1, 'ري', '', '').earnedMarks,
      0,
      'مصري must NOT match ري',
    );
    assert.equal(
      gradeWrittenAnswer('تطور الاقتصاد', [{id: 's', label: 'صد', keywords: ['صد'], marks: 1}], 1, 'صد', '', '').earnedMarks,
      0,
      'اقتصاد must NOT match صد',
    );

    // 5) Valid Arabic inflections on model-11-Q14, model-12-Q20, H07-Q2 pass fairly
    const m11q14 = SEALED_MIRROR_MODELS[0].questions.find((q) => q.qNum === 14)!;
    const m11q14Res = gradeSealedQuestion(
      m11q14,
      'أجبرت الدولة الفلاحين على بيع المحاصيل بسعر منخفض فأصبح الفلاح يشعر أنه أجير في أرضه',
    );
    assert.equal(m11q14Res.earnedMarks, m11q14.marks, 'model-11-Q14 valid inflection must pass');

    const m12q20 = SEALED_MIRROR_MODELS[1].questions.find((q) => q.qNum === 20)!;
    const m12q20Res = gradeSealedQuestion(
      m12q20,
      'لم يثق فيه الشعب ولم يختاروه والياً على مصر',
    );
    assert.equal(m12q20Res.earnedMarks, m12q20.marks, 'model-12-Q20 valid inflection must pass');

    const h07q2 = HISTORY_ARCHETYPES.find((a) => a.id === 'H07')!.practiceItems.find((p) => p.id === 'H07-Q2')!;
    const h07q2Res = gradePracticeItem(h07q2, {
      textAnswer:
        'قللت بريطانيا عدد الجيش وسرحت الضباط تحت قيادة إنجليزية، وألغت مجانية التعليم وخفضت الميزانية وأغلقت المدارس',
    });
    assert.equal(h07q2Res.isFullCredit, true, 'H07-Q2 valid inflection must pass');

    // 6) Multi-part who-did-it works without forced em-dash "—"
    const whoFb = gradeWrittenAnswer(
      'مصطفى كامل ومحمد فريد',
      undefined,
      1,
      'مصطفى كامل — محمد فريد',
      'فخ',
      'صح',
      ['مصطفى كامل — محمد فريد'],
    );
    assert.equal(whoFb.isFullCredit, true, 'who-did-it must accept natural Arabic connectors without em-dash');

    // 7) Deterministic shuffling eliminates 100% index-0 bias across MCQs
    let totalMcq = 0;
    let indexZeroCount = 0;
    for (const model of SEALED_MIRROR_MODELS) {
      for (const q of model.questions) {
        if ((q.format === 'mcq' || q.format === 'map-mcq') && q.choices && q.correctChoice) {
          totalMcq++;
          const shuffled = deterministicShuffle(q.choices, `${model.id}-Q${q.qNum}`);
          if (shuffled[0] === q.correctChoice) indexZeroCount++;
        }
      }
    }
    assert.ok(totalMcq >= 20, 'Expected >= 20 sealed MCQ/map-mcq items');
    assert.ok(
      indexZeroCount < totalMcq * 0.5,
      `Expected shuffled index-0 rate < 50%, got ${indexZeroCount}/${totalMcq}`,
    );
  });
});
