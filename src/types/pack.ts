export type PackTier = 'core' | 'appendix' | 'extension';

export type Accent = 'us' | 'uk';

export type MasteryStatus = 'new' | 'tricky' | 'mastered';

export interface SceneImage {
  id: string;
  src: string; // relative path e.g. 'assets/scenes/p01_01.webp'
  caption: string;
  zhCaption?: string;
}

export interface WordItem {
  id: string;
  unitId: string;
  en: string;
  zh: string;
  ipa?: string;
  syllables?: string;
  tag: string;
  exampleEn?: string;
  exampleZh?: string;
  tip?: string;
  ttsText?: string;
  ttsExampleText?: string;
  audioWordKey: string;
  audioExampleKey?: string;
  priorityStar?: boolean;
  sceneId?: string;
}

export interface GrammarRow {
  cells: string[];
  ttsText?: string;
  audioKey?: string;
  highlight?: boolean;
}

export interface GrammarTableCard {
  id: string;
  title: string;
  subtitle?: string;
  headers?: string[];
  rows: GrammarRow[];
  tip?: string;
}

export interface UnitModule {
  id: string;
  pageNumber: number;
  title: string;
  enTitle: string;
  tier: PackTier;
  summary: string;
  studyTip?: string;
  sceneImages: SceneImage[];
  subgroups: string[];
  words: WordItem[];
  grammarCards?: GrammarTableCard[];
}

export interface SprintDayPlan {
  day: number;
  title: string;
  subtitle: string;
  goal: string;
  unitIds: string[];
  focusTip: string;
  badgeIcon: string;
}

export interface LearningPack {
  id: string;
  name: string;
  subtitle: string;
  gradeTag: string;
  version: string;
  sourceDoc: string;
  units: UnitModule[];
  sprintPlan: SprintDayPlan[];
}
