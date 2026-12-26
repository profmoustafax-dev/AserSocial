import {apiUrl, assetUrl} from './apiConfig';
import {iosAudioPlayer, unlockIosAudioSync} from './iosAudioPlayback';
import {getOfflineClip, putOfflineClip} from './offlineAudioDb';

export type TtsMode = 'ar-EG-male' | 'ar-EG-rescue';
export type PlaybackSpeed = 1 | 1.15 | 1.25 | 1.5;

export interface AudioState {
  status: 'idle' | 'loading' | 'playing' | 'paused' | 'tap-to-play' | 'fallback';
  activeKey: string | null;
  speed: PlaybackSpeed;
  errorMessage: string | null;
}

type Listener = (state: AudioState) => void;

const TTS_TIMEOUT_MS = 90000;

class CairoAudioEngine {
  private audio: HTMLAudioElement | null = null;
  private cache = new Map<string, Blob>();
  private currentObjectUrl: string | null = null;
  private abortController: AbortController | null = null;
  private unlocked = false;
  private listeners = new Set<Listener>();
  private state: AudioState = {
    status: 'idle',
    activeKey: null,
    speed: 1.15,
    errorMessage: null,
  };

  constructor() {
    if (typeof window !== 'undefined') {
      const unlockOnce = () => {
        this.unlock();
        window.removeEventListener('pointerdown', unlockOnce);
      };
      window.addEventListener('pointerdown', unlockOnce, {passive: true});
    }
  }

  private ensureAudio(): HTMLAudioElement {
    if (!this.audio) {
      this.audio = new Audio();
      this.audio.preload = 'auto';
      this.applyPlaybackRate(this.audio, this.state.speed);
      this.audio.addEventListener('ended', () => {
        this.setState({status: 'idle', activeKey: null, errorMessage: null});
      });
      this.audio.addEventListener('error', () => {
        this.setState({
          status: 'fallback',
          errorMessage: 'الصوت المباشر غير متاح الآن — اقرأ الشرح بالعامية القاهرية تحت.',
        });
      });
    }
    return this.audio;
  }

  private applyPlaybackRate(el: HTMLAudioElement, rate: PlaybackSpeed) {
    el.playbackRate = rate;
    el.defaultPlaybackRate = rate;
    const pitchEl = el as HTMLAudioElement & {
      preservesPitch?: boolean;
      mozPreservesPitch?: boolean;
      webkitPreservesPitch?: boolean;
    };
    if ('preservesPitch' in pitchEl) pitchEl.preservesPitch = true;
    if ('mozPreservesPitch' in pitchEl) pitchEl.mozPreservesPitch = true;
    if ('webkitPreservesPitch' in pitchEl) pitchEl.webkitPreservesPitch = true;
  }

  public unlock() {
    unlockIosAudioSync();
    this.unlocked = true;
  }

  public getState(): AudioState {
    return this.state;
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private setState(patch: Partial<AudioState>) {
    this.state = {...this.state, ...patch};
    this.listeners.forEach((l) => l(this.state));
  }

  public setSpeed(speed: PlaybackSpeed) {
    this.setState({speed});
    iosAudioPlayer.setPlaybackRate(speed);
  }

  public stop() {
    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }
    iosAudioPlayer.stop(true);
    this.setState({status: 'idle', activeKey: null, errorMessage: null});
  }

  public togglePause() {
    unlockIosAudioSync();
    if (this.state.status === 'playing') {
      iosAudioPlayer.pause();
      this.setState({status: 'paused'});
    } else if (this.state.status === 'paused' || this.state.status === 'tap-to-play') {
      void iosAudioPlayer.resume().then((ok) => {
        if (ok) {
          this.setState({status: 'playing', errorMessage: null});
        } else {
          this.setState({status: 'tap-to-play'});
        }
      });
    }
  }

  private resolveStaticUrl(cacheKey: string): string | null {
    const m = cacheKey.match(/([GH]\d{2})|((?:model|guide|rescue)[_-]?[A-Za-z0-9]+)/i);
    if (!m) return null;
    if (m[1]) return assetUrl(`subjects/social-prep3/audio/${m[1].toUpperCase()}.m4a`);
    return assetUrl(`subjects/social-prep3/audio/${cacheKey.replace(/^arch-/, '')}.m4a`);
  }

  public async playScript(cacheKey: string, text: string, mode: TtsMode = 'ar-EG-male'): Promise<void> {
    // MUST unlock Web Audio synchronously inside user tap BEFORE any await!
    unlockIosAudioSync();

    if (this.state.activeKey === cacheKey && this.state.status === 'playing') {
      this.togglePause();
      return;
    }
    if (this.state.activeKey === cacheKey && this.state.status === 'paused') {
      this.togglePause();
      return;
    }

    this.stop();
    const fullKey = `${mode}::${cacheKey}`;
    const staticUrl = this.resolveStaticUrl(cacheKey);
    this.setState({status: 'loading', activeKey: cacheKey, errorMessage: null});

    try {
      let blob = this.cache.get(fullKey) ?? (await getOfflineClip(fullKey)) ?? undefined;
      if (blob) {
        this.cache.set(fullKey, blob);
      }

      // 1. Try pre-generated static .m4a file before live /api/tts!
      if (!blob && staticUrl) {
        try {
          const sres = await fetch(staticUrl);
          const sct = (sres.headers.get('content-type') || '').toLowerCase();
          if (sres.ok && (sct.startsWith('audio/') || sct.includes('mp4') || sct.includes('octet-stream'))) {
            const sb = await sres.blob();
            if (sb.size > 512) {
              blob = sb;
              this.cache.set(fullKey, blob);
              void putOfflineClip(fullKey, blob);
            }
          }
        } catch {
          // Fall through to live /api/tts
        }
      }

      if (!blob) {
        this.abortController = new AbortController();
        const timer = setTimeout(() => this.abortController?.abort(), TTS_TIMEOUT_MS);
        try {
          const res = await fetch(apiUrl('/api/tts'), {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({
              text,
              mode,
              subjectId: 'social-prep3',
              studentAlias: 'Aser',
              voiceVariant: mode === 'ar-EG-rescue' ? 'Charon' : 'Orus',
              voice: mode === 'ar-EG-rescue' ? 'Charon' : 'Orus',
            }),
            signal: this.abortController.signal,
          });
          const ct = res.headers.get('content-type') || '';
          if (!res.ok || !ct.startsWith('audio/')) {
            throw new Error(`TTS returned ${res.status} (${ct || 'non-audio'})`);
          }
          blob = await res.blob();
          if (blob.size < 256) {
            throw new Error('Empty audio buffer');
          }
          this.cache.set(fullKey, blob);
          void putOfflineClip(fullKey, blob);
        } finally {
          clearTimeout(timer);
          this.abortController = null;
        }
      }

      const started = await iosAudioPlayer.play({
        blob,
        staticUrl,
        playbackRate: this.state.speed,
        onPlay: () => {
          this.setState({status: 'playing', activeKey: cacheKey, errorMessage: null});
        },
        onPause: () => {
          if (this.state.activeKey === cacheKey && this.state.status === 'playing') {
            this.setState({status: 'paused'});
          }
        },
        onEnded: () => {
          if (this.state.activeKey === cacheKey) {
            this.setState({status: 'idle', activeKey: null, errorMessage: null});
          }
        },
        onError: () => {
          this.setState({
            status: 'fallback',
            activeKey: cacheKey,
            errorMessage: 'الصوت المباشر غير متاح الآن — اقرأ شرح الأخ الكبير الكامل تحت.',
          });
        },
      });
      if (!started) {
        throw new Error('Audio playback failed');
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        this.setState({status: 'idle', activeKey: null, errorMessage: null});
        return;
      }
      this.setState({
        status: 'fallback',
        activeKey: cacheKey,
        errorMessage: 'الصوت المباشر غير متاح الآن — اقرأ شرح الأخ الكبير الكامل تحت.',
      });
    }
  }
}

export const audioEngine = new CairoAudioEngine();
