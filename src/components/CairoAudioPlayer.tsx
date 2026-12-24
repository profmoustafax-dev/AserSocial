import React, {useEffect, useState} from 'react';
import {ChevronDown, ChevronUp, Loader2, Pause, Play, Square, Volume2} from 'lucide-react';
import {audioEngine, type AudioState, type PlaybackSpeed, type TtsMode} from '../lib/audioEngine';

interface CairoAudioPlayerProps {
  cacheKey: string;
  scriptAr: string;
  mode?: TtsMode;
  titleAr?: string;
  defaultShowTranscript?: boolean;
}

const SPEEDS: PlaybackSpeed[] = [1, 1.15, 1.25, 1.5];

export const CairoAudioPlayer: React.FC<CairoAudioPlayerProps> = ({
  cacheKey,
  scriptAr,
  mode = 'ar-EG-male',
  titleAr = 'شرح صوتي بالعامية القاهرية',
  defaultShowTranscript = false,
}) => {
  const [audioState, setAudioState] = useState<AudioState>(() => audioEngine.getState());
  const [showTranscript, setShowTranscript] = useState(defaultShowTranscript);

  useEffect(() => {
    return audioEngine.subscribe(setAudioState);
  }, []);

  const isThisKey = audioState.activeKey === cacheKey;
  const isPlaying = isThisKey && audioState.status === 'playing';
  const isLoading = isThisKey && audioState.status === 'loading';
  const isPaused = isThisKey && audioState.status === 'paused';
  const isTapToPlay = isThisKey && audioState.status === 'tap-to-play';
  const isFallback = isThisKey && audioState.status === 'fallback';

  useEffect(() => {
    if (isFallback) {
      setShowTranscript(true);
    }
  }, [isFallback]);

  const handlePrimaryClick = () => {
    if (isTapToPlay) {
      audioEngine.togglePause();
      return;
    }
    audioEngine.playScript(cacheKey, scriptAr, mode);
  };

  return (
    <div className="rounded-xl bg-slate-800/80 border border-slate-700/80 p-3 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={handlePrimaryClick}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm min-h-[44px] transition-colors shrink-0"
            aria-label={isPlaying ? 'Pause audio' : 'Play Cairo explanation'}
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : isPlaying ? (
              <Pause className="w-4 h-4" />
            ) : (
              <Play className="w-4 h-4 fill-current" />
            )}
            <span>
              {isLoading
                ? 'Loading...'
                : isPlaying
                  ? 'Pause'
                  : isPaused
                    ? 'Resume'
                    : isTapToPlay
                      ? 'Tap to Play'
                      : 'Listen'}
            </span>
          </button>

          {(isPlaying || isPaused || isLoading) && (
            <button
              type="button"
              onClick={() => audioEngine.stop()}
              className="p-2.5 rounded-lg bg-slate-900 hover:bg-slate-700 text-slate-300 border border-slate-700 min-h-[44px] min-w-[44px] flex items-center justify-center"
              aria-label="Stop audio"
            >
              <Square className="w-4 h-4 fill-current" />
            </button>
          )}

          <div className="min-w-0 hidden sm:block" dir="rtl">
            <div className="text-xs font-semibold text-slate-200 truncate flex items-center gap-1.5">
              <Volume2 className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              <span>{titleAr}</span>
            </div>
          </div>
        </div>

        {/* Speed Selector (defaults to 1.15x) */}
        <div className="flex items-center gap-1 bg-slate-900/90 p-1 rounded-lg border border-slate-700/80">
          {SPEEDS.map((sp) => (
            <button
              key={sp}
              type="button"
              onClick={() => audioEngine.setSpeed(sp)}
              className={`px-2 py-1 rounded text-xs font-mono-num font-semibold min-h-[34px] transition-colors ${
                audioState.speed === sp
                  ? 'bg-sky-500/20 text-sky-300 border border-sky-500/50'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              aria-pressed={audioState.speed === sp}
            >
              {sp === 1 ? '1.0×' : `${sp}×`}
            </button>
          ))}
        </div>
      </div>

      {isFallback && audioState.errorMessage && (
        <div className="text-xs text-amber-300 bg-amber-950/40 border border-amber-500/30 rounded-lg px-3 py-2" dir="rtl">
          {audioState.errorMessage}
        </div>
      )}

      <div className="border-t border-slate-700/60 pt-2">
        <button
          type="button"
          onClick={() => setShowTranscript((v) => !v)}
          className="w-full flex items-center justify-between text-xs text-slate-300 hover:text-sky-300 py-1 font-medium"
          dir="rtl"
        >
          <span>{showTranscript ? 'إخفاء نص الشرح المكتوب' : 'اقرأ نص الشرح بالعامية القاهرية'}</span>
          {showTranscript ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>

        {showTranscript && (
          <p
            className="mt-2 text-sm leading-7 text-slate-200 bg-slate-900/80 rounded-lg p-3 border border-slate-800 whitespace-pre-line"
            dir="rtl"
          >
            {scriptAr}
          </p>
        )}
      </div>
    </div>
  );
};
