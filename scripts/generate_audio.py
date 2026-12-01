import asyncio
import json
import os
import sys

ROOT = r"e:\code\english_learning"
PYLIBS = os.path.join(ROOT, "scripts", ".pylibs")
if PYLIBS not in sys.path:
    sys.path.insert(0, PYLIBS)

import edge_tts  # noqa: E402

JOBS_PATH = os.path.join(ROOT, "scripts", "audio_jobs.json")
PUBLIC_AUDIO = os.path.join(ROOT, "public", "audio")

VOICES = {
    "us": "en-US-JennyNeural",
    "uk": "en-GB-SoniaNeural",
}

CONCURRENCY = 8
MAX_RETRIES = 4


async def synth_one(sem: asyncio.Semaphore, accent: str, voice: str, job: dict, stats: dict):
    key = job["key"]
    text = job["text"]
    out_dir = os.path.join(PUBLIC_AUDIO, accent)
    out_path = os.path.join(out_dir, f"{key}.mp3")

    if os.path.exists(out_path) and os.path.getsize(out_path) > 500:
        stats["skipped"] += 1
        return

    async with sem:
        for attempt in range(1, MAX_RETRIES + 1):
            try:
                comm = edge_tts.Communicate(text=text, voice=voice)
                await comm.save(out_path)
                if os.path.exists(out_path) and os.path.getsize(out_path) > 500:
                    stats["done"] += 1
                    if stats["done"] % 50 == 0:
                        print(f"[{accent}] generated {stats['done']} (skipped {stats['skipped']}, failed {stats['failed']})", flush=True)
                    return
            except Exception as exc:
                if attempt == MAX_RETRIES:
                    stats["failed"] += 1
                    print(f"[ERROR] {accent}/{key} ({text}): {exc}", flush=True)
                    return
                await asyncio.sleep(0.8 * attempt)


async def run_accent(accent: str, voice: str, jobs: list[dict]):
    out_dir = os.path.join(PUBLIC_AUDIO, accent)
    os.makedirs(out_dir, exist_ok=True)
    sem = asyncio.Semaphore(CONCURRENCY)
    stats = {"done": 0, "skipped": 0, "failed": 0}
    tasks = [synth_one(sem, accent, voice, job, stats) for job in jobs]
    await asyncio.gather(*tasks)
    print(f"Finished [{accent}]: generated={stats['done']}, skipped={stats['skipped']}, failed={stats['failed']}", flush=True)
    return stats


async def main():
    with open(JOBS_PATH, "r", encoding="utf-8") as f:
        jobs = json.load(f)
    print(f"Loaded {len(jobs)} jobs. Starting US & UK synthesis...", flush=True)

    us_stats = await run_accent("us", VOICES["us"], jobs)
    uk_stats = await run_accent("uk", VOICES["uk"], jobs)

    # Write audio-index.json for offline cache prefetcher
    index_data = {
        "us": {},
        "uk": {},
    }
    for accent in ("us", "uk"):
        tier_map = {"core": [], "appendix": [], "extension": []}
        for job in jobs:
            p = os.path.join(PUBLIC_AUDIO, accent, f"{job['key']}.mp3")
            if os.path.exists(p) and os.path.getsize(p) > 500:
                tier_map[job["tier"]].append(f"audio/{accent}/{job['key']}.mp3")
        index_data[accent] = tier_map

    os.makedirs(PUBLIC_AUDIO, exist_ok=True)
    with open(os.path.join(PUBLIC_AUDIO, "audio-index.json"), "w", encoding="utf-8") as f:
        json.dump(index_data, f, ensure_ascii=False)

    if us_stats["failed"] > 0 or uk_stats["failed"] > 0:
        sys.exit(1)


if __name__ == "__main__":
    asyncio.run(main())
