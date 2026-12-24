export type BranchId = 'geography' | 'history';

export type WhiteboardVisualId =
  | 'G01_NA_MAP'
  | 'G02_SA_MAP'
  | 'G03_AU_MAP'
  | 'G04_FORESTS_BANDS'
  | 'G05_GRASSLANDS_WATER'
  | 'G06_CLIMATE_FLOW'
  | 'G07_MAYA_INCA'
  | 'G08_DISCOVERIES_FLOW'
  | 'H01_1801_1811_TIMELINE'
  | 'H02_MONOPOLY_FLOW'
  | 'H03_STATE_BUILDING'
  | 'H04_WARS_LONDON_1840'
  | 'H05_ABBAS_SAID'
  | 'H06_ISMAIL_DEBT_FLOW'
  | 'H07_ORABI_OCCUPATION'
  | 'H08_KAMEL_FARID'
  | 'R01_WORLD_MAP_QUICK'
  | 'R02_ECOSYSTEMS_MATRIX'
  | 'R03_MASTER_TIMELINE'
  | 'R04_TREATIES_TRAPS'
  | 'R05_ESSAY_FORMULA';

export type QuestionFormat =
  | 'map-pin'
  | 'chronological'
  | 'who-did-it'
  | 'cause-effect'
  | 'mcq'
  | 'correct-underlined';

export interface MapPinOption {
  pinNumber: number;
  label: string;
  choices: string[];
  correctAnswer: string;
  trapNoteAr?: string;
}

export interface ChronologicalEvent {
  id: string;
  label: string;
  year: string;
  orderIndex: number; // 0..3 earliest to latest
}

export interface KeyPointRubric {
  id: string;
  label: string;
  keywords: string[];
  marks: number; // typically 0.5 or 1.0
}

export interface PracticeItem {
  id: string;
  archetypeId: string;
  variantLabel: 'guiding-model' | 'isomorphic-clone' | 'transfer';
  sourceModel?: string;
  format: QuestionFormat;
  marks: number;
  promptAr: string;
  // For map-pin
  mapVisualId?: WhiteboardVisualId;
  mapPins?: MapPinOption[];
  // For chronological
  events?: ChronologicalEvent[];
  // For mcq / who-did-it / correct-underlined
  choices?: string[];
  correctChoice?: string;
  underlinedTerm?: string;
  acceptedAnswers?: string[];
  // For cause-effect / written essays
  rubricPoints?: KeyPointRubric[];
  scaffoldChips?: string[];
  modelAnswerAr: string;
  // Traps & Cairo coaching
  trapMixupKeyword?: string;
  trapFeedbackAr: string;
  correctFeedbackAr: string;
  rescueId?: string;
}

export interface ArchetypeDef {
  id: string; // G01..G08, H01..H08
  branch: BranchId;
  titleAr: string;
  subtitleAr: string;
  examMarksWeight: number;
  appearProbability: number; // 0..1
  estHoursToMastery: number;
  sourceModels: string;
  whiteboardId: WhiteboardVisualId;
  trapBoxAr: string;
  audioScriptAr: string;
  rescueId: string;
  prereqNoteAr: string;
  practiceItems: PracticeItem[];
}

export interface ToolRescueDef {
  id: string; // R01..R05
  titleAr: string;
  durationLabel: string;
  linkedArchetypes: string[];
  whiteboardId: WhiteboardVisualId;
  hookAr: string;
  contrastAr: string;
  audioScriptAr: string;
  microChecks: PracticeItem[];
}

export interface SealedExamQuestion {
  qNum: number;
  branch: BranchId;
  archetypeId: string;
  format: 'map-mcq' | 'mcq' | 'written';
  marks: number;
  promptAr: string;
  mapPinNum?: number;
  choices?: string[];
  correctChoice?: string;
  rubricPoints?: KeyPointRubric[];
  modelAnswerAr: string;
}

export interface SealedMirrorModel {
  id: 'model-11' | 'model-12' | 'model-13';
  modelNumber: 11 | 12 | 13;
  titleAr: string;
  subtitleAr: string;
  mapVisualId: 'MIRROR_11_WORLD' | 'MIRROR_12_AMERICAS' | 'MIRROR_13_AMERICAS';
  mapCaptionAr: string;
  totalMarks: 20;
  durationMinutes: 120;
  questions: SealedExamQuestion[];
}

export interface WiseFeedback {
  earnedMarks: number;
  maxMarks: number;
  isFullCredit: boolean;
  isPartial: boolean;
  creditBeatAr: string;
  trapBeatAr: string;
  fixBeatAr: string;
  matchedPointIds: string[];
  missedPointLabels: string[];
  modelAnswerAr: string;
}

export interface RoiDebriefRow {
  archetypeId: string;
  titleAr: string;
  branch: BranchId;
  earnedMarks: number;
  maxMarks: number;
  missedMarks: number;
  roiScore: number;
  rescueId: string;
}
