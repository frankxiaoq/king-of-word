import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Crown,
  Flame,
  RotateCcw,
  Sparkles,
  Volume2,
  XCircle,
} from 'lucide-react';
import { audioPlayer } from '../services/audioPlayer';
import { useApp } from '../store/AppContext';
import { WordItem } from '../types/pack';

type QuizMode = 'mixed' | 'listen_pick_en' | 'en_to_zh' | 'zh_to_en';
type QuestionKind = 'listen_pick_en' | 'en_to_zh' | 'zh_to_en';

interface QuizQuestion {
  target: WordItem;
  kind: QuestionKind;
  options: WordItem[];
}

interface QuizViewProps {
  presetWords?: WordItem[] | null;
  presetTitle?: string;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const QuizView: React.FC<QuizViewProps> = ({ presetWords, presetTitle }) => {
  const { pack, allWords, trickyWords, currentSprintDay, settings, markWordStatus, recordQuizRound } = useApp();

  const [source, setSource] = useState<'preset' | 'sprint' | 'core' | 'tricky'>(
    presetWords && presetWords.length >= 4 ? 'preset' : 'sprint',
  );
  const [mode, setMode] = useState<QuizMode>('mixed');
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [qIdx, setQIdx] = useState<number>(0);
  const [selectedOptId, setSelectedOptId] = useState<string | null>(null);
  const [combo, setCombo] = useState<number>(0);
  const [bestCombo, setBestCombo] = useState<number>(0);
  const [missedWords, setMissedWords] = useState<WordItem[]>([]);
  const [correctCount, setCorrectCount] = useState<number>(0);
  const [finished, setFinished] = useState<boolean>(false);

  const pool = useMemo(() => {
    if (source === 'preset' && presetWords && presetWords.length > 0) return presetWords;
    if (source === 'tricky') return trickyWords;
    if (source === 'core') {
      return pack.units.filter((u) => u.tier === 'core').flatMap((u) => u.words);
    }
    const plan = pack.sprintPlan.find((d) => d.day === currentSprintDay) ?? pack.sprintPlan[0];
    return pack.units.filter((u) => plan.unitIds.includes(u.id)).flatMap((u) => u.words);
  }, [source, presetWords, trickyWords, pack, currentSprintDay]);

  const startRound = (customPool?: WordItem[], overrideMode?: QuizMode) => {
    const activePool = customPool ?? pool;
    const activeMode = overrideMode ?? mode;
    if (activePool.length === 0) return;

    const roundWords = shuffle(activePool).slice(0, Math.min(10, activePool.length));
    const distractorSource = activePool.length >= 8 ? activePool : allWords;
    const kinds: QuestionKind[] = ['listen_pick_en', 'en_to_zh', 'zh_to_en'];

    const built: QuizQuestion[] = roundWords.map((target, idx) => {
      const kind: QuestionKind = activeMode === 'mixed' ? kinds[idx % kinds.length] : activeMode;
      const distractors = shuffle(
        distractorSource.filter((w) => w.id !== target.id && w.en !== target.en && w.zh !== target.zh),
      ).slice(0, 3);
      return {
        target,
        kind,
        options: shuffle([target, ...distractors]),
      };
    });

    setQuestions(built);
    setQIdx(0);
    setSelectedOptId(null);
    setCombo(0);
    setBestCombo(0);
    setMissedWords([]);
    setCorrectCount(0);
    setFinished(false);
  };

  useEffect(() => {
    if (presetWords && presetWords.length > 0) {
      setSource('preset');
      startRound(presetWords);
    } else {
      startRound(pool);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [presetWords]);

  const currentQ = questions[qIdx];

  useEffect(() => {
    if (!currentQ || finished) return;
    if (currentQ.kind === 'listen_pick_en' || currentQ.kind === 'en_to_zh') {
      audioPlayer.unlock();
      const t = setTimeout(() => {
        void audioPlayer.playKey(
          currentQ.target.audioWordKey,
          settings.accent,
          1.0,
          currentQ.target.ttsText ?? currentQ.target.en,
        );
      }, 150);
      return () => clearTimeout(t);
    }
  }, [currentQ, finished, settings.accent]);

  const handleChoose = (opt: WordItem) => {
    if (!currentQ || selectedOptId) return;
    setSelectedOptId(opt.id);
    const isCorrect = opt.id === currentQ.target.id;

    if (isCorrect) {
      const nextCombo = combo + 1;
      setCombo(nextCombo);
      setBestCombo((b) => Math.max(b, nextCombo));
      setCorrectCount((c) => c + 1);
      markWordStatus(currentQ.target.id, 'mastered', true);
      audioPlayer.playSfx('correct', settings.sfxEnabled);
    } else {
      setCombo(0);
      setMissedWords((prev) => (prev.some((w) => w.id === currentQ.target.id) ? prev : [...prev, currentQ.target]));
      markWordStatus(currentQ.target.id, 'tricky', true);
      audioPlayer.playSfx('wrong', settings.sfxEnabled);
    }

    setTimeout(() => {
      if (qIdx + 1 < questions.length) {
        setQIdx((i) => i + 1);
        setSelectedOptId(null);
      } else {
        const finalCorrect = isCorrect ? correctCount + 1 : correctCount;
        recordQuizRound(finalCorrect, questions.length);
        audioPlayer.playSfx('celebrate', settings.sfxEnabled);
        setFinished(true);
      }
    }, 850);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {/* Config Bar */}
      <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-500" />
            <h1 className="text-lg sm:text-xl font-extrabold text-slate-900">
              {source === 'preset' && presetTitle ? presetTitle : '认读小测验（每轮 10 题）'}
            </h1>
          </div>
          <button
            onClick={() => startRound()}
            className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1 active:scale-95"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>重新出题</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {presetWords && presetWords.length > 0 && (
            <button
              onClick={() => {
                setSource('preset');
                startRound(presetWords);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${
                source === 'preset'
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-slate-50 text-slate-700 border-slate-200'
              }`}
            >
              当前选中 ({presetWords.length})
            </button>
          )}
          {(
            [
              { id: 'sprint', label: `Day ${currentSprintDay} 今日词汇` },
              { id: 'core', label: '参赛核心 P1-9' },
              { id: 'tricky', label: `生词本 (${trickyWords.length})` },
            ] as const
          ).map((s) => (
            <button
              key={s.id}
              onClick={() => {
                setSource(s.id);
                const nextPool =
                  s.id === 'tricky'
                    ? trickyWords
                    : s.id === 'core'
                      ? pack.units.filter((u) => u.tier === 'core').flatMap((u) => u.words)
                      : pack.units
                          .filter((u) =>
                            (pack.sprintPlan.find((d) => d.day === currentSprintDay) ?? pack.sprintPlan[0]).unitIds.includes(u.id),
                          )
                          .flatMap((u) => u.words);
                startRound(nextPool);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${
                source === s.id
                  ? 'bg-amber-500 text-white border-amber-500'
                  : 'bg-slate-50 text-slate-700 border-slate-200'
              }`}
            >
              {s.label}
            </button>
          ))}

          <select
            value={mode}
            onChange={(e) => {
              const nextMode = e.target.value as QuizMode;
              setMode(nextMode);
              startRound(pool, nextMode);
            }}
            className="px-3 py-1.5 rounded-xl text-xs font-bold bg-white border border-slate-200 text-slate-700"
          >
            <option value="mixed">混合题型</option>
            <option value="listen_pick_en">听音选词</option>
            <option value="en_to_zh">看英选义</option>
            <option value="zh_to_en">看中选英</option>
          </select>
        </div>
      </div>

      {pool.length === 0 ? (
        <div className="bg-white rounded-3xl p-8 text-center border border-slate-200">
          <p className="text-slate-500">当前题库为空，请切换上方范围（例如“参赛核心 P1-9”）。</p>
        </div>
      ) : finished ? (
        <div className="bg-white rounded-3xl p-7 sm:p-9 border border-amber-200 shadow-md text-center space-y-5 animate-pop">
          <div className="w-20 h-20 mx-auto rounded-3xl bg-gradient-to-br from-amber-400 to-orange-500 text-white flex items-center justify-center shadow-md">
            <Crown className="w-10 h-10" />
          </div>
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900">
              闯关完成！答对 {correctCount} / {questions.length} 题
            </h2>
            <p className="text-sm text-slate-500 mt-1">最高连对 {bestCombo} 题 · 错题已自动收进生词本</p>
          </div>

          {missedWords.length > 0 && (
            <div className="text-left bg-rose-50/70 border border-rose-200 rounded-2xl p-4 space-y-2">
              <div className="text-xs font-extrabold text-rose-700">本轮需要再记一记的词（{missedWords.length} 个）：</div>
              <div className="flex flex-wrap gap-2">
                {missedWords.map((w) => (
                  <button
                    key={w.id}
                    onClick={() => void audioPlayer.playKey(w.audioWordKey, settings.accent, 1.0, w.ttsText ?? w.en)}
                    className="px-3 py-1.5 rounded-xl bg-white border border-rose-200 text-xs font-bold text-slate-800 inline-flex items-center gap-1.5"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-rose-500" />
                    <span>{w.en}</span>
                    <span className="text-slate-500">({w.zh})</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-3">
            {missedWords.length > 0 && (
              <button
                onClick={() => startRound(missedWords)}
                className="px-6 py-3 rounded-2xl bg-rose-500 hover:bg-rose-600 text-white font-bold active:scale-95"
              >
                马上再练这 {missedWords.length} 个错词
              </button>
            )}
            <button
              onClick={() => startRound()}
              className="px-6 py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold active:scale-95"
            >
              再来一轮 10 题
            </button>
          </div>
        </div>
      ) : currentQ ? (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-md space-y-6 animate-pop">
          {/* Progress + Combo */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex-1 h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-600 transition-all duration-300"
                style={{ width: `${((qIdx + 1) / questions.length) * 100}%` }}
              />
            </div>
            <div className="flex items-center gap-2 shrink-0 text-xs font-bold">
              {combo >= 2 && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 text-amber-800">
                  <Flame className="w-3.5 h-3.5 text-orange-500" />
                  {combo} 连对
                </span>
              )}
              <span className="text-slate-500 tabular-nums">
                {qIdx + 1} / {questions.length}
              </span>
            </div>
          </div>

          {/* Prompt */}
          <div className="text-center space-y-3 py-2">
            <span className="inline-block px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-bold">
              {currentQ.kind === 'listen_pick_en'
                ? '听发音，选出正确的英文词'
                : currentQ.kind === 'en_to_zh'
                  ? '看英文词，选出正确的中文意思'
                  : '看中文意思，选出正确的英文词'}
            </span>

            {currentQ.kind === 'listen_pick_en' ? (
              <div className="py-2">
                <button
                  onClick={() =>
                    void audioPlayer.playKey(
                      currentQ.target.audioWordKey,
                      settings.accent,
                      1.0,
                      currentQ.target.ttsText ?? currentQ.target.en,
                    )
                  }
                  className="mx-auto w-20 h-20 rounded-full bg-blue-600 hover:bg-blue-700 text-white shadow-md flex items-center justify-center active:scale-95 transition"
                >
                  <Volume2 className="w-9 h-9" />
                </button>
                <div className="text-xs text-slate-400 mt-2">点击喇叭可再听一遍</div>
              </div>
            ) : currentQ.kind === 'en_to_zh' ? (
              <div className="space-y-2">
                <div className="text-3xl sm:text-4xl font-extrabold text-slate-900">{currentQ.target.en}</div>
                <button
                  onClick={() =>
                    void audioPlayer.playKey(
                      currentQ.target.audioWordKey,
                      settings.accent,
                      1.0,
                      currentQ.target.ttsText ?? currentQ.target.en,
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 text-blue-700 text-xs font-bold"
                >
                  <Volume2 className="w-4 h-4" />
                  <span>点我听读音</span>
                </button>
              </div>
            ) : (
              <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 py-2">{currentQ.target.zh}</div>
            )}
          </div>

          {/* 2x2 Options */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {currentQ.options.map((opt) => {
              const chosen = selectedOptId === opt.id;
              const isRight = opt.id === currentQ.target.id;
              let btnStyle = 'bg-slate-50 hover:bg-blue-50 border-slate-200 hover:border-blue-300 text-slate-800';
              if (selectedOptId) {
                if (isRight) {
                  btnStyle = 'bg-emerald-50 border-emerald-500 text-emerald-900 ring-2 ring-emerald-200';
                } else if (chosen) {
                  btnStyle = 'bg-rose-50 border-rose-500 text-rose-900';
                } else {
                  btnStyle = 'bg-slate-50 border-slate-200 text-slate-400 opacity-70';
                }
              }

              const label = currentQ.kind === 'en_to_zh' ? opt.zh : opt.en;
              return (
                <button
                  key={opt.id}
                  disabled={!!selectedOptId}
                  onClick={() => handleChoose(opt)}
                  className={`min-h-[68px] p-4 rounded-2xl border-2 text-left font-bold text-base sm:text-lg transition-all flex items-center justify-between gap-2 active:scale-[0.98] ${btnStyle}`}
                >
                  <span className="break-words">{label}</span>
                  {selectedOptId && isRight && <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />}
                  {selectedOptId && chosen && !isRight && <XCircle className="w-5 h-5 text-rose-500 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
};
