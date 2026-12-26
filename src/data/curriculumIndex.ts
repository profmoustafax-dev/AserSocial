import {GEOGRAPHY_ARCHETYPES} from './geographyArchetypes';
import {HISTORY_ARCHETYPES} from './historyArchetypes';
import {TOOL_RESCUES} from './rescues';
import {SEALED_MIRROR_MODELS} from './sealedMirrors';
import {WAVE2_SOCIAL_ITEMS} from './wave2SocialItems';
import type {ArchetypeDef, PracticeItem, SealedMirrorModel, ToolRescueDef} from '../types/curriculum';

export const APP_META = {
  subjectId: 'social-prep3',
  studentAlias: 'Aser',
  examLanguage: 'ar' as const,
  totalMarks: 20,
  geographyMarks: 10,
  historyMarks: 10,
  examDurationMinutes: 120,
  examDateISO: '2027-01-17T09:00:00+02:00',
  examLabelEn: 'Sun 17 Jan · 20 Marks · 120 Min',
  examLabelAr: 'الأحد ١٧ يناير ٢٠٢٧ · ٢٠ درجة · ١٢٠ دقيقة',
};

const WAVE2_BY_ARCH = WAVE2_SOCIAL_ITEMS.reduce<Record<string, PracticeItem[]>>((acc, item) => {
  (acc[item.archetypeId] ??= []).push(item);
  return acc;
}, {});

export const ALL_ARCHETYPES: ArchetypeDef[] = [...GEOGRAPHY_ARCHETYPES, ...HISTORY_ARCHETYPES].map(
  (arch) => ({
    ...arch,
    practiceItems: [...arch.practiceItems, ...(WAVE2_BY_ARCH[arch.id] ?? [])],
  }),
);

export function getArchetypeById(id: string): ArchetypeDef | undefined {
  return ALL_ARCHETYPES.find((a) => a.id === id);
}

export function getRescueById(id: string): ToolRescueDef | undefined {
  return TOOL_RESCUES.find((r) => r.id === id);
}

export function getSealedMirrorById(id: string): SealedMirrorModel | undefined {
  return SEALED_MIRROR_MODELS.find((m) => m.id === id);
}

/**
 * Layer 3 Scaffolded Practice Mock (strictly synthesized from Models 1–10 — NEVER reveals Models 11–13).
 * Total = 10.0 practice-estimate marks (5.0 Geography + 5.0 History) with priced step unlocks.
 */
export const SCAFFOLDED_MOCK_ITEMS: PracticeItem[] = [
  GEOGRAPHY_ARCHETYPES[0].practiceItems[0], // G01 NA Map (1.5)
  GEOGRAPHY_ARCHETYPES[1].practiceItems[1], // G02 Panama Canal (1.0)
  GEOGRAPHY_ARCHETYPES[3].practiceItems[0], // G04 Amazon & Conifer (1.0)
  GEOGRAPHY_ARCHETYPES[5].practiceItems[0], // G06 Climate Food Security (1.0)
  GEOGRAPHY_ARCHETYPES[6].practiceItems[2], // G07 Inca West SA (0.5)
  HISTORY_ARCHETYPES[0].practiceItems[0],   // H01 1801-1811 Chronological (1.0)
  HISTORY_ARCHETYPES[1].practiceItems[1],   // H02 Monopoly & Farmers (1.0)
  HISTORY_ARCHETYPES[3].practiceItems[0],   // H04 London 1840 (1.0)
  HISTORY_ARCHETYPES[5].practiceItems[0],   // H06 Debt Fund & Ismail (1.0)
  HISTORY_ARCHETYPES[6].practiceItems[2],   // H07 Sherif & Shura (0.5)
  HISTORY_ARCHETYPES[7].practiceItems[2],   // H08 Kamel & Farid (0.5)
];
