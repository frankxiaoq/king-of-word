import fs from 'node:fs';
import path from 'node:path';
import { kingOfWordPack } from '../src/data/packs/king-of-word-4-6';

function fail(msg: string): never {
  console.error('❌ VERIFY FAILED:', msg);
  process.exit(1);
}

function main() {
  const root = process.cwd();
  const units = kingOfWordPack.units;
  if (units.length !== 20) {
    fail(`Expected 20 units (p01..p20), got ${units.length}`);
  }

  let totalWords = 0;
  const wordIdSet = new Set<string>();
  const missingImages: string[] = [];
  const missingAudio: string[] = [];

  for (const unit of units) {
    totalWords += unit.words.length;

    for (const img of unit.sceneImages) {
      const fullPath = path.join(root, 'public', img.src);
      if (!fs.existsSync(fullPath) || fs.statSync(fullPath).size < 1000) {
        missingImages.push(`${unit.id}: ${img.src}`);
      }
    }

    for (const w of unit.words) {
      if (wordIdSet.has(w.id)) {
        fail(`Duplicate word id: ${w.id}`);
      }
      wordIdSet.add(w.id);

      for (const accent of ['us', 'uk'] as const) {
        const mp3 = path.join(root, 'public', 'audio', accent, `${w.audioWordKey}.mp3`);
        if (!fs.existsSync(mp3) || fs.statSync(mp3).size <= 500) {
          missingAudio.push(`${accent}/${w.audioWordKey}.mp3`);
        }
        if (w.audioExampleKey) {
          const exMp3 = path.join(root, 'public', 'audio', accent, `${w.audioExampleKey}.mp3`);
          if (!fs.existsSync(exMp3) || fs.statSync(exMp3).size <= 500) {
            missingAudio.push(`${accent}/${w.audioExampleKey}.mp3`);
          }
        }
      }
    }

    if (unit.grammarCards) {
      for (const card of unit.grammarCards) {
        card.rows.forEach((row, idx) => {
          if (row.ttsText) {
            const gKey = row.audioKey ?? `${card.id}_r${idx + 1}`;
            for (const accent of ['us', 'uk'] as const) {
              const gMp3 = path.join(root, 'public', 'audio', accent, `${gKey}.mp3`);
              if (!fs.existsSync(gMp3) || fs.statSync(gMp3).size <= 500) {
                missingAudio.push(`${accent}/${gKey}.mp3`);
              }
            }
          }
        });
      }
    }
  }

  const p02 = units.find((u) => u.id === 'p02')!;
  if (!p02.words.some((w) => w.en === 'hibernate')) {
    fail('p02 must include hibernate!');
  }

  const p10 = units.find((u) => u.id === 'p10')!;
  const p11 = units.find((u) => u.id === 'p11')!;
  const p12 = units.find((u) => u.id === 'p12')!;
  const p19 = units.find((u) => u.id === 'p19')!;
  const p19Stars = p19.words.filter((w) => w.priorityStar).length;

  if (p10.words.length !== 38) fail(`p10 expected 38 words, got ${p10.words.length}`);
  if (p11.words.length !== 39) fail(`p11 expected 39 words, got ${p11.words.length}`);
  if (p12.words.length !== 19) fail(`p12 expected 19 words, got ${p12.words.length}`);
  if (p19.words.length !== 68) fail(`p19 expected 68 verbs, got ${p19.words.length}`);
  if (p19Stars !== 24) fail(`p19 expected 24 starred verbs, got ${p19Stars}`);

  if (missingImages.length > 0) {
    fail(`Missing scene images (${missingImages.length}): ${missingImages.slice(0, 5).join(', ')}`);
  }
  if (missingAudio.length > 0) {
    fail(`Missing audio MP3s (${missingAudio.length}): ${missingAudio.slice(0, 8).join(', ')}`);
  }

  console.log(`✅ Pack verified! 20 units, ${totalWords} total word/grammar cards, p19 stars=${p19Stars}, 0 missing images, 0 missing MP3s.`);
}

main();
