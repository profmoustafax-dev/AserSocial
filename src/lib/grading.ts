import {ALL_ARCHETYPES, APP_META, getArchetypeById} from '../data/curriculumIndex';
import type {
  KeyPointRubric,
  PracticeItem,
  RoiDebriefRow,
  SealedExamQuestion,
  SealedMirrorModel,
  WiseFeedback,
} from '../types/curriculum';

export interface PracticeSubmission {
  selectedChoice?: string;
  textAnswer?: string;
  mapAnswers?: Record<number, string>;
  orderedEventIds?: string[];
  hintUsed?: boolean;
}

export interface SealedQuestionResult {
  qNum: number;
  branch: 'geography' | 'history';
  archetypeId: string;
  earnedMarks: number;
  maxMarks: number;
  isCorrect: boolean;
  isBlank: boolean;
  userAnswer: string;
  modelAnswerAr: string;
  matchedPointIds: string[];
  missedPointLabels: string[];
}

export interface SealedMirrorGradeResult {
  modelId: SealedMirrorModel['id'];
  modelNumber: SealedMirrorModel['modelNumber'];
  totalEarned: number;
  totalMax: number;
  percent: number;
  geoEarned: number;
  geoMax: number;
  histEarned: number;
  histMax: number;
  answeredCount: number;
  totalQuestions: number;
  results: SealedQuestionResult[];
  roiDebrief: RoiDebriefRow[];
}

export interface DailyPlanMission {
  id: string;
  type: 'archetype' | 'rescue' | 'mock' | 'mirror';
  targetId: string;
  titleAr: string;
  reasonAr: string;
  durationMin: number;
  roiMarksLabel: string;
  route: string;
}

export interface DailyPlanPayload {
  summaryAr: string;
  generatedAtISO: string;
  source: 'live' | 'offline';
  missions: DailyPlanMission[];
}

const ARABIC_DIACRITICS = /[\u064B-\u065F\u0670\u0640]/g;
const EASTERN_DIGITS = '٠١٢٣٤٥٦٧٨٩';

// Words whose root starts with hamza+lam (أ/إ + ل) so unhamza'd typing (e.g. "الياف", "الزام", "الغاء")
// must NEVER have leading "ال" stripped as a definite article.
const PROTECTED_AL_WORDS = new Set([
  'الياف',
  'الزام',
  'الزمت',
  'الزم',
  'الغاء',
  'الغت',
  'الغي',
  'المانيا',
  'الفي',
  'الام',
  'اليه',
  'اليها',
  'اليهم',
  'الين',
  'الله',
  'الاف',
  'الف',
  'الوان',
  'التزام',
  'التزم',
]);

// 1st-person ignorance / non-answer patterns (never valid Social Studies exam answers)
const IGNORANCE_PATTERNS = [
  /(?:^|\s)(?:لا|ما|لم)\s+(?:اعرف|ادري|اعلم|افهم|اتذكر|افتكر)(?:\s|$)/,
  /(?:^|\s)(?:مش|مو)\s+(?:عارف|فاكر|فاهم|داري)(?:\s|$)/,
  /(?:^|\s)(?:معرفش|ماعرفش|مبعرفش|مشعارف|نسيت|لااعرف|لاادري)(?:\s|$)/,
  /(?:^|\s)(?:idk|dont know|don t know|no idea)(?:\s|$)/,
];

function normalizeOrthography(s: string): string {
  return s
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .toLowerCase();
}

export function deterministicShuffle<T>(items: readonly T[], seedStr: string): T[] {
  const arr = [...items];
  // FNV-1a 32-bit hash -> deterministic Mulberry32 PRNG so MCQ options never stick at index 0
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const nextRand = () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(nextRand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function normalizeArabic(raw: string): string {
  if (!raw) return '';
  let s = raw.trim().replace(ARABIC_DIACRITICS, '');
  // Convert Eastern Arabic digits to ASCII digits
  s = s.replace(/[٠-٩]/g, (ch) => String(EASTERN_DIGITS.indexOf(ch)));
  // Normalize common Arabic orthographic variants
  s = normalizeOrthography(s)
    .replace(/[،؛؟.,!:"'()«»\-–—/\\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return s;
}

function roundHalf(val: number): number {
  return Math.round(val * 2) / 2;
}

function roundQuarter(val: number): number {
  return Math.round(val * 4) / 4;
}

interface AnalyzedToken {
  norm: string;
  forms: Set<string>;
}

/**
 * Tokenizes Arabic text BEFORE hamza normalization so definite-article stripping ("ال")
 * only strips literal plain-alif "\u0627\u0644" and NEVER corrupts hamza-initial roots
 * like "ألياف" -> "ياف" or "إلزام" -> "زام".
 */
function analyzeTokens(raw: string): AnalyzedToken[] {
  if (!raw) return [];
  let cleaned = raw.trim().replace(ARABIC_DIACRITICS, '');
  cleaned = cleaned.replace(/[٠-٩]/g, (ch) => String(EASTERN_DIGITS.indexOf(ch)));
  cleaned = cleaned.replace(/[،؛؟.,!:"'()«»\-–—/\\]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];

  const addSuffixVariants = (base: string, forms: Set<string>) => {
    if (!base) return;
    forms.add(base);
    // Light suffix normalization only when stem remains >= 3 chars (never corrupts 2-letter tokens)
    const longSuffixes = ['تين', 'ان', 'ون', 'ين', 'ات', 'ها', 'هم', 'هن', 'كم', 'نا', 'وا', 'ته', 'وه', 'تي'];
    for (const suf of longSuffixes) {
      if (base.endsWith(suf) && base.length - suf.length >= 3) {
        forms.add(base.slice(0, -suf.length));
      }
    }
    const shortSuffixes = ['ه', 'ت', 'ا', 'ي'];
    for (const suf of shortSuffixes) {
      if (base.endsWith(suf) && base.length - suf.length >= 3) {
        forms.add(base.slice(0, -suf.length));
      }
    }
  };

  const result: AnalyzedToken[] = [];
  for (const rawTok of cleaned.split(' ')) {
    if (!rawTok) continue;
    const norm = normalizeOrthography(rawTok);
    const forms = new Set<string>();
    addSuffixVariants(norm, forms);

    // 1) Proclitic + definite article ("وال", "فال", "بال", "كال") with PLAIN alif only
    if (/^[وفبك]\u0627\u0644/.test(rawTok) && rawTok.length >= 5) {
      const withoutProclitic = normalizeOrthography(rawTok.slice(1));
      if (!PROTECTED_AL_WORDS.has(withoutProclitic)) {
        const bare = normalizeOrthography(rawTok.slice(3));
        addSuffixVariants(bare, forms);
      } else {
        addSuffixVariants(withoutProclitic, forms);
      }
    }

    // 2) "لل" (ل + ال) -> e.g. "للري" -> "ري", "للبناء" -> "بناء", "للعمال" -> "عمال"
    if (rawTok.startsWith('لل') && rawTok.length >= 4) {
      const bare = normalizeOrthography(rawTok.slice(2));
      addSuffixVariants(bare, forms);
    }

    // 3) Leading definite article "ال" with PLAIN alif ("\u0627\u0644") ONLY (never أ/إ/آ + ل)
    if (rawTok.startsWith('\u0627\u0644') && rawTok.length >= 4 && !PROTECTED_AL_WORDS.has(norm)) {
      const bare = normalizeOrthography(rawTok.slice(2));
      addSuffixVariants(bare, forms);
    }

    // 4) Single proclitic ("و", "ف", "ب", "ل", "ك") — keep both original and stripped forms
    if (/^[وفبلك]/.test(rawTok) && rawTok.length >= 3) {
      const subRaw = rawTok.slice(1);
      const subNorm = normalizeOrthography(subRaw);
      addSuffixVariants(subNorm, forms);
      if (subRaw.startsWith('\u0627\u0644') && subRaw.length >= 4 && !PROTECTED_AL_WORDS.has(subNorm)) {
        addSuffixVariants(normalizeOrthography(subRaw.slice(2)), forms);
      }
    }

    result.push({norm, forms});
  }
  return result;
}

// Curated Arabic inflection & conceptual synonym families for Prep 3 Social Studies
const RAW_SYNONYM_GROUPS: string[][] = [
  ['اجير', 'اجيرا', 'مؤجر'],
  ['سعر منخفض', 'اسعار منخفضه', 'سعر تحدده', 'اسعار قليله', 'رخيص', 'رخيصه'],
  ['ارهاق', 'ارهق', 'ارهقهم', 'ارهقه', 'تعب', 'معاناه'],
  ['الزام', 'الزمت', 'فرضت', 'اجبرت', 'اجبار'],
  ['ثقه', 'يثق', 'وثق', 'تأييد', 'تاييد', 'مكانته'],
  ['اختارته', 'اختاروه', 'يختاره', 'يختاروه', 'اختيار', 'توليته', 'توليه', 'يتولي', 'ولوه'],
  ['واليا', 'والي', 'حاكما', 'حاكم', 'حكم مصر'],
  ['تقليص', 'قلصت', 'قللت', 'تخفيض', 'خفضت', 'تقلص', 'تقلصت', 'قله'],
  ['تسريح', 'سرحت', 'فصلت', 'ابعاد', 'ابعدت'],
  ['بريطاني', 'بريطانيين', 'انجليزي', 'انجليزيه', 'انجلترا', 'بريطانيا'],
  ['مجاني', 'مجانيه', 'بالمجان', 'مجان', 'مصروفات', 'بمصروفات'],
  ['سلح', 'اسلحه', 'تسليح', 'تسليحه', 'سلاح'],
  ['اشراف', 'قياده', 'ضابط'],
  ['خشب', 'اخشاب', 'خشبيه'],
  ['نهر', 'انهار'],
  ['شلال', 'شلالات'],
  ['محصول', 'محاصيل'],
  ['جسر', 'جسور'],
  ['قناه', 'قنوات'],
  ['مدرج', 'مدرجات'],
  ['غابه', 'غابات'],
  ['قانون', 'قوانين'],
  ['حريق', 'حرائق'],
  ['شجره', 'اشجار', 'تشجير'],
  ['حملتين', 'حمله', 'حملات'],
  ['حصن', 'حصون'],
  ['مرفا', 'موانئ', 'ميناء', 'ميناءا', 'مواني'],
  ['خليج', 'خلجان'],
  ['خريطه', 'خرائط'],
  ['معدن', 'معادن', 'معدنيه'],
  ['مراعي', 'مراع', 'رعي'],
  ['انخفاض', 'تنخفض', 'ينخفض', 'تراجع', 'تتراجع', 'تدهور', 'تتدهور', 'تدني'],
  ['ارتفاع', 'ترتفع', 'يرتفع', 'زياده', 'ازداد', 'تزايد', 'تفاقم'],
  ['اتساع', 'تتسع', 'واسع', 'واسعه', 'متسع', 'متسعه'],
  ['ضيق', 'ضيقه', 'تضيق'],
  ['اقتراب', 'اقترب', 'قرب', 'قريبه'],
  ['توحيد', 'وحده', 'تلاحم', 'اتحاد'],
  ['اؤيد', 'اوافق', 'موقف ايجابي', 'موقف مشرف', 'موقف عظيم', 'بطولي', 'شجاع', 'ناجح', 'نجح'],
  ['ارفض', 'قرار سلبي', 'قرار خاطئ', 'خطا', 'سلبي', 'سيئ'],
  ['رفض', 'رفضت', 'ترفض'],
  ['عزل', 'عزلت', 'عزله'],
  ['انسحاب', 'انسحبت', 'خروج', 'خرجت', 'رحيل', 'جلاء'],
  ['اختفاء', 'تختفي', 'اختفت', 'انقراض', 'تنقرض'],
  ['توليد', 'انتاج', 'تنتج', 'ينتج'],
  ['كهرومائيه', 'كهربائيه', 'كهرباء'],
  ['كروي', 'كرويه'],
  ['مجهول', 'مجهوله', 'لم يعرفوها'],
  ['اراضي', 'اراض', 'ارض'],
  ['دافعت', 'دفاع', 'حمايه', 'حافظت', 'الحفاظ'],
  ['سيطره', 'سيطرته', 'سيطر'],
  ['ترشيد', 'توفير', 'موفرة', 'موفره'],
  ['وعي', 'توعيه'],
  ['اسراف', 'تبذير', 'انفاق'],
  ['تخلي', 'تخلت'],
  ['اعتقد', 'آمن', 'امن', 'ايمان'],
  ['ابحار', 'ابحر'],
  ['قومي', 'قوميته', 'وطني', 'وطنيه'],
  ['انحياز', 'انحيازه', 'تحيز'],
  ['ترقيه', 'ترقيات', 'ترقي'],
  ['بعثه', 'بعثات'],
  ['مدرسه', 'مدارس'],
  ['مصنع', 'مصانع'],
  ['ترعه', 'ترع', 'ترعتي'],
  ['قنطره', 'قناطر'],
  ['اميه', 'الاميه'],
  ['عمال', 'عامل'],
  ['فقير', 'فقراء'],
  ['موطن', 'مواطن'],
  ['كائن', 'كائنات'],
  ['نبات', 'نباتات'],
  ['حيوان', 'حيوانات', 'حيوانيه'],
  ['ثروه', 'ثروات'],
  ['افه', 'افات'],
  ['صناعه', 'صناعات'],
  ['سفينه', 'سفن'],
  ['محيط', 'محيطين', 'محيطات'],
  ['قرض', 'قروض', 'استدانه', 'ديون', 'دين'],
  ['مندوب', 'مندوبون', 'مندوبين', 'مندوبي'],
  ['ضريبه', 'ضرائب'],
  ['توريث', 'ورث', 'يرث', 'ارث', 'وراثه'],
  ['عبء', 'اعباء', 'فادحه', 'فادح'],
  ['جندي', 'جنود'],
  ['قائد', 'قاده', 'قادتهم'],
  ['انتصار', 'نصر', 'انتصر'],
  ['امتياز', 'امتيازات'],
  ['حريه', 'حريتهم'],
  ['قسري', 'قسرا', 'قسريا', 'اجباري', 'اجباريه', 'سخره'],
  ['رقيق', 'عبيد', 'استعباد'],
  ['دمار', 'تدمير', 'خراب'],
  ['توازن', 'خلل', 'يختل', 'اختلال'],
  ['مناخ', 'مناخيه'],
  ['بيئه', 'بيئيه', 'بيئات'],
  ['تلوث', 'ملوث', 'نظافه'],
  ['محميه', 'محميات'],
  ['اتفاقيه', 'اتفاقيات', 'اتفاق', 'اتفاقات'],
  ['مؤتمر', 'مؤتمرات'],
  ['سنوي', 'سنويه'],
  ['احتجاز', 'تحتجز', 'تحبس', 'حبس'],
  ['صفر', 'التجمد', 'تتجمد'],
  ['توسع', 'توسعت', 'زيادة مساحة'],
];

const SYNONYM_LOOKUP = new Map<string, string[]>();
for (const group of RAW_SYNONYM_GROUPS) {
  const normGroup = group.map((g) => normalizeArabic(g)).filter(Boolean);
  for (const term of normGroup) {
    const existing = SYNONYM_LOOKUP.get(term) || [];
    for (const alt of normGroup) {
      if (!existing.includes(alt)) existing.push(alt);
    }
    SYNONYM_LOOKUP.set(term, existing);
  }
}

const PHRASE_STOPWORDS = new Set(['في', 'من', 'الي', 'علي', 'عن', 'ان', 'او', 'و', 'مع', 'بين', 'ب', 'ل']);

function singleTokenMatches(answerTokens: AnalyzedToken[], kwTok: AnalyzedToken): boolean {
  const kwForms = Array.from(kwTok.forms);
  const minKwLen = Math.min(...kwForms.map((f) => f.length));

  // Direct token-boundary / stem match (SAFE for 2-letter & 3-letter words: NEVER raw substring!)
  for (const aTok of answerTokens) {
    for (const kf of kwForms) {
      if (aTok.forms.has(kf)) return true;
      // Prefix-stem match ONLY when both forms are >= 4 chars (handles verb/possessive inflections cleanly)
      if (kf.length >= 4 && minKwLen >= 3) {
        for (const af of aTok.forms) {
          if (af.length >= 4 && (af.startsWith(kf) || kf.startsWith(af))) {
            // Require at least 70% overlap or >= 4 shared leading chars so unrelated words never collide
            const shorter = Math.min(af.length, kf.length);
            const longer = Math.max(af.length, kf.length);
            if (shorter >= 4 && longer - shorter <= 3) return true;
          }
        }
      }
    }
  }
  return false;
}

function phraseMatchesTokens(answerTokens: AnalyzedToken[], rawPhrase: string): boolean {
  const phraseTokens = analyzeTokens(rawPhrase);
  if (phraseTokens.length === 0) return false;
  if (phraseTokens.length === 1) {
    return singleTokenMatches(answerTokens, phraseTokens[0]);
  }
  const contentTokens = phraseTokens.filter((t) => !PHRASE_STOPWORDS.has(t.norm));
  const required = contentTokens.length > 0 ? contentTokens : phraseTokens;
  return required.every((kt) => singleTokenMatches(answerTokens, kt));
}

function keywordMatchesTokens(answerTokens: AnalyzedToken[], rawKeyword: string): boolean {
  if (!rawKeyword || answerTokens.length === 0) return false;
  if (phraseMatchesTokens(answerTokens, rawKeyword)) return true;

  // Check curated synonym families (strictly via token-boundary matching)
  const normKw = normalizeArabic(rawKeyword);
  const alts = new Set<string>();
  const directAlts = SYNONYM_LOOKUP.get(normKw);
  if (directAlts) directAlts.forEach((a) => alts.add(a));

  // Also look up synonyms for bare/stemmed single-token keyword forms
  const kwTokens = analyzeTokens(rawKeyword);
  if (kwTokens.length === 1) {
    for (const f of kwTokens[0].forms) {
      const fAlts = SYNONYM_LOOKUP.get(f);
      if (fAlts) fAlts.forEach((a) => alts.add(a));
    }
  }

  for (const alt of alts) {
    if (alt !== normKw && phraseMatchesTokens(answerTokens, alt)) {
      return true;
    }
  }
  return false;
}

function acceptedAnswerMatches(answerTokens: AnalyzedToken[], rawAccepted: string): boolean {
  // Support multi-part answers joined by "—" or "-" (e.g. "مصطفى كامل — محمد فريد")
  // so students can connect parts with "و", "،", ",", "-", or space without needing a literal em-dash
  if (/[—–\-،,/]/.test(rawAccepted)) {
    const parts = rawAccepted
      .split(/[—–\-،,/]/)
      .map((p) => p.trim())
      .filter((p) => p.length >= 2);
    if (parts.length >= 2) {
      return parts.every((part) => keywordMatchesTokens(answerTokens, part));
    }
  }
  return keywordMatchesTokens(answerTokens, rawAccepted);
}

export function isIgnoranceAnswer(rawAnswer: string): boolean {
  const normalized = normalizeArabic(rawAnswer);
  if (!normalized) return false;
  return IGNORANCE_PATTERNS.some((re) => re.test(normalized));
}

export function gradeWrittenAnswer(
  rawAnswer: string,
  rubricPoints: KeyPointRubric[] | undefined,
  maxMarks: number,
  modelAnswerAr: string,
  trapFeedbackAr: string,
  correctFeedbackAr: string,
  acceptedAnswers?: string[],
  promptAr?: string,
): WiseFeedback {
  const normalized = normalizeArabic(rawAnswer);

  // Strict zero on blank or trivial single-char noise
  if (!normalized || normalized.length < 2) {
    const missedLabels = (rubricPoints || []).map((p) => p.label);
    return {
      earnedMarks: 0,
      maxMarks,
      isFullCredit: false,
      isPartial: false,
      creditBeatAr: `الخانة فاضية يا آسر، فمفيش درجات اتحسبت لسه (0 من ${maxMarks}).`,
      trapBeatAr: 'في امتحان الشهادة ما تسيبش سؤال مقالي فاضي أبداً — حتى فكرة واحدة صح بتاخد نص الدرجة.',
      fixBeatAr: `اكتب الفكرة الأساسية بوضوح: ${missedLabels[0] || modelAnswerAr.slice(0, 75)}.`,
      matchedPointIds: [],
      missedPointLabels: missedLabels,
      modelAnswerAr,
    };
  }

  // Strict zero on 1st-person ignorance / refusal phrases (e.g. "لا أعرف شيئاً عن التعليم", "مش عارف")
  if (isIgnoranceAnswer(rawAnswer)) {
    const missedLabels = (rubricPoints || []).map((p) => p.label);
    return {
      earnedMarks: 0,
      maxMarks,
      isFullCredit: false,
      isPartial: false,
      creditBeatAr: `الإجابة فيها «مش عارف / لا أعرف» فمفيش درجات اتحسبت (0 من ${maxMarks}).`,
      trapBeatAr: trapFeedbackAr || 'جرّب تكتب فكرة واحدة محددة من الدرس بدل ما تسيب السؤال.',
      fixBeatAr: `اكتب أولاً: ${missedLabels.slice(0, 2).join(' + ') || modelAnswerAr.slice(0, 75)}.`,
      matchedPointIds: [],
      missedPointLabels: missedLabels.length > 0 ? missedLabels : [modelAnswerAr],
      modelAnswerAr,
    };
  }

  const answerTokens = analyzeTokens(rawAnswer);
  const promptTokens = promptAr ? analyzeTokens(promptAr) : [];

  // Strict zero on pure prompt-echoing (student copied/echoed the question stem without adding new content)
  if (promptTokens.length >= 3 && (!acceptedAnswers || acceptedAnswers.length === 0)) {
    const substantiveAnswerTokens = answerTokens.filter(
      (t) => t.norm.length >= 3 && !PHRASE_STOPWORDS.has(t.norm),
    );
    if (
      substantiveAnswerTokens.length > 0 &&
      substantiveAnswerTokens.every((at) => singleTokenMatches(promptTokens, at))
    ) {
      const missedLabels = (rubricPoints || []).map((p) => p.label);
      return {
        earnedMarks: 0,
        maxMarks,
        isFullCredit: false,
        isPartial: false,
        creditBeatAr: `ده تكرار لنص السؤال بس يا آسر — اكتب السبب أو النتيجة من الدرس (0 من ${maxMarks}).`,
        trapBeatAr: trapFeedbackAr || 'السؤال محتاج فكرة من إجابتك مش إعادة صياغة السؤال.',
        fixBeatAr: `اكتب أولاً: ${missedLabels.slice(0, 2).join(' + ') || modelAnswerAr.slice(0, 75)}.`,
        matchedPointIds: [],
        missedPointLabels: missedLabels.length > 0 ? missedLabels : [modelAnswerAr],
        modelAnswerAr,
      };
    }
  }

  // Exact/accepted short answers (e.g., correct-underlined, who-did-it)
  if (acceptedAnswers && acceptedAnswers.length > 0) {
    const matched = acceptedAnswers.some((acc) => acceptedAnswerMatches(answerTokens, acc));
    if (matched) {
      return {
        earnedMarks: maxMarks,
        maxMarks,
        isFullCredit: true,
        isPartial: false,
        creditBeatAr: `مظبوط يا آسر، أخدت الدرجة كاملة (${maxMarks} من ${maxMarks}).`,
        trapBeatAr: correctFeedbackAr,
        fixBeatAr: 'كمّل على نفس الدقة في باقي النماذج.',
        matchedPointIds: ['accepted'],
        missedPointLabels: [],
        modelAnswerAr,
      };
    }
    return {
      earnedMarks: 0,
      maxMarks,
      isFullCredit: false,
      isPartial: false,
      creditBeatAr: `محاولة كويسة بس الكلمة المصوّبة محتاجة تتظبط (0 من ${maxMarks}).`,
      trapBeatAr: trapFeedbackAr,
      fixBeatAr: `التصويب المعتمد في النموذج هو: ${modelAnswerAr}.`,
      matchedPointIds: [],
      missedPointLabels: [modelAnswerAr],
      modelAnswerAr,
    };
  }

  const points = rubricPoints || [];
  if (points.length === 0) {
    const modelTokens = analyzeTokens(modelAnswerAr).filter(
      (t) => t.norm.length >= 4 && !PHRASE_STOPWORDS.has(t.norm),
    );
    // Exclude words already in the question prompt so echoing the question stem scores 0
    const novelModelTokens =
      promptTokens.length > 0
        ? modelTokens.filter((mt) => !singleTokenMatches(promptTokens, mt))
        : modelTokens;
    const evalTokens = novelModelTokens.length > 0 ? novelModelTokens : modelTokens;
    const hits = evalTokens.filter((mt) => singleTokenMatches(answerTokens, mt));
    const ratio = evalTokens.length > 0 ? hits.length / evalTokens.length : 0;
    const earned = ratio >= 0.45 ? maxMarks : ratio >= 0.2 ? roundHalf(maxMarks / 2) : 0;
    return {
      earnedMarks: earned,
      maxMarks,
      isFullCredit: earned >= maxMarks,
      isPartial: earned > 0 && earned < maxMarks,
      creditBeatAr:
        earned >= maxMarks
          ? `تمام يا آسر، أخدت ${earned} من ${maxMarks}.`
          : earned > 0
            ? `أخدت ${earned} من ${maxMarks} على الجزء الصح اللي كتبته.`
            : `إجابتك بعيدة عن المطلوب حالياً (0 من ${maxMarks}).`,
      trapBeatAr: earned >= maxMarks ? correctFeedbackAr : trapFeedbackAr,
      fixBeatAr: earned >= maxMarks ? 'ثبّت الصياغة دي عشان تاخد الدرجة كاملة في الورقة.' : `راجع الإجابة النموذجية وزوّد النقطة الناقصة.`,
      matchedPointIds: earned > 0 ? ['model-overlap'] : [],
      missedPointLabels: earned >= maxMarks ? [] : ['صياغة نموذج الوزارة'],
      modelAnswerAr,
    };
  }

  const matchedPointIds: string[] = [];
  const missedPointLabels: string[] = [];
  let rawScore = 0;

  for (const pt of points) {
    // Prompt-echo protection: if this rubric point has keywords NOT already in the question prompt,
    // require at least one novel (non-prompt) keyword so merely echoing the prompt earns 0!
    const novelKeywords =
      promptTokens.length > 0
        ? pt.keywords.filter((kw) => !keywordMatchesTokens(promptTokens, kw))
        : pt.keywords;
    const activeKeywords = novelKeywords.length > 0 ? novelKeywords : pt.keywords;
    const hit = activeKeywords.some((kw) => keywordMatchesTokens(answerTokens, kw));
    if (hit) {
      matchedPointIds.push(pt.id);
      rawScore += pt.marks;
    } else {
      missedPointLabels.push(pt.label);
    }
  }

  // Scale or cap to maxMarks cleanly (preserving 0.25/0.5 exam increments)
  const totalRubricWeight = points.reduce((acc, p) => acc + p.marks, 0);
  let earnedMarks = rawScore;
  if (totalRubricWeight > 0 && Math.abs(totalRubricWeight - maxMarks) > 0.01) {
    earnedMarks = roundQuarter((rawScore / totalRubricWeight) * maxMarks);
  } else {
    earnedMarks = roundQuarter(rawScore);
  }
  earnedMarks = Math.min(maxMarks, Math.max(0, earnedMarks));

  const isFullCredit = earnedMarks >= maxMarks - 0.01;
  const isPartial = earnedMarks > 0 && !isFullCredit;

  if (isFullCredit) {
    return {
      earnedMarks: maxMarks,
      maxMarks,
      isFullCredit: true,
      isPartial: false,
      creditBeatAr: `تمام يا آسر — قفّلت ${maxMarks} من ${maxMarks} كاملة.`,
      trapBeatAr: correctFeedbackAr,
      fixBeatAr: 'كمل على نفس الصياغة المختصرة والدقيقة في الامتحان.',
      matchedPointIds,
      missedPointLabels: [],
      modelAnswerAr,
    };
  }

  if (isPartial) {
    return {
      earnedMarks,
      maxMarks,
      isFullCredit: false,
      isPartial: true,
      creditBeatAr: `جميل يا آسر، ضمنت ${earnedMarks} من ${maxMarks} على الجزء اللي جبته صح.`,
      trapBeatAr: `اللي ناقصك عشان تقفّل الدرجة: ${missedPointLabels[0] || 'الجزء التاني من الإجابة'}.`,
      fixBeatAr: `زوّد النقطة الناقصة في سطر واحد وخد الباقي — ${trapFeedbackAr}`,
      matchedPointIds,
      missedPointLabels,
      modelAnswerAr,
    };
  }

  return {
    earnedMarks: 0,
    maxMarks,
    isFullCredit: false,
    isPartial: false,
    creditBeatAr: `المرة دي الإجابة ما لمستش مفاتيح الدرجة (0 من ${maxMarks}) — عادي، خلينا نظبطها في ثانية.`,
    trapBeatAr: trapFeedbackAr,
    fixBeatAr: `اكتب أولاً: ${missedPointLabels.slice(0, 2).join(' + ')}.`,
    matchedPointIds: [],
    missedPointLabels,
    modelAnswerAr,
  };
}

export function gradePracticeItem(item: PracticeItem, submission: PracticeSubmission): WiseFeedback {
  const hintCap = submission.hintUsed ? Math.max(0.5, roundHalf(item.marks - 0.5)) : item.marks;

  const applyHintCap = (fb: WiseFeedback): WiseFeedback => {
    if (!submission.hintUsed) return fb;
    const capped = Math.min(fb.earnedMarks, hintCap);
    return {
      ...fb,
      earnedMarks: capped,
      isFullCredit: false,
      isPartial: capped > 0,
      creditBeatAr:
        capped > 0
          ? `تمام يا آسر — أخدت ${capped} من ${item.marks} (بحد أقصى ${hintCap} عشان استخدمت التلميح).`
          : fb.creditBeatAr,
    };
  };

  if (item.format === 'map-pin' && item.mapPins && item.mapPins.length > 0) {
    const answers = submission.mapAnswers || {};
    const totalPins = item.mapPins.length;
    const matchedIds: string[] = [];
    const missedLabels: string[] = [];

    for (const pin of item.mapPins) {
      const picked = answers[pin.pinNumber] || '';
      if (normalizeArabic(picked) === normalizeArabic(pin.correctAnswer)) {
        matchedIds.push(`pin-${pin.pinNumber}`);
      } else {
        missedLabels.push(`رقم (${pin.pinNumber}): ${pin.correctAnswer}`);
      }
    }

    const perPin = item.marks / totalPins;
    const earned = roundHalf(matchedIds.length * perPin);
    const isFull = matchedIds.length === totalPins;

    return applyHintCap({
      earnedMarks: isFull ? item.marks : Math.min(item.marks, earned),
      maxMarks: item.marks,
      isFullCredit: isFull,
      isPartial: matchedIds.length > 0 && !isFull,
      creditBeatAr: isFull
        ? `ممتاز يا آسر — جبت كل أرقام الخريطة صح (${item.marks} من ${item.marks}).`
        : matchedIds.length > 0
          ? `ضمنت ${matchedIds.length} من ${totalPins} أرقام على الخريطة (${earned} من ${item.marks}).`
          : `لسه أرقام الخريطة محتاجة تثبيت (0 من ${item.marks}).`,
      trapBeatAr: isFull ? item.correctFeedbackAr : item.trapFeedbackAr,
      fixBeatAr: isFull
        ? 'ثبّت أماكنهم بالعين في الخريطة وهتضمن سؤال الخريطة في ١٠ ثواني.'
        : `راجع تحديداً: ${missedLabels.join(' · ')}.`,
      matchedPointIds: matchedIds,
      missedPointLabels: missedLabels,
      modelAnswerAr: item.modelAnswerAr,
    });
  }

  if (item.format === 'chronological' && item.events && item.events.length > 0) {
    const orderedIds = submission.orderedEventIds || [];
    const expectedOrder = [...item.events]
      .sort((a, b) => a.orderIndex - b.orderIndex)
      .map((e) => e.id);

    if (orderedIds.length === 0) {
      return applyHintCap({
        earnedMarks: 0,
        maxMarks: item.marks,
        isFullCredit: false,
        isPartial: false,
        creditBeatAr: `رتّب الأحداث الأول يا آسر عشان نحسب درجتك (0 من ${item.marks}).`,
        trapBeatAr: item.trapFeedbackAr,
        fixBeatAr: 'ابدأ بأقدم سنة في الترتيب واضغط على الحدث الأول.',
        matchedPointIds: [],
        missedPointLabels: expectedOrder,
        modelAnswerAr: item.modelAnswerAr,
      });
    }

    let exactPositions = 0;
    const matchedIds: string[] = [];
    const missedLabels: string[] = [];

    expectedOrder.forEach((expId, idx) => {
      if (orderedIds[idx] === expId) {
        exactPositions++;
        matchedIds.push(expId);
      } else {
        const ev = item.events!.find((e) => e.id === expId);
        if (ev) missedLabels.push(`${idx + 1}) ${ev.label} (${ev.year})`);
      }
    });

    const isFull = exactPositions === expectedOrder.length;
    const earned = isFull
      ? item.marks
      : exactPositions >= Math.ceil(expectedOrder.length / 2)
        ? roundHalf(item.marks / 2)
        : 0;

    return applyHintCap({
      earnedMarks: earned,
      maxMarks: item.marks,
      isFullCredit: isFull,
      isPartial: earned > 0 && !isFull,
      creditBeatAr: isFull
        ? `ترتيب زمني سليم ١٠٠٪ يا آسر (${item.marks} من ${item.marks}).`
        : earned > 0
          ? `أخدت ${earned} من ${item.marks} — جبت ${exactPositions} من ${expectedOrder.length} أحداث في مكانهم الصح.`
          : `الترتيب الزمني اتلخبط هنا (0 من ${item.marks}).`,
      trapBeatAr: isFull ? item.correctFeedbackAr : item.trapFeedbackAr,
      fixBeatAr: isFull
        ? 'اربط كل حدث بالسنة بتاعته وهتضمن سؤال الترتيب.'
        : `الترتيب الصح من الأقدم للأحدث: ${item.modelAnswerAr}.`,
      matchedPointIds: matchedIds,
      missedPointLabels: missedLabels,
      modelAnswerAr: item.modelAnswerAr,
    });
  }

  if (item.format === 'mcq' || item.format === 'who-did-it') {
    const picked = submission.selectedChoice || '';
    if (!picked.trim()) {
      return applyHintCap({
        earnedMarks: 0,
        maxMarks: item.marks,
        isFullCredit: false,
        isPartial: false,
        creditBeatAr: `اختار إجابة الأول يا آسر (0 من ${item.marks}).`,
        trapBeatAr: item.trapFeedbackAr,
        fixBeatAr: 'اقرأ السؤال بهدوء واستبعد الاختيارين البعيدين الأول.',
        matchedPointIds: [],
        missedPointLabels: [item.correctChoice || item.modelAnswerAr],
        modelAnswerAr: item.modelAnswerAr,
      });
    }

    const isCorrect =
      normalizeArabic(picked) === normalizeArabic(item.correctChoice || item.modelAnswerAr);
    return applyHintCap({
      earnedMarks: isCorrect ? item.marks : 0,
      maxMarks: item.marks,
      isFullCredit: isCorrect,
      isPartial: false,
      creditBeatAr: isCorrect
        ? `صح يا آسر — ضمنت ${item.marks} من ${item.marks}.`
        : `اختيارك وقع في الفخ المرة دي (0 من ${item.marks}).`,
      trapBeatAr: isCorrect ? item.correctFeedbackAr : item.trapFeedbackAr,
      fixBeatAr: isCorrect
        ? 'خش على السؤال اللي بعده بثبات.'
        : `الإجابة الصح هي «${item.correctChoice}» — احفظ ربطها بالسؤال.`,
      matchedPointIds: isCorrect ? ['choice'] : [],
      missedPointLabels: isCorrect ? [] : [item.correctChoice || item.modelAnswerAr],
      modelAnswerAr: item.modelAnswerAr,
    });
  }

  // cause-effect & correct-underlined
  const fb = gradeWrittenAnswer(
    submission.textAnswer || '',
    item.rubricPoints,
    item.marks,
    item.modelAnswerAr,
    item.trapFeedbackAr,
    item.correctFeedbackAr,
    item.acceptedAnswers,
    item.promptAr,
  );
  return applyHintCap(fb);
}

export function gradeSealedQuestion(
  q: SealedExamQuestion,
  rawAnswer: string | undefined,
): SealedQuestionResult {
  const userAnswer = (rawAnswer || '').trim();
  const isBlank = normalizeArabic(userAnswer).length === 0;

  // Strict zero on blank — NEVER award partial credit for empty answers
  if (isBlank) {
    return {
      qNum: q.qNum,
      branch: q.branch,
      archetypeId: q.archetypeId,
      earnedMarks: 0,
      maxMarks: q.marks,
      isCorrect: false,
      isBlank: true,
      userAnswer: '',
      modelAnswerAr: q.modelAnswerAr,
      matchedPointIds: [],
      missedPointLabels: (q.rubricPoints || []).map((p) => p.label),
    };
  }

  if (q.format === 'mcq' || q.format === 'map-mcq') {
    const isCorrect = normalizeArabic(userAnswer) === normalizeArabic(q.correctChoice || '');
    return {
      qNum: q.qNum,
      branch: q.branch,
      archetypeId: q.archetypeId,
      earnedMarks: isCorrect ? q.marks : 0,
      maxMarks: q.marks,
      isCorrect,
      isBlank: false,
      userAnswer,
      modelAnswerAr: q.modelAnswerAr,
      matchedPointIds: isCorrect ? ['mcq'] : [],
      missedPointLabels: isCorrect ? [] : [q.correctChoice || q.modelAnswerAr],
    };
  }

  // Written question in Sealed Mirror
  const fb = gradeWrittenAnswer(
    userAnswer,
    q.rubricPoints,
    q.marks,
    q.modelAnswerAr,
    '',
    '',
    undefined,
    q.promptAr,
  );

  return {
    qNum: q.qNum,
    branch: q.branch,
    archetypeId: q.archetypeId,
    earnedMarks: fb.earnedMarks,
    maxMarks: q.marks,
    isCorrect: fb.isFullCredit,
    isBlank: false,
    userAnswer,
    modelAnswerAr: q.modelAnswerAr,
    matchedPointIds: fb.matchedPointIds,
    missedPointLabels: fb.missedPointLabels,
  };
}

export function gradeSealedMirrorExam(
  model: SealedMirrorModel,
  answers: Record<number, string>,
): SealedMirrorGradeResult {
  const results: SealedQuestionResult[] = [];
  let geoEarned = 0;
  let geoMax = 0;
  let histEarned = 0;
  let histMax = 0;
  let answeredCount = 0;

  const byArchetype = new Map<string, {earned: number; max: number}>();

  for (const q of model.questions) {
    const res = gradeSealedQuestion(q, answers[q.qNum]);
    results.push(res);
    if (!res.isBlank) answeredCount++;

    if (q.branch === 'geography') {
      geoEarned += res.earnedMarks;
      geoMax += res.maxMarks;
    } else {
      histEarned += res.earnedMarks;
      histMax += res.maxMarks;
    }

    const bucket = byArchetype.get(q.archetypeId) || {earned: 0, max: 0};
    bucket.earned += res.earnedMarks;
    bucket.max += res.maxMarks;
    byArchetype.set(q.archetypeId, bucket);
  }

  geoEarned = roundQuarter(geoEarned);
  geoMax = roundQuarter(geoMax);
  histEarned = roundQuarter(histEarned);
  histMax = roundQuarter(histMax);
  const totalEarned = roundQuarter(geoEarned + histEarned);
  const totalMax = roundQuarter(geoMax + histMax);
  const percent = totalMax > 0 ? Math.round((totalEarned / totalMax) * 100) : 0;

  const roiDebrief: RoiDebriefRow[] = [];
  byArchetype.forEach((stat, archId) => {
    const missed = roundQuarter(Math.max(0, stat.max - stat.earned));
    if (missed <= 0) return;
    const arch = getArchetypeById(archId);
    if (!arch) return;
    const roiScore = Number(
      ((missed * arch.appearProbability) / Math.max(0.25, arch.estHoursToMastery)).toFixed(2),
    );
    roiDebrief.push({
      archetypeId: arch.id,
      titleAr: arch.titleAr,
      branch: arch.branch,
      earnedMarks: roundQuarter(stat.earned),
      maxMarks: roundQuarter(stat.max),
      missedMarks: missed,
      roiScore,
      rescueId: arch.rescueId,
    });
  });

  roiDebrief.sort((a, b) => b.roiScore - a.roiScore);

  return {
    modelId: model.id,
    modelNumber: model.modelNumber,
    totalEarned,
    totalMax,
    percent,
    geoEarned,
    geoMax,
    histEarned,
    histMax,
    answeredCount,
    totalQuestions: model.questions.length,
    results,
    roiDebrief,
  };
}

export function computeDaysUntilExam(nowDate: Date = new Date()): number {
  const examTs = new Date(APP_META.examDateISO).getTime();
  const diffMs = examTs - nowDate.getTime();
  return Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
}

export function computeArchetypeRoi(
  archId: string,
  securedRatio: number,
  consecutiveMisses: number,
): number {
  const arch = getArchetypeById(archId);
  if (!arch) return 0;
  const remainingMarks = Math.max(0.1, arch.examMarksWeight * (1 - Math.min(1, securedRatio)));
  const urgencyBoost = consecutiveMisses >= 2 ? 1.45 : consecutiveMisses === 1 ? 1.2 : 1;
  return Number(
    (((remainingMarks * arch.appearProbability) / Math.max(0.3, arch.estHoursToMastery)) * urgencyBoost).toFixed(2),
  );
}

export function buildOfflineDailyPlan(
  progressMap: Record<
    string,
    {securedRatio: number; consecutiveMisses: number; attempts: number}
  >,
  daysUntilExam: number,
): DailyPlanPayload {
  const ranked = ALL_ARCHETYPES.map((arch) => {
    const p = progressMap[arch.id] || {securedRatio: 0, consecutiveMisses: 0, attempts: 0};
    return {
      arch,
      ...p,
      roi: computeArchetypeRoi(arch.id, p.securedRatio, p.consecutiveMisses),
    };
  }).sort((a, b) => b.roi - a.roi);

  const missions: DailyPlanMission[] = [];

  // 1) If any archetype hit 2-fail breaker, push its 90s rescue first
  const urgentWeak = ranked.find((r) => r.consecutiveMisses >= 2);
  if (urgentWeak) {
    missions.push({
      id: `m-rescue-${urgentWeak.arch.rescueId}`,
      type: 'rescue',
      targetId: urgentWeak.arch.rescueId,
      titleAr: `إنقاذ سريع (٩٠ ثانية): ${urgentWeak.arch.titleAr}`,
      reasonAr: 'وقفت هنا مرتين ورا بعض — نفتح الأداة السريعة في ٩٠ ثانية ونرجع نقفّلها.',
      durationMin: 3,
      roiMarksLabel: `+${urgentWeak.arch.examMarksWeight} درجة`,
      route: `/rescue/${urgentWeak.arch.rescueId}`,
    });
  }

  // 2) Pick highest-ROI Geography and History missions (max 2 archetype missions)
  const topGeo = ranked.find((r) => r.arch.branch === 'geography' && r.securedRatio < 0.85);
  const topHist = ranked.find((r) => r.arch.branch === 'history' && r.securedRatio < 0.85);

  if (topGeo && missions.length < 3) {
    missions.push({
      id: `m-arch-${topGeo.arch.id}`,
      type: 'archetype',
      targetId: topGeo.arch.id,
      titleAr: `${topGeo.arch.id} · ${topGeo.arch.titleAr}`,
      reasonAr:
        topGeo.attempts === 0
          ? `أعلى عائد في الجغرافيا لسه ما اتفتحش — بيغطي ${topGeo.arch.examMarksWeight} درجة مضمونة.`
          : 'مراجعة سريعة وحل سؤال موازي جديد عشان تقفّل الدرجة.',
      durationMin: 18,
      roiMarksLabel: `+${topGeo.arch.examMarksWeight} درجة`,
      route: `/archetype/${topGeo.arch.id}`,
    });
  }

  if (topHist && missions.length < 3) {
    missions.push({
      id: `m-arch-${topHist.arch.id}`,
      type: 'archetype',
      targetId: topHist.arch.id,
      titleAr: `${topHist.arch.id} · ${topHist.arch.titleAr}`,
      reasonAr:
        topHist.attempts === 0
          ? `درس تقيل في التاريخ وبييجي في كل النماذج الاسترشادية — نثبّت السبب والنتيجة.`
          : 'قربت تقفّله — حل النسخة الجديدة من غير مساعدة عشان نثبّته.',
      durationMin: 20,
      roiMarksLabel: `+${topHist.arch.examMarksWeight} درجة`,
      route: `/archetype/${topHist.arch.id}`,
    });
  }

  // 3) Third slot: Scaffolded Mock or Sealed Mirror
  if (missions.length < 3) {
    const studiedCount = Object.values(progressMap).filter((p) => p.attempts > 0).length;
    if (studiedCount >= 4) {
      missions.push({
        id: 'm-mirror-11',
        type: 'mirror',
        targetId: 'model-11',
        titleAr: 'امتحان مرآة مغلق — النموذج ١١ (٢٠ درجة)',
        reasonAr: 'اختبر نفسك في نموذج رسمي ما شفتوش قبل كده عشان نعرف مستواك الحقيقي.',
        durationMin: 35,
        roiMarksLabel: 'قياس ٢٠ درجة',
        route: '/mirror/model-11',
      });
    } else {
      missions.push({
        id: 'm-mock',
        type: 'mock',
        targetId: 'scaffolded-mock',
        titleAr: 'اختبار تجريبي مساعَد (جغرافيا + تاريخ)',
        reasonAr: 'جرّب أسئلة النماذج ١–١٠ مع تلميحات مقنّنة قبل ما تدخل المرآة المغلقة.',
        durationMin: 20,
        roiMarksLabel: 'تأمين ١٠ درجات',
        route: '/mock',
      });
    }
  }

  return {
    summaryAr: `بص يا آسر، باقي ${daysUntilExam} يوم على امتحان الدراسات (الأحد ١٧ يناير). خطة النهاردة مركزة على أعلى درجات مضمونة في أقل وقت.`,
    generatedAtISO: new Date().toISOString(),
    source: 'offline',
    missions: missions.slice(0, 3),
  };
}
