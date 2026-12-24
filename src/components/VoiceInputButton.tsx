import React, {useRef, useState} from 'react';
import {Loader2, Mic, Square} from 'lucide-react';
import {apiUrl} from '../lib/apiConfig';

interface VoiceInputButtonProps {
  onTranscript: (text: string) => void;
  promptHint?: string;
  disabled?: boolean;
  label?: string;
}

async function computeAudioRms(blob: Blob): Promise<number> {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
    if (!AudioCtx) return 0.05;
    const ctx = new AudioCtx();
    const arrayBuf = await blob.arrayBuffer();
    const decoded = await ctx.decodeAudioData(arrayBuf.slice(0));
    const channel = decoded.getChannelData(0);
    let sumSq = 0;
    const step = Math.max(1, Math.floor(channel.length / 4000));
    let count = 0;
    for (let i = 0; i < channel.length; i += step) {
      sumSq += channel[i] * channel[i];
      count++;
    }
    await ctx.close();
    return Math.sqrt(sumSq / Math.max(1, count));
  } catch {
    return 0.05;
  }
}

export const VoiceInputButton: React.FC<VoiceInputButtonProps> = ({
  onTranscript,
  promptHint = 'دراسات اجتماعية الصف الثالث الإعدادي مصر محمد علي أحمد عرابي أمريكا الشمالية أستراليا',
  disabled = false,
  label = 'Speak',
}) => {
  const [status, setStatus] = useState<'idle' | 'recording' | 'transcribing'>('idle');
  const [errorAr, setErrorAr] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const stopRecording = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  };

  const startRecording = async () => {
    setErrorAr(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setErrorAr('الميكروفون غير مدعوم هنا — اكتب إجابتك مباشرة.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({audio: true});
      streamRef.current = stream;
      chunksRef.current = [];
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : MediaRecorder.isTypeSupported('audio/mp4')
            ? 'audio/mp4'
            : '';
      const recorder = mimeType ? new MediaRecorder(stream, {mimeType}) : new MediaRecorder(stream);
      recorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        setStatus('transcribing');
        try {
          const finalMime = mimeType || recorder.mimeType || 'audio/webm';
          const audioBlob = new Blob(chunksRef.current, {type: finalMime});
          if (audioBlob.size < 600) {
            setErrorAr('التسجيل قصير جداً — حاول تتكلم أوضح.');
            setStatus('idle');
            return;
          }

          // Anti-hallucination guard 1: RMS silence check before upload
          const rms = await computeAudioRms(audioBlob);
          if (rms < 0.006) {
            setErrorAr('ما وصلش صوت واضح للميكروفون — قرب شوية وجرب تاني.');
            setStatus('idle');
            return;
          }

          const bytes = new Uint8Array(await audioBlob.arrayBuffer());
          let binary = '';
          const chunkSize = 0x8000;
          for (let i = 0; i < bytes.length; i += chunkSize) {
            binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
          }
          const audioBase64 = btoa(binary);

          const res = await fetch(apiUrl('/api/stt'), {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({
              audioBase64,
              mimeType: finalMime,
              language: 'ar',
              promptHint: promptHint.slice(0, 200),
            }),
          });
          if (!res.ok) {
            throw new Error(`STT ${res.status}`);
          }
          const data = (await res.json()) as {text?: string; transcript?: string};
          const clean = (data.text || data.transcript || '').trim();
          if (!clean) {
            setErrorAr('ما سمعناش كلام واضح — اكتب أو جرّب تسجّل تاني.');
          } else {
            onTranscript(clean);
          }
        } catch {
          setErrorAr('خدمة تحويل الصوت مشغولة حالياً — تقدر تكتب إجابتك على طول.');
        } finally {
          setStatus('idle');
        }
      };

      recorder.start();
      setStatus('recording');
    } catch {
      setErrorAr('اسمح باستخدام الميكروفون أو اكتب إجابتك مباشرة.');
      setStatus('idle');
    }
  };

  if (disabled) return null;

  return (
    <div className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={status === 'recording' ? stopRecording : startRecording}
        disabled={status === 'transcribing'}
        className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold min-h-[44px] border transition-colors ${
          status === 'recording'
            ? 'bg-amber-500/20 text-amber-200 border-amber-400'
            : 'bg-slate-800 hover:bg-slate-700 text-sky-300 border-slate-700'
        }`}
        aria-label={status === 'recording' ? 'Stop recording' : 'Dictate Arabic answer'}
      >
        {status === 'transcribing' ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : status === 'recording' ? (
          <Square className="w-3.5 h-3.5 fill-current" />
        ) : (
          <Mic className="w-4 h-4" />
        )}
        {status === 'recording' ? (
          <span>Stop</span>
        ) : status === 'transcribing' ? (
          <span>Transcribing...</span>
        ) : label ? (
          <span>{label}</span>
        ) : null}
      </button>
      {errorAr && (
        <span className="text-[11px] text-amber-300" dir="rtl">
          {errorAr}
        </span>
      )}
    </div>
  );
};
