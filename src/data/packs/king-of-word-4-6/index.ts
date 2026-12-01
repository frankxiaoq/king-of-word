import { LearningPack } from '../../../types/pack';
import { coreUnitsA } from './coreUnitsA';
import { coreUnitsB } from './coreUnitsB';
import { coreUnitsC } from './coreUnitsC';
import { appendixVocab } from './appendixVocab';
import { extensionUnits } from './extensionUnits';
import { appendixGrammar } from './appendixGrammar';
import { sprintPlan } from './sprintPlan';

const allUnits = [
  ...coreUnitsA,
  ...coreUnitsB,
  ...coreUnitsC,
  ...appendixVocab.slice(0, 5), // p10..p14
  ...extensionUnits,            // p15..p18
  ...appendixGrammar,           // p19..p20
].sort((a, b) => a.pageNumber - b.pageNumber);

export const kingOfWordPack: LearningPack = {
  id: 'king-of-word-4-6',
  name: 'King of Word · 词王争霸赛',
  subtitle: '四至六年级图解词汇全册（20 页 · 核心 / 附录 / 拓展）',
  gradeTag: '四年级冲刺版',
  version: '1.0.0',
  sourceDoc: '4-6年级词王争霸赛_图解词汇合并版（20页全册）.pdf',
  units: allUnits,
  sprintPlan,
};
