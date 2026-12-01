import fs from 'node:fs';
import path from 'node:path';
import { kingOfWordPack } from '../src/data/packs/king-of-word-4-6';

interface AudioJob {
  key: string;
  text: string;
  tier: string;
  unitId: string;
  kind: 'word' | 'example' | 'grammar';
}

function main() {
  const jobsMap = new Map<string, AudioJob>();

  for (const unit of kingOfWordPack.units) {
    for (const word of unit.words) {
      const wordText = (word.ttsText ?? word.en).trim();
      if (!jobsMap.has(word.audioWordKey)) {
        jobsMap.set(word.audioWordKey, {
          key: word.audioWordKey,
          text: wordText,
          tier: unit.tier,
          unitId: unit.id,
          kind: 'word',
        });
      }

      if (word.audioExampleKey && (word.ttsExampleText || word.exampleEn)) {
        const exText = (word.ttsExampleText ?? word.exampleEn ?? '').trim();
        if (exText && !jobsMap.has(word.audioExampleKey)) {
          jobsMap.set(word.audioExampleKey, {
            key: word.audioExampleKey,
            text: exText,
            tier: unit.tier,
            unitId: unit.id,
            kind: 'example',
          });
        }
      }
    }

    if (unit.grammarCards) {
      for (const card of unit.grammarCards) {
        card.rows.forEach((row, idx) => {
          if (row.ttsText) {
            const gKey = row.audioKey ?? `${card.id}_r${idx + 1}`;
            if (!jobsMap.has(gKey)) {
              jobsMap.set(gKey, {
                key: gKey,
                text: row.ttsText.trim(),
                tier: unit.tier,
                unitId: unit.id,
                kind: 'grammar',
              });
            }
          }
        });
      }
    }
  }

  const jobs = Array.from(jobsMap.values());
  const outPath = path.join(process.cwd(), 'scripts', 'audio_jobs.json');
  fs.writeFileSync(outPath, JSON.stringify(jobs, null, 2), 'utf-8');
  console.log(`Exported ${jobs.length} audio jobs to ${outPath}`);
}

main();
