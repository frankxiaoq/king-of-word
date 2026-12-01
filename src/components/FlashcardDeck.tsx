import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Crown,
  Eye,
  EyeOff,
  HelpCircle,
  RotateCcw,
  Sparkles,
  Star,
  Volume2,
  XCircle,
} from 'lucide-react';
import { audioPlayer } from '../services/audioPlayer';
import { useApp } from '../store/AppContext';
import { MasteryStatus, SceneImage, WordItem } from '../types/pack';
import { FollowReadControl } from './FollowReadControl';
import { PronounceButton } from './PronounceButton';

interface FlashcardDeckProps {
  title: string;
  words: WordItem[];
  sceneImages?: SceneImage[];
  initialWordId?: string | null;
  onExit: () => void;
  onStartQuiz?: (subset: WordItem[]) => void;
}

export const FlashcardDeck: React.FC<FlashcardDeckProps> = ({
  title,
  words,
  sceneImages = [],
  initialWordId,
  onExit,
  onStartQuiz,
}) => {
  const { settings, updateSettings, progressMap, markWordStatus } = useApp();

  const [filterTrickyOnly, setFilterTrickyOnly] = useState(false);
  const [chunkIndex, setChunkIndex] = useState(0);
  const [cardIdx, setCardIdx] = useState(0);
  const [revealed, setRevealed] = useState(settings.alwaysShowMeaning);
  const [roundFinished, setRoundFinished] = useState(false);

  const filteredWords = useMemo(() => {
    if (!filterTrickyOnly) return words;
    const tricky = words.filter((w) => progressMap[w.id]?.status === 'tricky');
    return tricky.length > 0 ? tricky : words;
  }, [words, filterTrickyOnly, progressMap]);

  const chunkSize = settings.chunkSize === 0 ? filteredWords.length || 1 : settings.chunkSize;
  const totalChunks = Math.max(1, Math.ceil(filteredWords.length / chunkSize));

  useEffect(() => {
    if (!initialWordId) return;
    const idx = filteredWords.findIndex((w) => w.id === initialWordId);
    if (idx >= 0) {
      const targetChunk = Math.floor(idx / chunkSize);
      setChunkIndex(targetChunk);
      setCardIdx(idx % chunkSize);
    }
  }, [initialWordId, filteredWords, chunkSize]);

  const safeChunk = Math.min(chunkIndex, totalChunks - 1);
  const currentRoundWords = useMemo(() => {
    const start = safeChunk * chunkSize;
    return filteredWords.slice(start, start + chunkSize);
  }, [filteredWords, safeChunk, chunkSize]);

  const currentWord = currentRoundWords[cardIdx];

  useEffect(() => {
    setRevealed(settings.alwaysShowMeaning);
  }, [cardIdx, safeChunk, settings.alwaysShowMeaning]);

  useEffect(() => {
    if (!currentWord || roundFinished) return;
    audioPlayer.unlock();
    const t = setTimeout(() => {
      void audioPlayer.playKey(
        currentWord.audioWordKey,
        settings.accent,
        1.0,
        currentWord.ttsText ?? currentWord.en,
      );
    }, 150);
    return () => clearTimeout(t);
  }, [currentWord?.id, roundFinished, settings.accent]);

  const sceneById = useMemo(() => {
    const m = new Map<string, SceneImage>();
    sceneImages.forEach((s) => m.set(s.id, s));
    return m;
  }, [sceneImages]);

  if (currentRoundWords.length === 0) {
    return (
      <div className="bg-white rounded-3xl p-8 text-center border border-slate-200 shadow-sm">
        <p className="text-slate-600 mb-4">当前分组暂无单词。</p>
        <button onClick={onExit} className="px-5 py-2.5 rounded-xl bg-blue-600 text-white font-bold">
          返回词墙
        </button>
      </div>
    );
  }

  const handleMark = (status: MasteryStatus) => {
    if (!currentWord) return;
    markWordStatus(currentWord.id, status);
    audioPlayer.playSfx(status === 'mastered' ? 'correct' : 'wrong', settings.sfxEnabled);

    if (cardIdx + 1 < currentRoundWords.length) {
      setCardIdx((i) => i + 1);
    } else {
      audioPlayer.playSfx('celebrate', settings.sfxEnabled);
      setRoundFinished(true);
    }
  };

  const handleSelectChunk = (idx: number) => {
    setChunkIndex(idx);
    setCardIdx(0);
    setRoundFinished(false);
  };

  if (roundFinished) {
    const masteredInRound = currentRoundWords.filter((w) => progressMap[w.id]?.status === 'mastered').length;
    return (
      <div className="max-w-2xl mx-auto bg-white rounded-3xl p-8 border border-amber-200 shadow-md text-center animate-pop">
        <div className="w-20 h-20 mx-auto rounded-3xl bg-gradient-to-br from-amber-400 to-orange-500 text-white flex items-center justify-center shadow-md mb-4">
          <Crown className="w-10 h-10" />
        </div>
        <h2 className="text-2xl font-extrabold text-slate-900">太棒了！本组 {currentRoundWords.length} 个词刷完啦！</h2>
        <p className="text-slate-600 mt-2">
          本组已掌握 <span className="font-bold text-emerald-600">{masteredInRound}</span> / {currentRoundWords.length} 词
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {safeChunk + 1 < totalChunks && (
            <button
              onClick={() => handleSelectChunk(safeChunk + 1)}
              className="px-6 py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-sm active:scale-95"
            >
              继续下一组 ({safeChunk + 2}/{totalChunks})
            </button>
          )}
          {onStartQuiz && (
            <button
              onClick={() => onStartQuiz(currentRoundWords)}
              className="px-6 py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white font-bold shadow-sm active:scale-95 inline-flex items-center gap-2"
            >
              <Sparkles className="w-4 h-4" />
              <span>测一测本组单词</span>
            </button>
          )}
          <button
            onClick={() => {
              setCardIdx(0);
              setRoundFinished(false);
            }}
            className="px-5 py-3.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-4 h-4" />
            <span>再刷一遍</span>
          </button>
          <button
            onClick={onExit}
            className="px-5 py-3.5 rounded-2xl bg-white border border-slate-200 text-slate-700 font-bold"
          >
            返回词墙
          </button>
        </div>
      </div>
    );
  }

  const wordStatus = progressMap[currentWord.id]?.status ?? 'new';
  const linkedScene = currentWord.sceneId ? sceneById.get(currentWord.sceneId) : sceneImages[0];
  const trickyCount = words.filter((w) => progressMap[w.id]?.status === 'tricky').length;

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      {/* Top Controls & Micro-round Selector */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-white rounded-2xl p-3 border border-slate-200/80 shadow-xs">
        <div className="flex items-center gap-2">
          <button
            onClick={onExit}
            className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>词墙</span>
          </button>
          <span className="text-sm font-bold text-slate-800 truncate max-w-[180px] sm:max-w-xs">{title}</span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {trickyCount > 0 && (
            <button
              onClick={() => {
                setFilterTrickyOnly((v) => !v);
                setChunkIndex(0);
                setCardIdx(0);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                filterTrickyOnly
                  ? 'bg-rose-500 text-white border-rose-500'
                  : 'bg-rose-50 text-rose-600 border-rose-200'
              }`}
            >
              仅生词 ({trickyCount})
            </button>
          )}

          <button
            onClick={() => updateSettings({ showSyllables: !settings.showSyllables })}
            className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border ${
              settings.showSyllables
                ? 'bg-blue-50 text-blue-700 border-blue-200'
                : 'bg-white text-slate-500 border-slate-200'
            }`}
          >
            音节拆分
          </button>

          <button
            onClick={() => updateSettings({ alwaysShowMeaning: !settings.alwaysShowMeaning })}
            className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border inline-flex items-center gap-1 ${
              settings.alwaysShowMeaning
                ? 'bg-amber-50 text-amber-800 border-amber-200'
                : 'bg-white text-slate-500 border-slate-200'
            }`}
          >
            {settings.alwaysShowMeaning ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            <span>常显中文</span>
          </button>

          <select
            value={settings.chunkSize}
            onChange={(e) => {
              updateSettings({ chunkSize: Number(e.target.value) as 10 | 15 | 0 });
              setChunkIndex(0);
              setCardIdx(0);
            }}
            className="px-2.5 py-1.5 rounded-xl text-xs font-bold bg-slate-50 border border-slate-200 text-slate-700"
            aria-label="每组词数"
          >
            <option value={10}>10词/组</option>
            <option value={15}>15词/组</option>
            <option value={0}>整单元</option>
          </select>
        </div>
      </div>

      {/* Micro-round Pills */}
      {totalChunks > 1 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {Array.from({ length: totalChunks }, (_, idx) => {
            const start = idx * chunkSize + 1;
            const end = Math.min(filteredWords.length, (idx + 1) * chunkSize);
            return (
              <button
                key={idx}
                onClick={() => handleSelectChunk(idx)}
                className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                  safeChunk === idx
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                第 {idx + 1} 组 ({start}-{end})
              </button>
            );
          })}
        </div>
      )}

      {/* Progress Bar */}
      <div className="flex items-center gap-3">
        <div className="flex-1 h-2.5 bg-slate-200/80 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-blue-500 to-emerald-500 transition-all duration-300"
            style={{ width: `${((cardIdx + 1) / currentRoundWords.length) * 100}%` }}
          />
        </div>
        <span className="text-xs font-bold text-slate-600 tabular-nums">
          {cardIdx + 1} / {currentRoundWords.length}
        </span>
      </div>

      {/* Main Flashcard */}
      <div className="bg-white rounded-3xl border border-amber-200/80 shadow-md overflow-hidden animate-pop">
        <div className="p-5 sm:p-7 space-y-5">
          {/* Card top meta + optional scene thumbnail */}
          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-bold">
                {currentWord.tag}
              </span>
              {currentWord.priorityStar && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-bold">
                  <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                  高频必背
                </span>
              )}
              {wordStatus === 'mastered' && (
                <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold">
                  已掌握
                </span>
              )}
              {wordStatus === 'tricky' && (
                <span className="px-2.5 py-1 rounded-full bg-rose-100 text-rose-700 text-xs font-bold">
                  生词重点
                </span>
              )}
            </div>

            {linkedScene && (
              <img
                src={`./${linkedScene.src}`}
                alt={linkedScene.caption}
                className="w-24 h-16 sm:w-32 sm:h-20 object-cover rounded-2xl border border-slate-200 shrink-0 shadow-xs"
              />
            )}
          </div>

          {/* Word Display */}
          <div className="text-center py-2 space-y-2">
            <button
              type="button"
              onClick={() =>
                void audioPlayer.playKey(
                  currentWord.audioWordKey,
                  settings.accent,
                  1.0,
                  currentWord.ttsText ?? currentWord.en,
                )
              }
              className="group inline-flex flex-col items-center focus:outline-none"
            >
              <div className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 group-hover:text-blue-600 transition-colors">
                {settings.showSyllables && currentWord.syllables ? currentWord.syllables : currentWord.en}
              </div>
              {settings.showSyllables && currentWord.syllables && currentWord.syllables !== currentWord.en && (
                <div className="text-sm text-slate-400 font-medium mt-1">拼写：{currentWord.en}</div>
              )}
            </button>

            {settings.showIpa && currentWord.ipa && (
              <div className="text-base sm:text-lg font-mono text-slate-500">{currentWord.ipa}</div>
            )}

            <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5">
              <PronounceButton
                audioKey={currentWord.audioWordKey}
                fallbackText={currentWord.ttsText ?? currentWord.en}
                label="标准发音"
                size="lg"
                variant="primary"
              />
              <PronounceButton
                audioKey={currentWord.audioWordKey}
                fallbackText={currentWord.ttsText ?? currentWord.en}
                rate={0.75}
                label="慢速 0.75x"
                size="lg"
                variant="soft"
              />
            </div>
          </div>

          {/* Tap-to-Reveal Chinese Meaning */}
          <div
            onClick={() => setRevealed((r) => !r)}
            className={`cursor-pointer rounded-2xl p-4 text-center border transition-all ${
              revealed
                ? 'bg-amber-50/80 border-amber-200'
                : 'bg-slate-50 hover:bg-slate-100 border-dashed border-slate-300'
            }`}
          >
            {revealed ? (
              <div className="space-y-1">
                <div className="text-xl sm:text-2xl font-extrabold text-slate-900">{currentWord.zh}</div>
                {currentWord.tip && (
                  <div className="text-xs sm:text-sm text-amber-800 font-medium bg-amber-100/70 inline-block px-3 py-1 rounded-xl mt-1">
                    💡 {currentWord.tip}
                  </div>
                )}
              </div>
            ) : (
              <div className="text-sm font-bold text-slate-500 py-1">👆 点击这里查看中文意思与记忆贴士</div>
            )}
          </div>

          {/* Example Sentence */}
          {currentWord.exampleEn && (
            <div className="bg-blue-50/60 border border-blue-100 rounded-2xl p-4 flex items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="text-base sm:text-lg font-bold text-slate-800">{currentWord.exampleEn}</div>
                {revealed && currentWord.exampleZh && (
                  <div className="text-sm text-slate-600">{currentWord.exampleZh}</div>
                )}
              </div>
              {currentWord.audioExampleKey && (
                <button
                  type="button"
                  onClick={() =>
                    void audioPlayer.playKey(
                      currentWord.audioExampleKey!,
                      settings.accent,
                      1.0,
                      currentWord.ttsExampleText ?? currentWord.exampleEn,
                    )
                  }
                  className="shrink-0 w-11 h-11 rounded-xl bg-white border border-blue-200 text-blue-600 flex items-center justify-center hover:bg-blue-600 hover:text-white transition active:scale-95 shadow-xs"
                  title="朗读例句"
                >
                  <Volume2 className="w-5 h-5" />
                </button>
              )}
            </div>
          )}

          {/* Follow-read voice recording & comparison */}
          <FollowReadControl
            audioKey={currentWord.audioWordKey}
            wordText={currentWord.ttsText ?? currentWord.en}
          />
        </div>

        {/* Big Bottom Mastery Action Buttons */}
        <div className="bg-slate-50 border-t border-slate-200/80 p-4 grid grid-cols-3 gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={() => handleMark('tricky')}
            className="h-14 rounded-2xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-extrabold text-sm sm:text-base flex items-center justify-center gap-1.5 active:scale-95 transition"
          >
            <XCircle className="w-5 h-5" />
            <span>还不熟</span>
          </button>
          <button
            type="button"
            onClick={() => handleMark('tricky')}
            className="h-14 rounded-2xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 font-extrabold text-sm sm:text-base flex items-center justify-center gap-1.5 active:scale-95 transition"
          >
            <HelpCircle className="w-5 h-5" />
            <span>有点模糊</span>
          </button>
          <button
            type="button"
            onClick={() => handleMark('mastered')}
            className="h-14 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm sm:text-base flex items-center justify-center gap-1.5 shadow-sm active:scale-95 transition"
          >
            <CheckCircle2 className="w-5 h-5" />
            <span>我认识了</span>
          </button>
        </div>
      </div>

      {/* Prev / Next Navigation without changing status */}
      <div className="flex items-center justify-between pt-1">
        <button
          type="button"
          disabled={cardIdx === 0}
          onClick={() => setCardIdx((i) => Math.max(0, i - 1))}
          className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm font-bold text-slate-600 disabled:opacity-40 inline-flex items-center gap-1"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>上一个</span>
        </button>
        <button
          type="button"
          onClick={() => {
            if (cardIdx + 1 < currentRoundWords.length) {
              setCardIdx((i) => i + 1);
            } else {
              setRoundFinished(true);
            }
          }}
          className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm font-bold text-slate-600 inline-flex items-center gap-1"
        >
          <span>跳过看下一个</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
