import React, { useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, Headphones, Layers, Sparkles, Volume2 } from 'lucide-react';
import { FlashcardDeck } from '../components/FlashcardDeck';
import { audioPlayer } from '../services/audioPlayer';
import { useApp } from '../store/AppContext';
import { WordItem } from '../types/pack';

interface WordbookViewProps {
  onStartListen: () => void;
  onStartQuiz: (words: WordItem[], title: string) => void;
}

export const WordbookView: React.FC<WordbookViewProps> = ({ onStartListen, onStartQuiz }) => {
  const { pack, trickyWords, settings, markWordStatus } = useApp();
  const [flashcardMode, setFlashcardMode] = useState(false);

  const grouped = useMemo(() => {
    const unitMap = new Map(pack.units.map((u) => [u.id, u]));
    const groups = new Map<string, { title: string; page: number; words: WordItem[] }>();
    for (const w of trickyWords) {
      const u = unitMap.get(w.unitId);
      if (!groups.has(w.unitId)) {
        groups.set(w.unitId, {
          title: u?.title ?? w.unitId,
          page: u?.pageNumber ?? 0,
          words: [],
        });
      }
      groups.get(w.unitId)!.words.push(w);
    }
    return Array.from(groups.values()).sort((a, b) => a.page - b.page);
  }, [pack.units, trickyWords]);

  if (flashcardMode && trickyWords.length > 0) {
    return (
      <FlashcardDeck
        title="生词本攻坚闪卡"
        words={trickyWords}
        onExit={() => setFlashcardMode(false)}
        onStartQuiz={(subset) => onStartQuiz(subset, '生词本攻坚测验')}
      />
    );
  }

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-rose-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900">自动生词本（{trickyWords.length} 词）</h1>
            <p className="text-xs sm:text-sm text-slate-500">
              刷卡点“还不熟/有点模糊”或测验答错的词都会自动收进来，考前把这里清零就稳啦！
            </p>
          </div>
        </div>

        {trickyWords.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              onClick={() => setFlashcardMode(true)}
              className="h-11 px-4 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-sm font-bold inline-flex items-center gap-1.5 active:scale-95"
            >
              <Layers className="w-4 h-4" />
              <span>生词刷卡</span>
            </button>
            <button
              onClick={onStartListen}
              className="h-11 px-4 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 text-sm font-bold inline-flex items-center gap-1.5 active:scale-95"
            >
              <Headphones className="w-4 h-4" />
              <span>生词磨耳朵</span>
            </button>
            <button
              onClick={() => onStartQuiz(trickyWords, '生词本复测')}
              className="h-11 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold inline-flex items-center gap-1.5 active:scale-95"
            >
              <Sparkles className="w-4 h-4" />
              <span>生词测验</span>
            </button>
          </div>
        )}
      </div>

      {trickyWords.length === 0 ? (
        <div className="bg-white rounded-3xl p-10 text-center border border-emerald-200 space-y-2">
          <div className="text-4xl">🎉</div>
          <h2 className="text-lg font-extrabold text-slate-900">生词本暂时是空的！</h2>
          <p className="text-sm text-slate-500">
            在闪卡里标记“还不熟 / 有点模糊”，或者在认读闯关里遇到错词，它们会自动出现在这里。
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {grouped.map((g) => (
            <div key={g.title} className="bg-white rounded-3xl p-5 border border-slate-200 space-y-3">
              <div className="text-sm font-extrabold text-slate-800">
                P{g.page} · {g.title} ({g.words.length})
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {g.words.map((w) => (
                  <div
                    key={w.id}
                    onClick={() => void audioPlayer.playKey(w.audioWordKey, settings.accent, 1.0, w.ttsText ?? w.en)}
                    className="cursor-pointer rounded-2xl p-3.5 bg-rose-50/40 hover:bg-rose-50 border border-rose-200/80 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="font-extrabold text-slate-900 flex items-center gap-1.5">
                        <Volume2 className="w-4 h-4 text-rose-500 shrink-0" />
                        <span className="truncate">{w.en}</span>
                      </div>
                      <div className="text-xs text-slate-600 mt-0.5 pl-5">{w.zh}</div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        markWordStatus(w.id, 'mastered');
                      }}
                      className="shrink-0 px-2.5 py-1.5 rounded-xl bg-white border border-emerald-200 text-emerald-700 text-xs font-bold hover:bg-emerald-50 inline-flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>已会</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
