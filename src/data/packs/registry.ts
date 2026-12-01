import { LearningPack } from '../../types/pack';
import { kingOfWordPack } from './king-of-word-4-6';

const PACKS: LearningPack[] = [kingOfWordPack];

export function getAllPacks(): LearningPack[] {
  return PACKS;
}

export function getDefaultPack(): LearningPack {
  return PACKS[0];
}

export function getPackById(id: string): LearningPack {
  return PACKS.find((p) => p.id === id) ?? PACKS[0];
}
