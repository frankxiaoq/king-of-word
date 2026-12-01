import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Headphones,
  Pause,
  Play,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
} from 'lucide-react';
import { audioPlayer } from '../services/audioPlayer';
import { useApp } from '../store/AppContext';
import { WordItem } from '../types/pack';

interface ListenPlayerViewProps {
  initialUnitIds?: string[] | null;
  initialSourceMode?: 'sprint' | 'tricky' | 'core' | 'unit';
  initialTitle?: string;
}

export const ListenPlayerView: React.FC<ListenPlayerViewProps> = ({
  initialUnitIds,
  initialSourceMode,
  initialTitle,
}) => {
  const { pack, allWords, trickyWords, currentSprintDay, settings, addListenSeconds } = useApp();

  const [sourceMode, setSourceMode] = useState<'sprint' | 'tricky' | 'core' | 'unit'>(
    initialSourceMode ?? (initialUnitIds ? 'unit' : 'sprint'),
  );
  const [selectedUnitId, setSelectedUnitId] = useState<string>(initialUnitIds?.[0] ?? 'p01');
  const [speed, setSpeed] = useState<number>(1.0);
  const [repeatTimes, setRepeatTimes] = useState<number>(2);
  const [includeExample, setIncludeExample] = useState<boolean>(true);
  const [intervalSec, setIntervalSec] = useState<number>(1.5);
  const [shuffled, setShuffled] = useState<boolean>(false);

  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentIndex, setCurrentIndex] = useState<number>(0);

  const abortRef = useRef<AbortController | null>(null);
  const playingRef = useRef<boolean>(false);
  const liveOptsRef = useRef({
    speed,
    repeatTimes,
    includeExample,
    intervalSec,
    accent: settings.accent,
  });

  liveOptsRef.current = {
    speed,
    repeatTimes,
    includeExample,
    intervalSec,
    accent: settings.accent,
  };

  useEffect(() => {
    if (initialUnitIds && initialUnitIds.length > 0) {
      setSourceMode('unit');
      setSelectedUnitId(initialUnitIds[0]);
      setCurrentIndex(0);
    } else if (initialSourceMode) {
      setSourceMode(initialSourceMode);
      setCurrentIndex(0);
    }
  }, [initialUnitIds, initialSourceMode]);

  const basePlaylist = useMemo<WordItem[]>(() => {
    if (sourceMode === 'tricky') return trickyWords;
    if (sourceMode === 'core') {
      return pack.units.filter((u) => u.tier === 'core').flatMap((u) => u.words);
    }
    if (sourceMode === 'sprint') {
      const plan = pack.sprintPlan.find((d) => d.day === currentSprintDay) ?? pack.sprintPlan[0];
      return pack.units.filter((u) => plan.unitIds.includes(u.id)).flatMap((u) => u.words);
    }
    if (initialUnitIds && initialUnitIds.length > 1 && sourceMode === 'unit') {
      return pack.units.filter((u) => initialUnitIds.includes(u.id)).flatMap((u) => u.words);
    }
    return pack.units.find((u) => u.id === selectedUnitId)?.words ?? allWords.slice(0, 30);
  }, [sourceMode, trickyWords, pack, currentSprintDay, selectedUnitId, initialUnitIds, allWords]);

  const playlist = useMemo(() => {
    if (!shuffled) return basePlaylist;
    const copy = [...basePlaylist];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }, [basePlaylist, shuffled]);

  const safeIndex = Math.min(currentIndex, Math.max(0, playlist.length - 1));
  const currentWord = playlist[safeIndex];

  const unitById = useMemo(() => {
    const map = new Map(pack.units.map((u) => [u.id, u]));
    return map;
  }, [pack.units]);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = setInterval(() => {
      addListenSeconds(5);
    }, 5000);
    return () => clearInterval(timer);
  }, [isPlaying, addListenSeconds]);

  useEffect(() => {
    return () => {
      playingRef.current = false;
      abortRef.current?.abort();
      audioPlayer.stop();
    };
  }, []);

  const sleep = (ms: number, signal: AbortSignal) =>
    new Promise<void>((resolve) => {
      if (signal.aborted) return resolve();
      const t = setTimeout(resolve, ms);
      signal.addEventListener(
        'abort',
        () => {
          clearTimeout(t);
          resolve();
        },
        { once: true },
      );
    });

  const startLoop = async (startIdx: number) => {
    if (playlist.length === 0) return;
    audioPlayer.unlock();
    abortRef.current?.abort();
    const ctrl = audioPlayer.createAbort();
    abortRef.current = ctrl;
    playingRef.current = true;
    setIsPlaying(true);

    let idx = startIdx;
    while (playingRef.current && !ctrl.signal.aborted && playlist.length > 0) {
      const item = playlist[idx % playlist.length];
      setCurrentIndex(idx % playlist.length);

      const repeats = liveOptsRef.current.repeatTimes;
      for (let r = 0; r < repeats; r++) {
        if (!playingRef.current || ctrl.signal.aborted) break;
        const { speed: liveSpeed, accent: liveAccent } = liveOptsRef.current;
        await audioPlayer.playKey(
          item.audioWordKey,
          liveAccent,
          liveSpeed,
          item.ttsText ?? item.en,
          ctrl.signal,
        );
        if (r + 1 < liveOptsRef.current.repeatTimes) {
          await sleep(450, ctrl.signal);
        }
      }

      if (liveOptsRef.current.includeExample && item.audioExampleKey && playingRef.current && !ctrl.signal.aborted) {
        await sleep(350, ctrl.signal);
        const { speed: liveSpeed, accent: liveAccent } = liveOptsRef.current;
        await audioPlayer.playKey(
          item.audioExampleKey,
          liveAccent,
          liveSpeed,
          item.ttsExampleText ?? item.exampleEn,
          ctrl.signal,
        );
      }

      if (!playingRef.current || ctrl.signal.aborted) break;
      await sleep(liveOptsRef.current.intervalSec * 1000, ctrl.signal);
      idx = (idx + 1) % playlist.length;
    }
  };

  const handleTogglePlay = () => {
    if (isPlaying) {
      playingRef.current = false;
      abortRef.current?.abort();
      audioPlayer.stop();
      setIsPlaying(false);
    } else {
      void startLoop(safeIndex);
    }
  };

  const handleStep = (delta: number) => {
    if (playlist.length === 0) return;
    const nextIdx = (safeIndex + delta + playlist.length) % playlist.length;
    setCurrentIndex(nextIdx);
    if (isPlaying) {
      void startLoop(nextIdx);
    } else if (playlist[nextIdx]) {
      audioPlayer.unlock();
      void audioPlayer.playKey(
        playlist[nextIdx].audioWordKey,
        settings.accent,
        speed,
        playlist[nextIdx].ttsText ?? playlist[nextIdx].en,
      );
    }
  };

  const currentUnit = currentWord ? unitById.get(currentWord.unitId) : undefined;
  const currentScene = currentUnit?.sceneImages.find((s) => s.id === currentWord?.sceneId) ?? currentUnit?.sceneImages[0];

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      {/* Header & Source Selector */}
      <div className="bg-white rounded-3xl p-5 border border-amber-200 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center">
              <Headphones className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-extrabold text-slate-900">随身听磨耳朵</h1>
              <p className="text-xs text-slate-500">
                {initialTitle && sourceMode === 'unit'
                  ? initialTitle
                  : '自动连播单词与例句，吃饭、睡前、乘车随时磨耳朵'}
              </p>
            </div>
          </div>

          <span className="text-xs font-bold px-3 py-1 rounded-full bg-blue-50 text-blue-700">
            共 {playlist.length} 词
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'sprint', label: `Day ${currentSprintDay} 今日任务` },
              { id: 'core', label: '参赛核心 P1-9' },
              { id: 'tricky', label: `生词本 (${trickyWords.length})` },
              { id: 'unit', label: '自选单元' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                if (isPlaying) handleTogglePlay();
                setSourceMode(tab.id);
                setCurrentIndex(0);
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition ${
                sourceMode === tab.id
                  ? 'bg-amber-500 text-white border-amber-500'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}

          {sourceMode === 'unit' && (
            <select
              value={selectedUnitId}
              onChange={(e) => {
                if (isPlaying) handleTogglePlay();
                setSelectedUnitId(e.target.value);
                setCurrentIndex(0);
              }}
              className="px-3 py-2 rounded-xl text-xs font-bold bg-white border border-slate-300 text-slate-800"
            >
              {pack.units.map((u) => (
                <option key={u.id} value={u.id}>
                  P{u.pageNumber} · {u.title}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Now Playing Card */}
      {playlist.length === 0 ? (
        <div className="bg-white rounded-3xl p-10 text-center border border-slate-200">
          <p className="text-slate-500 font-medium">当前播放列表为空（生词本还没有单词，去刷卡片或闯关吧！）。</p>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-blue-200 shadow-md overflow-hidden">
          <div className="grid grid-cols-1 md:grid-cols-5">
            {currentScene && (
              <div className="md:col-span-2 bg-slate-100 h-48 md:h-auto">
                <img
                  src={`./${currentScene.src}`}
                  alt={currentScene.caption}
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            <div className={`${currentScene ? 'md:col-span-3' : 'md:col-span-5'} p-6 sm:p-8 flex flex-col justify-between gap-5`}>
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs font-bold text-slate-400">
                  <span>
                    P{currentUnit?.pageNumber} · {currentWord?.tag}
                  </span>
                  <span>
                    {safeIndex + 1} / {playlist.length}
                  </span>
                </div>

                <div className="space-y-1">
                  <div className="text-3xl sm:text-4xl font-extrabold text-slate-900">
                    {currentWord?.en}
                  </div>
                  {currentWord?.syllables && currentWord.syllables !== currentWord.en && (
                    <div className="text-sm font-bold text-blue-600">{currentWord.syllables}</div>
                  )}
                  <div className="text-xl font-bold text-amber-700 pt-1">{currentWord?.zh}</div>
                </div>

                {currentWord?.exampleEn && (
                  <div className="rounded-2xl bg-blue-50/70 border border-blue-100 p-3.5 text-sm space-y-0.5">
                    <div className="font-bold text-slate-800">{currentWord.exampleEn}</div>
                    {currentWord.exampleZh && <div className="text-slate-500">{currentWord.exampleZh}</div>}
                  </div>
                )}
              </div>

              {/* Transport Controls */}
              <div className="space-y-4">
                <div className="flex items-center justify-center gap-4">
                  <button
                    onClick={() => handleStep(-1)}
                    className="w-12 h-12 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center active:scale-95"
                    aria-label="上一个"
                  >
                    <SkipBack className="w-5 h-5" />
                  </button>

                  <button
                    onClick={handleTogglePlay}
                    className="w-16 h-16 rounded-full bg-blue-600 hover:bg-blue-700 text-white shadow-lg flex items-center justify-center active:scale-95 transition"
                    aria-label={isPlaying ? '暂停' : '开始连播'}
                  >
                    {isPlaying ? <Pause className="w-7 h-7" /> : <Play className="w-7 h-7 ml-0.5" />}
                  </button>

                  <button
                    onClick={() => handleStep(1)}
                    className="w-12 h-12 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center active:scale-95"
                    aria-label="下一个"
                  >
                    <SkipForward className="w-5 h-5" />
                  </button>
                </div>

                {/* Loop Tuning Chips */}
                <div className="flex flex-wrap items-center justify-center gap-2 pt-2 border-t border-slate-100 text-xs font-bold">
                  <button
                    onClick={() => setSpeed((s) => (s === 1.0 ? 0.75 : s === 0.75 ? 1.15 : 1.0))}
                    className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200"
                  >
                    语速 {speed}x
                  </button>
                  <button
                    onClick={() => setRepeatTimes((r) => (r >= 3 ? 1 : r + 1))}
                    className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200"
                  >
                    读 {repeatTimes} 遍
                  </button>
                  <button
                    onClick={() => setIncludeExample((v) => !v)}
                    className={`px-3 py-1.5 rounded-xl border ${
                      includeExample
                        ? 'bg-blue-50 text-blue-700 border-blue-200'
                        : 'bg-white text-slate-500 border-slate-200'
                    }`}
                  >
                    <Volume2 className="w-3.5 h-3.5 inline mr-1" />
                    {includeExample ? '读词+例句' : '仅读单词'}
                  </button>
                  <button
                    onClick={() => setIntervalSec((s) => (s === 1.5 ? 2.5 : s === 2.5 ? 1.0 : 1.5))}
                    className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200"
                  >
                    间隔 {intervalSec}s
                  </button>
                  <button
                    onClick={() => {
                      setShuffled((v) => !v);
                      setCurrentIndex(0);
                    }}
                    className={`px-3 py-1.5 rounded-xl border inline-flex items-center gap-1 ${
                      shuffled
                        ? 'bg-amber-100 text-amber-800 border-amber-300'
                        : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                    <span>随机</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
