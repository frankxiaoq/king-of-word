import { WordItem } from '../../../types/pack';

export function slugKey(unitId: string, en: string, suffix = ''): string {
  const clean = en
    .toLowerCase()
    .replace(/’/g, "'")
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return `${unitId}_${clean}${suffix ? '_' + suffix : ''}`;
}

export interface WordSeed {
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
  priorityStar?: boolean;
  sceneId?: string;
  idSuffix?: string;
}

export function buildUnitWords(unitId: string, seeds: WordSeed[]): WordItem[] {
  const seenIds = new Map<string, number>();
  return seeds.map((seed) => {
    let baseId = slugKey(unitId, seed.en, seed.idSuffix);
    const count = seenIds.get(baseId) ?? 0;
    seenIds.set(baseId, count + 1);
    if (count > 0) {
      baseId = `${baseId}_${count + 1}`;
    }
    return {
      id: baseId,
      unitId,
      en: seed.en,
      zh: seed.zh,
      ipa: seed.ipa,
      syllables: seed.syllables,
      tag: seed.tag,
      exampleEn: seed.exampleEn,
      exampleZh: seed.exampleZh,
      tip: seed.tip,
      ttsText: seed.ttsText,
      ttsExampleText: seed.ttsExampleText,
      audioWordKey: baseId,
      audioExampleKey: seed.exampleEn ? `${baseId}_ex` : undefined,
      priorityStar: seed.priorityStar,
      sceneId: seed.sceneId,
    };
  });
}
