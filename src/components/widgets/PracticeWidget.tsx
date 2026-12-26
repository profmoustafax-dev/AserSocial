import React, {useEffect, useMemo, useState} from 'react';
import {ArrowDown, ArrowUp, CheckCircle2, HelpCircle, RotateCcw, ShieldAlert, Wrench} from 'lucide-react';
import {deterministicShuffle, gradePracticeItem, type PracticeSubmission} from '../../lib/grading';
import type {PracticeItem, WiseFeedback} from '../../types/curriculum';
import {ZoomableWhiteboard} from '../whiteboards/ZoomableWhiteboard';
import {VoiceInputButton} from '../VoiceInputButton';

interface PracticeWidgetProps {
  item: PracticeItem;
  fadeLevel?: 3 | 2 | 1 | 0;
  allowHint?: boolean;
  allowVoice?: boolean;
  onGraded: (feedback: WiseFeedback, hintUsed: boolean) => void;
  onOpenRescue?: (rescueId: string) => void;
  showNextButton?: boolean;
  nextLabel?: string;
  onNext?: () => void;
}

export const PracticeWidget: React.FC<PracticeWidgetProps> = ({
  item,
  fadeLevel = 2,
  allowHint = true,
  allowVoice = true,
  onGraded,
  onOpenRescue,
  showNextButton = false,
  nextLabel = 'Next Question',
  onNext,
}) => {
  const [selectedChoice, setSelectedChoice] = useState<string>('');
  const [textAnswer, setTextAnswer] = useState<string>('');
  const [mapAnswers, setMapAnswers] = useState<Record<number, string>>({});
  const [activePin, setActivePin] = useState<number | null>(item.mapPins?.[0]?.pinNumber ?? null);
  const [orderedEventIds, setOrderedEventIds] = useState<string[]>([]);
  const [hintUnlocked, setHintUnlocked] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<WiseFeedback | null>(null);

  // Deterministic initial scrambled order for chronological events (avoid already-sorted order)
  const scrambledEvents = useMemo(() => {
    if (!item.events) return [];
    const copy = [...item.events];
    if (copy.length >= 4) {
      return [copy[2], copy[0], copy[3], copy[1]];
    }
    return copy.reverse();
  }, [item]);

  // Deterministically shuffle MCQ / who-did-it choices by item.id to eliminate index-0 answer bias
  const shuffledChoices = useMemo(() => {
    if (!item.choices) return [];
    return deterministicShuffle(item.choices, `choice-${item.id}`);
  }, [item.id, item.choices]);

  // Deterministically shuffle map-pin choices per pinNumber to eliminate index-0 answer bias
  const shuffledPinChoices = useMemo(() => {
    const map: Record<number, string[]> = {};
    if (!item.mapPins) return map;
    for (const pin of item.mapPins) {
      map[pin.pinNumber] = deterministicShuffle(pin.choices, `pin-${item.id}-${pin.pinNumber}`);
    }
    return map;
  }, [item.id, item.mapPins]);

  // Reset local inputs whenever item changes
  useEffect(() => {
    setSelectedChoice('');
    setTextAnswer('');
    setMapAnswers({});
    setActivePin(item.mapPins?.[0]?.pinNumber ?? null);
    setOrderedEventIds([]);
    setHintUnlocked(false);
    setFeedback(null);
  }, [item]);

  const handleSubmit = () => {
    const sub: PracticeSubmission = {
      selectedChoice,
      textAnswer,
      mapAnswers,
      orderedEventIds,
      hintUsed: hintUnlocked,
    };
    const fb = gradePracticeItem(item, sub);
    setFeedback(fb);
    onGraded(fb, hintUnlocked);
  };

  const handleToggleEvent = (eventId: string) => {
    if (feedback) return;
    setOrderedEventIds((prev) =>
      prev.includes(eventId) ? prev.filter((id) => id !== eventId) : [...prev, eventId],
    );
  };

  const moveOrderedEvent = (idx: number, dir: -1 | 1) => {
    if (feedback) return;
    setOrderedEventIds((prev) => {
      const nextIdx = idx + dir;
      if (nextIdx < 0 || nextIdx >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      copy.splice(nextIdx, 0, moved);
      return copy;
    });
  };

  const pinStatuses = useMemo(() => {
    const map: Record<number, 'answered' | 'correct' | 'wrong'> = {};
    if (!item.mapPins) return map;
    for (const pin of item.mapPins) {
      if (feedback) {
        map[pin.pinNumber] = feedback.matchedPointIds.includes(`pin-${pin.pinNumber}`)
          ? 'correct'
          : 'wrong';
      } else if (mapAnswers[pin.pinNumber]) {
        map[pin.pinNumber] = 'answered';
      }
    }
    return map;
  }, [item.mapPins, mapAnswers, feedback]);

  const showScaffoldChips =
    (item.format === 'cause-effect' || item.format === 'correct-underlined') &&
    item.scaffoldChips &&
    item.scaffoldChips.length > 0 &&
    (fadeLevel >= 2 || hintUnlocked);

  const variantBadge =
    item.variantLabel === 'guiding-model'
      ? 'Guiding Model'
      : item.variantLabel === 'isomorphic-clone'
        ? 'Unseen Clone'
        : 'Transfer Check';

  return (
    <div className="rounded-xl bg-slate-800/75 border border-slate-700/80 p-4 space-y-4">
      {/* Header Metadata Line (unboxed clean separator discipline) */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-sky-300">{variantBadge}</span>
          <span>·</span>
          <span className="font-mono-num text-slate-200">{item.marks} Marks</span>
          {item.sourceModel && (
            <>
              <span>·</span>
              <span dir="rtl">{item.sourceModel}</span>
            </>
          )}
        </div>

        {allowHint && !hintUnlocked && !feedback && (
          <button
            type="button"
            onClick={() => setHintUnlocked(true)}
            className="inline-flex items-center gap-1.5 text-xs text-amber-300 hover:text-amber-200 font-semibold py-1"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Unlock Hint (Max {Math.max(0.5, item.marks - 0.5)}/{item.marks})</span>
          </button>
        )}
      </div>

      {/* Question Prompt */}
      <h3 className="text-base sm:text-lg font-bold text-slate-50 leading-relaxed" dir="rtl">
        {item.promptAr}
      </h3>

      {/* Hint Banner if unlocked */}
      {hintUnlocked && (
        <div className="rounded-lg bg-amber-950/35 border border-amber-500/40 px-3 py-2.5 text-xs text-amber-200 leading-6" dir="rtl">
          <span className="font-bold">تلميح سريع: </span>
          {item.trapFeedbackAr}
        </div>
      )}

      {/* 1) MAP-PIN WIDGET */}
      {item.format === 'map-pin' && item.mapPins && (
        <div className="space-y-3">
          {item.mapVisualId && (
            <ZoomableWhiteboard
              visualId={item.mapVisualId}
              captionAr="اضغط على الرقم في الخريطة أو اختره بالأسفل"
              activePin={activePin}
              pinStatuses={pinStatuses}
              onPinClick={(n) => setActivePin(n)}
              hideLabelsForExam
              compact
            />
          )}

          {/* Pin Tabs */}
          <div className="grid grid-cols-3 gap-2">
            {item.mapPins.map((pin) => {
              const selected = mapAnswers[pin.pinNumber];
              const isAct = activePin === pin.pinNumber;
              return (
                <button
                  key={pin.pinNumber}
                  type="button"
                  onClick={() => setActivePin(pin.pinNumber)}
                  className={`min-h-[48px] px-2 py-2 rounded-lg border text-xs font-bold transition-colors flex flex-col items-center justify-center ${
                    isAct
                      ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                      : selected
                        ? 'bg-slate-900 border-emerald-500/50 text-emerald-300'
                        : 'bg-slate-900/80 border-slate-700 text-slate-300'
                  }`}
                >
                  <span className="font-mono-num">رقم ({pin.pinNumber})</span>
                  <span className="text-[11px] font-normal truncate max-w-full" dir="rtl">
                    {selected || 'اختر...'}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Choices for active pin */}
          {item.mapPins
            .filter((p) => p.pinNumber === (activePin ?? item.mapPins![0].pinNumber))
            .map((pin) => (
              <div key={pin.pinNumber} className="space-y-2 pt-1" dir="rtl">
                <div className="text-xs font-semibold text-slate-300">
                  اختر مدلول رقم ({pin.pinNumber}) — {pin.label}:
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {(shuffledPinChoices[pin.pinNumber] ?? pin.choices).map((ch) => {
                    const isPicked = mapAnswers[pin.pinNumber] === ch;
                    return (
                      <button
                        key={ch}
                        type="button"
                        disabled={Boolean(feedback)}
                        onClick={() => {
                          setMapAnswers((prev) => ({...prev, [pin.pinNumber]: ch}));
                          // Advance automatically to next unanswered pin
                          const nextUnanswered = item.mapPins?.find(
                            (p) => p.pinNumber !== pin.pinNumber && !mapAnswers[p.pinNumber],
                          );
                          if (nextUnanswered) setActivePin(nextUnanswered.pinNumber);
                        }}
                        className={`min-h-[48px] px-3 py-2 rounded-lg border text-sm font-semibold text-right transition-colors ${
                          isPicked
                            ? 'bg-sky-500/20 border-sky-400 text-sky-100'
                            : 'bg-slate-900/80 border-slate-700 text-slate-200 hover:border-slate-500'
                        }`}
                      >
                        {ch}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
        </div>
      )}

      {/* 2) CHRONOLOGICAL ORDER WIDGET (Tap-first, zero drag traps) */}
      {item.format === 'chronological' && item.events && (
        <div className="space-y-3" dir="rtl">
          <div className="text-xs text-slate-300">
            اضغط على الأحداث بالترتيب من <span className="text-sky-300 font-bold">الأقدم (١)</span> إلى{' '}
            <span className="text-emerald-300 font-bold">الأحدث ({item.events.length})</span>:
          </div>

          {/* Selected Sequence Slots */}
          <div className="space-y-2">
            {orderedEventIds.map((id, idx) => {
              const ev = item.events!.find((e) => e.id === id);
              if (!ev) return null;
              return (
                <div
                  key={id}
                  className="flex items-center justify-between gap-2 rounded-lg bg-sky-950/40 border border-sky-500/50 px-3 py-2 min-h-[48px]"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-6 h-6 rounded-full bg-sky-500 text-slate-950 font-mono-num text-xs font-bold flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <span className="text-sm font-semibold text-slate-100">{ev.label}</span>
                  </div>
                  {!feedback && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => moveOrderedEvent(idx, -1)}
                        disabled={idx === 0}
                        className="p-1.5 rounded bg-slate-800 text-slate-300 disabled:opacity-30 min-h-[36px] min-w-[36px] flex items-center justify-center"
                        aria-label="Move up"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveOrderedEvent(idx, 1)}
                        disabled={idx === orderedEventIds.length - 1}
                        className="p-1.5 rounded bg-slate-800 text-slate-300 disabled:opacity-30 min-h-[36px] min-w-[36px] flex items-center justify-center"
                        aria-label="Move down"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleEvent(id)}
                        className="px-2 py-1 rounded bg-slate-800 text-amber-300 text-xs font-semibold min-h-[36px]"
                      >
                        إزالة
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Remaining Unplaced Event Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {scrambledEvents
              .filter((ev) => !orderedEventIds.includes(ev.id))
              .map((ev) => (
                <button
                  key={ev.id}
                  type="button"
                  disabled={Boolean(feedback)}
                  onClick={() => handleToggleEvent(ev.id)}
                  className="min-h-[48px] px-3 py-2.5 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-right text-sm font-semibold text-slate-200 transition-colors"
                >
                  + {ev.label}
                </button>
              ))}
          </div>

          {orderedEventIds.length > 0 && !feedback && (
            <button
              type="button"
              onClick={() => setOrderedEventIds([])}
              className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>إعادة الترتيب</span>
            </button>
          )}
        </div>
      )}

      {/* 3) MCQ & WHO-DID-IT WIDGET */}
      {(item.format === 'mcq' || item.format === 'who-did-it') && shuffledChoices.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5" dir="rtl">
          {shuffledChoices.map((ch) => {
            const isSelected = selectedChoice === ch;
            return (
              <button
                key={ch}
                type="button"
                disabled={Boolean(feedback)}
                onClick={() => setSelectedChoice(ch)}
                className={`min-h-[50px] px-3.5 py-3 rounded-lg border text-right text-sm font-semibold transition-colors ${
                  isSelected
                    ? 'bg-sky-500/20 border-sky-400 text-sky-100'
                    : 'bg-slate-900/85 border-slate-700 text-slate-200 hover:border-slate-500'
                }`}
              >
                {ch}
              </button>
            );
          })}
        </div>
      )}

      {/* 4) CAUSE-EFFECT & CORRECT-UNDERLINED WRITTEN WIDGET */}
      {(item.format === 'cause-effect' || item.format === 'correct-underlined') && (
        <div className="space-y-2.5" dir="rtl">
          {item.underlinedTerm && (
            <div className="text-xs text-amber-300 bg-amber-950/30 border border-amber-500/30 rounded-lg px-3 py-2">
              الكلمة المطلوب تصويبها: <span className="font-bold underline">{item.underlinedTerm}</span>
            </div>
          )}

          {showScaffoldChips && (
            <div className="flex flex-wrap gap-1.5">
              {item.scaffoldChips!.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  disabled={Boolean(feedback)}
                  onClick={() =>
                    setTextAnswer((prev) => (prev.trim() ? `${prev.trim()} ${chip}` : chip))
                  }
                  className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs text-sky-300 font-medium min-h-[38px]"
                >
                  + {chip}
                </button>
              ))}
            </div>
          )}

          <textarea
            value={textAnswer}
            disabled={Boolean(feedback)}
            onChange={(e) => setTextAnswer(e.target.value)}
            rows={item.format === 'correct-underlined' ? 2 : 3}
            placeholder={
              item.format === 'correct-underlined'
                ? 'اكتب التصويب الصحيح هنا...'
                : 'اكتب إجابتك المختصرة هنا (أو اضغط Speak للرد بصوتك بالعربي)...'
            }
            className="w-full rounded-lg bg-slate-900 border border-slate-700 focus:border-sky-400 focus:outline-none px-3.5 py-3 text-base text-slate-100 placeholder:text-slate-500 leading-relaxed"
          />

          {!feedback && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <VoiceInputButton
                disabled={!allowVoice}
                promptHint={`${item.promptAr} ${item.modelAnswerAr}`.slice(0, 180)}
                onTranscript={(spoken) =>
                  setTextAnswer((prev) => (prev.trim() ? `${prev.trim()} ${spoken}` : spoken))
                }
              />
              {textAnswer.trim().length > 0 && (
                <button
                  type="button"
                  onClick={() => setTextAnswer('')}
                  className="text-xs text-slate-400 hover:text-slate-200 px-2 py-1"
                >
                  Clear
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Action Bar */}
      {!feedback ? (
        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={handleSubmit}
            className="w-full sm:w-auto px-6 py-3 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm min-h-[48px] transition-colors"
          >
            Check Answer
          </button>
        </div>
      ) : (
        /* 3-Beat Wise Feedback Card (Emerald for Full Credit, Amber for Diagnostic Trap — NEVER harsh red) */
        <div
          className={`rounded-xl p-4 border space-y-3 ${
            feedback.isFullCredit
              ? 'bg-emerald-950/35 border-emerald-500/50'
              : 'bg-amber-950/35 border-amber-500/50'
          }`}
          dir="rtl"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-bold text-sm">
              {feedback.isFullCredit ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
              ) : (
                <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0" />
              )}
              <span className={feedback.isFullCredit ? 'text-emerald-200' : 'text-amber-200'}>
                {feedback.creditBeatAr}
              </span>
            </div>
            <span className="font-mono-num text-xs font-bold px-2.5 py-1 rounded bg-slate-900/90 text-slate-100 shrink-0">
              {feedback.earnedMarks} / {feedback.maxMarks}
            </span>
          </div>

          <p className="text-sm text-slate-200 leading-relaxed">{feedback.trapBeatAr}</p>
          <p className="text-xs text-sky-300 leading-relaxed font-medium">{feedback.fixBeatAr}</p>

          <div className="rounded-lg bg-slate-900/90 border border-slate-700/80 p-3">
            <div className="text-[11px] font-semibold text-slate-400 mb-1">
              نموذج إجابة الوزارة المعتمد:
            </div>
            <div className="text-sm text-slate-100 leading-relaxed">{feedback.modelAnswerAr}</div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1" dir="ltr">
            <div className="flex flex-wrap items-center gap-2">
              {!feedback.isFullCredit && (
                <button
                  type="button"
                  onClick={() => setFeedback(null)}
                  className="px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-600 text-xs font-bold min-h-[44px]"
                >
                  Self-Correct
                </button>
              )}
              {!feedback.isFullCredit && item.rescueId && onOpenRescue && (
                <button
                  type="button"
                  onClick={() => onOpenRescue(item.rescueId!)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-500/50 text-xs font-bold min-h-[44px]"
                >
                  <Wrench className="w-3.5 h-3.5" />
                  <span>90s Tool Unlock</span>
                </button>
              )}
            </div>

            {showNextButton && onNext && (
              <button
                type="button"
                onClick={onNext}
                className="px-5 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold min-h-[44px]"
              >
                {nextLabel}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
