import { Accent, LearningPack, PackTier } from '../types/pack';

const MEDIA_CACHE_NAME = 'kow-media-v1';

interface AudioIndex {
  us: Record<PackTier, string[]>;
  uk: Record<PackTier, string[]>;
}

export async function cacheTierMedia(
  pack: LearningPack,
  accent: Accent,
  scope: PackTier | 'all',
  onProgress: (done: number, total: number) => void,
  signal?: AbortSignal,
): Promise<{ cached: number; total: number }> {
  if (typeof caches === 'undefined') {
    throw new Error('当前环境不支持离线缓存');
  }

  const urls = new Set<string>();
  const targetUnits = scope === 'all' ? pack.units : pack.units.filter((u) => u.tier === scope);
  for (const unit of targetUnits) {
    for (const img of unit.sceneImages) {
      urls.add(`./${img.src}`);
    }
  }

  try {
    const resp = await fetch('./audio/audio-index.json');
    if (resp.ok) {
      const idx = (await resp.json()) as AudioIndex;
      const tiers: PackTier[] = scope === 'all' ? ['core', 'appendix', 'extension'] : [scope];
      for (const t of tiers) {
        for (const rel of idx[accent]?.[t] ?? []) {
          urls.add(`./${rel}`);
        }
      }
    }
  } catch {
    // fallback: derive from pack words directly
    for (const unit of targetUnits) {
      for (const w of unit.words) {
        urls.add(`./audio/${accent}/${w.audioWordKey}.mp3`);
        if (w.audioExampleKey) {
          urls.add(`./audio/${accent}/${w.audioExampleKey}.mp3`);
        }
      }
    }
  }

  const allUrls = Array.from(urls);
  const cache = await caches.open(MEDIA_CACHE_NAME);
  let done = 0;
  let cached = 0;
  onProgress(0, allUrls.length);

  const batchSize = 8;
  for (let i = 0; i < allUrls.length; i += batchSize) {
    if (signal?.aborted) break;
    const batch = allUrls.slice(i, i + batchSize);
    await Promise.all(
      batch.map(async (url) => {
        try {
          const existing = await cache.match(url);
          if (!existing) {
            const res = await fetch(url, { signal });
            if (res.ok) {
              await cache.put(url, res);
              cached++;
            }
          } else {
            cached++;
          }
        } catch {
          // ignore individual failure
        } finally {
          done++;
        }
      }),
    );
    onProgress(done, allUrls.length);
  }

  return { cached, total: allUrls.length };
}

export async function getMediaCacheCount(): Promise<number> {
  if (typeof caches === 'undefined') return 0;
  try {
    const cache = await caches.open(MEDIA_CACHE_NAME);
    const keys = await cache.keys();
    return keys.length;
  } catch {
    return 0;
  }
}
