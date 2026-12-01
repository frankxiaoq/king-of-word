import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  Headphones,
  Layers,
  Maximize2,
  Sparkles,
  Star,
  Volume2,
} from 'lucide-react';
import { FlashcardDeck } from '../components/FlashcardDeck';
import { SceneModal } from '../components/SceneModal';
import { audioPlayer } from '../services/audioPlayer';
import { useApp } from '../store/AppContext';
import { SceneImage, UnitModule, WordItem } from '../types/pack';

interface UnitStudyViewProps {
  unit: UnitModule;
  initialMode?: 'wall' | 'flashcard';
  onBack: () => void;
  onStartListen: (unitIds: string[], title: string) => void;
  onStartQuiz: (words: WordItem[], title: string) => void;
}

export const UnitStudyView: React.FC<UnitStudyViewProps> = ({
  unit,
  initialMode = 'wall',
  onBack,
  onStartListen,
  onStartQuiz,
}) => {
  const { settings, progressMap } = useApp();
  const [mode, setMode] = useState<'wall' | 'flashcard'>(initialMode);
  const [selectedSubgroup, setSelectedSubgroup] = useState<string>('all');
  const [selectedWordId, setSelectedWordId] = useState<string | null>(null);
  const [zoomScene, setZoomScene] = useState<SceneImage | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);

  const visibleWords = useMemo(() => {
    if (selectedSubgroup === 'all') return unit.words;
    return unit.words.filter((w) => w.tag === selectedSubgroup);
  }, [unit.words, selectedSubgroup]);

  const handlePlayWord = async (id: string, audioKey: string, fallbackText: string) => {
    audioPlayer.unlock();
    setPlayingId(id);
    try {
      await audioPlayer.playKey(audioKey, settings.accent, 1.0, fallbackText);
    } finally {
      setPlayingId((cur) => (cur === id ? null : cur));
    }
  };

  if (mode === 'flashcard') {
    return (
      <FlashcardDeck
        title={unit.title}
        words={visibleWords}
        sceneImages={unit.sceneImages}
        initialWordId={selectedWordId}
        onExit={() => {
          setSelectedWordId(null);
          setMode('wall');
        }}
        onStartQuiz={(subset) => onStartQuiz(subset, `${unit.title} · 小测验`)}
      />
    );
  }

  return (
    <div className="space-y-5">
      {/* Header Bar */}
      <div className="bg-white rounded-3xl p-4 sm:p-6 border border-slate-200/80 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <button
              onClick={onBack}
              className="w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center shrink-0 active:scale-95"
              aria-label="返回首页"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-lg bg-blue-100 text-blue-700 text-xs font-bold">
                  P{String(unit.pageNumber).padStart(2, '0')} / 20
                </span>
                <span className="text-xs font-semibold text-slate-400">{unit.enTitle}</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-1">{unit.title}</h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => {
                setSelectedWordId(null);
                setMode('flashcard');
              }}
              className="h-11 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold inline-flex items-center gap-1.5 shadow-xs active:scale-95"
            >
              <Layers className="w-4 h-4" />
              <span>闪卡认读</span>
            </button>
            <button
              onClick={() => onStartListen([unit.id], unit.title)}
              className="h-11 px-4 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 text-sm font-bold inline-flex items-center gap-1.5 active:scale-95"
            >
              <Headphones className="w-4 h-4" />
              <span>本单元磨耳朵</span>
            </button>
            <button
              onClick={() => onStartQuiz(unit.words, unit.title)}
              className="h-11 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold inline-flex items-center gap-1.5 active:scale-95"
            >
              <Sparkles className="w-4 h-4" />
              <span>本单元测验</span>
            </button>
          </div>
        </div>

        {unit.studyTip && (
          <div className="rounded-2xl bg-amber-50 border border-amber-200/80 px-4 py-3 text-xs sm:text-sm text-amber-900">
            💡 <strong>拼写与记忆提示：</strong>
            {unit.studyTip}
          </div>
        )}
      </div>

      {/* Extracted PDF Scene Illustrations */}
      {unit.sceneImages.length > 0 && (
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-slate-700">原书场景图解（点击可放大）</h2>
            <span className="text-xs text-slate-400">结合插图记忆英文词语</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {unit.sceneImages.map((img) => (
              <button
                key={img.id}
                type="button"
                onClick={() => setZoomScene(img)}
                className="group text-left bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-md transition-all"
              >
                <div className="relative h-36 bg-slate-100 overflow-hidden">
                  <img src={`./${img.src}`} alt={img.caption} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                  <div className="absolute bottom-2 right-2 w-8 h-8 rounded-lg bg-slate-900/60 text-white flex items-center justify-center">
                    <Maximize2 className="w-4 h-4" />
                  </div>
                </div>
                <div className="px-3 py-2">
                  <div className="text-xs font-bold text-blue-700 truncate">{img.caption}</div>
                  {img.zhCaption && <div className="text-[11px] text-slate-500 truncate">{img.zhCaption}</div>}
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Subgroup Filter Chips */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => setSelectedSubgroup('all')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition ${
            selectedSubgroup === 'all'
              ? 'bg-slate-900 text-white border-slate-900'
              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
          }`}
        >
          全部 ({unit.words.length})
        </button>
        {unit.subgroups.map((sg) => {
          const count = unit.words.filter((w) => w.tag === sg).length;
          return (
            <button
              key={sg}
              onClick={() => setSelectedSubgroup(sg)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition ${
                selectedSubgroup === sg
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {sg} ({count})
            </button>
          );
        })}
      </div>

      {/* Interactive Point-and-Read Word Wall */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {visibleWords.map((word) => {
          const status = progressMap[word.id]?.status ?? 'new';
          const isPlaying = playingId === word.id;
          return (
            <div
              key={word.id}
              onClick={() => void handlePlayWord(word.id, word.audioWordKey, word.ttsText ?? word.en)}
              className={`cursor-pointer rounded-2xl p-4 bg-white border transition-all active:scale-[0.98] flex flex-col justify-between gap-2 ${
                isPlaying
                  ? 'border-blue-500 ring-2 ring-blue-200 shadow-sm'
                  : status === 'tricky'
                    ? 'border-rose-200 hover:border-rose-400'
                    : status === 'mastered'
                      ? 'border-emerald-200 hover:border-emerald-400'
                      : 'border-slate-200 hover:border-blue-300'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-lg font-extrabold text-slate-900 break-words">{word.en}</span>
                    {word.priorityStar && <Star className="w-4 h-4 fill-amber-400 text-amber-500 shrink-0" />}
                  </div>
                  {settings.showSyllables && word.syllables && word.syllables !== word.en && (
                    <div className="text-xs text-blue-600 font-semibold mt-0.5">{word.syllables}</div>
                  )}
                  {settings.showIpa && word.ipa && (
                    <div className="text-xs font-mono text-slate-400">{word.ipa}</div>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <span
                    className={`w-2.5 h-2.5 rounded-full ${
                      status === 'mastered'
                        ? 'bg-emerald-500'
                        : status === 'tricky'
                          ? 'bg-rose-500'
                          : 'bg-slate-200'
                    }`}
                    title={status === 'mastered' ? '已掌握' : status === 'tricky' ? '生词' : '未学'}
                  />
                  <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                    <Volume2 className={`w-4 h-4 ${isPlaying ? 'animate-pulse' : ''}`} />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100">
                <span className="text-sm font-medium text-slate-700">{word.zh}</span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedWordId(word.id);
                    setMode('flashcard');
                  }}
                  className="shrink-0 text-xs font-bold text-blue-600 hover:underline px-2 py-1"
                >
                  看闪卡 →
                </button>
              </div>
            </div>
          );
        })}
      </section>

      {/* Interactive Grammar Reference Cards (P12, P19, P20) */}
      {unit.grammarCards && unit.grammarCards.length > 0 && (
        <section className="space-y-4 pt-2">
          <h2 className="text-lg font-extrabold text-slate-900">互动语法与规律速查板（点击任意一行听发音）</h2>
          {unit.grammarCards.map((card) => (
            <div key={card.id} className="bg-white rounded-3xl border border-amber-200 p-5 shadow-xs space-y-3">
              <div>
                <h3 className="text-base sm:text-lg font-extrabold text-slate-900">{card.title}</h3>
                {card.subtitle && <p className="text-xs text-slate-500 mt-0.5">{card.subtitle}</p>}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  {card.headers && (
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        {card.headers.map((h, i) => (
                          <th key={i} className="py-2 px-3 font-bold whitespace-nowrap">
                            {h}
                          </th>
                        ))}
                        <th className="py-2 px-2 w-10"></th>
                      </tr>
                    </thead>
                  )}
                  <tbody>
                    {card.rows.map((row, idx) => {
                      const rowId = `${card.id}_r${idx + 1}`;
                      const audioKey = row.audioKey ?? rowId;
                      return (
                        <tr
                          key={idx}
                          onClick={() => row.ttsText && void handlePlayWord(rowId, audioKey, row.ttsText)}
                          className={`border-b border-slate-100 last:border-0 transition-colors ${
                            row.ttsText ? 'cursor-pointer hover:bg-blue-50/60' : ''
                          } ${row.highlight ? 'bg-amber-50/40' : ''} ${
                            playingId === rowId ? 'bg-blue-100/70' : ''
                          }`}
                        >
                          {row.cells.map((cell, ci) => (
                            <td
                              key={ci}
                              className={`py-2.5 px-3 ${ci === 0 ? 'font-bold text-slate-800 whitespace-nowrap' : 'text-slate-700'}`}
                            >
                              {cell}
                            </td>
                          ))}
                          <td className="py-2.5 px-2 text-right">
                            {row.ttsText && (
                              <span className="inline-flex w-8 h-8 rounded-lg bg-blue-50 text-blue-600 items-center justify-center">
                                <Volume2 className={`w-4 h-4 ${playingId === rowId ? 'animate-pulse' : ''}`} />
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {card.tip && (
                <div className="text-xs text-amber-800 bg-amber-50 rounded-xl px-3.5 py-2 font-medium">
                  💡 {card.tip}
                </div>
              )}
            </div>
          ))}
        </section>
      )}

      <SceneModal image={zoomScene} onClose={() => setZoomScene(null)} />
    </div>
  );
};
