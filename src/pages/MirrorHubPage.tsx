import React, {useEffect} from 'react';
import {Link} from 'react-router-dom';
import {ArrowLeft, ArrowRight, Clock, Lock, ShieldCheck} from 'lucide-react';
import {SEALED_MIRROR_MODELS} from '../data/sealedMirrors';
import {useAserStore} from '../store/useAserStore';

export const MirrorHubPage: React.FC = () => {
  const sealedResults = useAserStore((s) => s.sealedResults);
  const setScreenContext = useAserStore((s) => s.setScreenContext);

  useEffect(() => {
    setScreenContext({
      currentScreen: 'Sealed Mirror Exams Hub',
      currentArchetypeId: null,
      currentArchetypeTitle: 'امتحانات المرآة المغلقة (النماذج ١١–١٣)',
      currentAudioScript:
        'دي النماذج الرسمية التلاتة المحجوزة للقياس الحقيقي (١١، ١٢، ١٣). كل نموذج ٢٠ درجة في ١٢٠ دقيقة من غير تلميحات ولا صوت، وبعد التسليم بيطلعلك جدول أعلى درجات تقدر تعوّضها.',
      visibleControls: ['Start Model 11', 'Start Model 12', 'Start Model 13', 'Ask Tutor', 'My Plan'],
      isSealedExam: false,
    });
  }, [setScreenContext]);

  return (
    <div className="max-w-5xl mx-auto px-4 py-5 space-y-5">
      <div>
        <Link to="/" className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-sky-300 mb-1">
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Exam Cockpit</span>
        </Link>
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-50">
          Layer 4 — Sealed Guiding-Model Mirror Exams
        </h1>
        <p className="text-sm text-slate-300 mt-1" dir="rtl">
          النماذج الاسترشادية الرسمية ١١ و١٢ و١٣ محجوزة بالكامل للامتحان المغلق: ٢٠ درجة (١٠ جغرافيا + ١٠ تاريخ) · ١٢٠ دقيقة · بدون تلميحات أو صوت، وبعد التسليم بتظهر خطة استرجاع الدرجات حسب العائد.
        </p>
      </div>

      {/* Honesty / Authority Banner */}
      <div className="rounded-xl bg-slate-800/70 border border-slate-700/80 p-3.5 flex items-start gap-3 text-xs text-slate-300">
        <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
        <div dir="rtl">
          <span className="font-bold text-slate-100">توزيع رسمي معتمد (Official MOE Blueprint): </span>
          الامتحانات المغلقة بتقيس جاهزيتك الحقيقية على مواصفات الشهادة الإعدادية (الترم الأول ٢٠٢٦–٢٠٢٧) بدقة — التسليم الفارغ بيتحسب <span className="font-mono-num font-bold text-amber-300">0 / 20</span>، وبعد كل محاولة بيتحسبلك جدول ROI لأسرع درجات تقدر ترفع بيها مجموعك.
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {SEALED_MIRROR_MODELS.map((model) => {
          const prev = sealedResults[model.id];
          return (
            <div
              key={model.id}
              className="rounded-xl bg-slate-800/80 border border-slate-700/80 p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-bold text-emerald-400">
                    <Lock className="w-3.5 h-3.5" />
                    <span>Sealed Model {model.modelNumber}</span>
                  </span>
                  <span className="inline-flex items-center gap-1 text-slate-400 font-mono-num">
                    <Clock className="w-3.5 h-3.5" />
                    <span>120m</span>
                  </span>
                </div>

                <h2 className="text-base font-bold text-slate-50" dir="rtl">
                  {model.titleAr}
                </h2>
                <p className="text-xs text-slate-300 leading-relaxed" dir="rtl">
                  {model.subtitleAr}
                </p>

                <div className="text-xs font-mono-num text-slate-400 pt-1">
                  {model.questions.length} Questions · 10 Geo + 10 Hist = 20 Marks
                </div>

                {prev && (
                  <div className="rounded-lg bg-slate-900/90 border border-slate-700 p-2.5 text-xs flex items-center justify-between">
                    <span className="text-slate-400">Last Attempt</span>
                    <span className="font-mono-num font-bold text-sky-300">
                      {prev.totalEarned} / {prev.totalMax} ({prev.percent}%)
                    </span>
                  </div>
                )}
              </div>

              <Link
                to={`/mirror/${model.id}`}
                className="w-full py-3 px-4 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm min-h-[48px] inline-flex items-center justify-center gap-2 transition-colors"
              >
                <span>{prev ? 'Retake Sealed Mirror' : 'Start Sealed Exam'}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          );
        })}
      </div>
    </div>
  );
};
