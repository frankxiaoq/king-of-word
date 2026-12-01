import React, { useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, Crown, Headphones, Play, Sparkles, Star } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { PackTier, UnitModule } from '../types/pack';

interface HomeViewProps {
  onOpenUnit: (unitId: string, mode?: 'wall' | 'flashcard') => void;
  onStartListen: (unitIds: string[], title: string) => void;
  onStartQuiz: (unitIds: string[], title: string) => void;
}

const TIER_INFO: Record<PackTier, { label: string; badge: string; ring: string; pill: string }> = {
  core: {
    label: '参赛核心词汇（P1–P9）',
    badge: '比赛必考',
    ring: 'border-blue-200 hover:border-blue-400',
    pill: 'bg-blue-100 text-blue-700',
  },
  appendix: {
    label: '专题附录与语法速查（P10–P14, P19–P20）',
    badge: '专题高频',
    ring: 'border-amber-200 hover:border-amber-400',
    pill: 'bg-amber-100 text-amber-800',
  },
  extension: {
    label: '拓展词汇加餐（P15–P18）',
    badge: '拓展提升',
    ring: 'border-emerald-200 hover:border-emerald-400',
    pill: 'bg-emerald-100 text-emerald-700',
  },
};

export const HomeView: React.FC<HomeViewProps> = ({ onOpenUnit, onStartListen, onStartQuiz }) => {
  const { pack, allWords, progressMap, currentSprintDay, todayLog, toggleSprintDayDone, trickyWords } = useApp();
  const [selectedDay, setSelectedDay] = useState<number>(currentSprintDay);
  const [tierFilter, setTierFilter] = useState<PackTier | 'all'>('all');

  const stats = useMemo(() => {
    let mastered = 0;
    let tricky = 0;
    for (const w of allWords) {
      const s = progressMap[w.id]?.status;
      if (s === 'mastered') mastered++;
      else if (s === 'tricky') tricky++;
    }
    const coreWords = pack.units.filter((u) => u.tier === 'core').flatMap((u) => u.words);
    const coreMastered = coreWords.filter((w) => progressMap[w.id]?.status === 'mastered').length;
    return {
      total: allWords.length,
      mastered,
      tricky,
      coreTotal: coreWords.length,
      coreMastered,
    };
  }, [allWords, pack.units, progressMap]);

  const activeDayPlan = useMemo(
    () => pack.sprintPlan.find((d) => d.day === selectedDay) ?? pack.sprintPlan[0],
    [pack.sprintPlan, selectedDay],
  );

  const activeDayUnits = useMemo(
    () => pack.units.filter((u) => activeDayPlan.unitIds.includes(u.id)),
    [pack.units, activeDayPlan],
  );

  const getUnitMastery = (unit: UnitModule) => {
    const mastered = unit.words.filter((w) => progressMap[w.id]?.status === 'mastered').length;
    const tricky = unit.words.filter((w) => progressMap[w.id]?.status === 'tricky').length;
    const pct = unit.words.length > 0 ? Math.round((mastered / unit.words.length) * 100) : 0;
    return { mastered, tricky, pct };
  };

  const visibleUnits = useMemo(
    () => (tierFilter === 'all' ? pack.units : pack.units.filter((u) => u.tier === tierFilter)),
    [pack.units, tierFilter],
  );

  const isDayDone = todayLog.completedSprintDays.includes(activeDayPlan.day);

  return (
    <div className="space-y-6">
      {/* Top Hero Progress Banner */}
      <section className="rounded-3xl bg-gradient-to-br from-blue-600 via-blue-500 to-indigo-600 text-white p-5 sm:p-7 shadow-md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-xs font-bold">
              <Crown className="w-4 h-4 text-amber-300" />
              <span>7 天“词王争霸赛”冲刺计划 · 第 {currentSprintDay} 天</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              多听、多读、认熟词，拿下词王小皇冠！
            </h1>
            <p className="text-blue-100 text-sm sm:text-base max-w-2xl">
              核心参赛词库已掌握 <strong className="text-white">{stats.coreMastered}</strong> / {stats.coreTotal} 词 ·
              全册累计掌握 <strong className="text-white">{stats.mastered}</strong> / {stats.total} 词
              {trickyWords.length > 0 ? ` · 生词本待巩固 ${trickyWords.length} 词` : ''}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 sm:gap-3 shrink-0">
            <div className="bg-white/15 backdrop-blur-xs rounded-2xl px-3.5 py-2.5 text-center">
              <div className="text-xl sm:text-2xl font-extrabold">{todayLog.studiedWordIds.length}</div>
              <div className="text-[11px] text-blue-100 font-medium">今日认读词</div>
            </div>
            <div className="bg-white/15 backdrop-blur-xs rounded-2xl px-3.5 py-2.5 text-center">
              <div className="text-xl sm:text-2xl font-extrabold">{todayLog.quizCount}</div>
              <div className="text-[11px] text-blue-100 font-medium">今日闯关轮</div>
            </div>
            <div className="bg-white/15 backdrop-blur-xs rounded-2xl px-3.5 py-2.5 text-center">
              <div className="text-xl sm:text-2xl font-extrabold">{Math.round(todayLog.listenSeconds / 60)}m</div>
              <div className="text-[11px] text-blue-100 font-medium">今日磨耳朵</div>
            </div>
          </div>
        </div>
      </section>

      {/* 7-Day Sprint Selector + Today's Task Card */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">7 天冲刺路线图</h2>
          <span className="text-xs text-slate-500 font-medium">点击任意一天查看任务</span>
        </div>

        <div className="grid grid-cols-7 gap-2 overflow-x-auto pb-1">
          {pack.sprintPlan.map((day) => {
            const active = day.day === selectedDay;
            const done = todayLog.completedSprintDays.includes(day.day);
            const isToday = day.day === currentSprintDay;
            return (
              <button
                key={day.day}
                onClick={() => setSelectedDay(day.day)}
                className={`min-w-[82px] rounded-2xl p-3 text-left border transition-all active:scale-95 ${
                  active
                    ? 'bg-amber-50 border-amber-400 shadow-sm ring-2 ring-amber-200'
                    : 'bg-white border-slate-200 hover:border-amber-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-lg">{day.badgeIcon}</span>
                  {done ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  ) : isToday ? (
                    <span className="px-1.5 py-0.5 rounded-md bg-blue-600 text-white text-[10px] font-bold">今天</span>
                  ) : null}
                </div>
                <div className="mt-1.5 text-xs font-extrabold text-slate-800">Day {day.day}</div>
                <div className="text-[11px] text-slate-500 truncate">{day.title.replace(/第 \d 天 · /, '')}</div>
              </button>
            );
          })}
        </div>

        {/* Active Day Detail Panel */}
        <div className="bg-white rounded-3xl border border-amber-200 p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-2xl">{activeDayPlan.badgeIcon}</span>
                <h3 className="text-lg sm:text-xl font-extrabold text-slate-900">{activeDayPlan.title}</h3>
              </div>
              <p className="text-sm text-slate-600 mt-1">{activeDayPlan.goal}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                onClick={() => onStartListen(activeDayPlan.unitIds, activeDayPlan.title)}
                className="h-11 px-4 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold text-sm inline-flex items-center gap-1.5 active:scale-95"
              >
                <Headphones className="w-4 h-4" />
                <span>今日磨耳朵</span>
              </button>
              <button
                onClick={() => onStartQuiz(activeDayPlan.unitIds, activeDayPlan.title)}
                className="h-11 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm inline-flex items-center gap-1.5 shadow-xs active:scale-95"
              >
                <Sparkles className="w-4 h-4" />
                <span>今日小测验</span>
              </button>
              <button
                onClick={() => toggleSprintDayDone(activeDayPlan.day)}
                className={`h-11 px-4 rounded-xl font-bold text-sm inline-flex items-center gap-1.5 border active:scale-95 ${
                  isDayDone
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-emerald-50'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{isDayDone ? '已打卡完成' : '打卡完成'}</span>
              </button>
            </div>
          </div>

          <div className="text-xs sm:text-sm text-amber-800 bg-amber-50/80 border border-amber-100 rounded-2xl px-4 py-2.5">
            💡 <strong>学习建议：</strong>
            {activeDayPlan.focusTip}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {activeDayUnits.map((unit) => {
              const { mastered, pct } = getUnitMastery(unit);
              return (
                <div
                  key={unit.id}
                  onClick={() => onOpenUnit(unit.id, 'wall')}
                  className="cursor-pointer rounded-2xl p-3.5 bg-slate-50/80 hover:bg-blue-50/60 border border-slate-200 hover:border-blue-300 transition-all flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-blue-600">
                      P{unit.pageNumber} · {unit.words.length} 词
                    </div>
                    <div className="font-extrabold text-slate-800 truncate">{unit.title}</div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      已掌握 {mastered}/{unit.words.length} ({pct}%)
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenUnit(unit.id, 'flashcard');
                    }}
                    className="shrink-0 h-10 px-3 rounded-xl bg-white border border-blue-200 text-blue-600 text-xs font-bold inline-flex items-center gap-1 hover:bg-blue-600 hover:text-white transition"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>刷卡</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Full 20-Page Tiered Unit Browser */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">全册 20 页图解词库</h2>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'all', label: '全册 20 页' },
                { id: 'core', label: '参赛核心 P1-9' },
                { id: 'appendix', label: '专题附录 P10-14,19-20' },
                { id: 'extension', label: '拓展加餐 P15-18' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                onClick={() => setTierFilter(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition ${
                  tierFilter === tab.id
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleUnits.map((unit) => {
            const meta = TIER_INFO[unit.tier];
            const { mastered, tricky, pct } = getUnitMastery(unit);
            const cover = unit.sceneImages[0];
            return (
              <div
                key={unit.id}
                onClick={() => onOpenUnit(unit.id, 'wall')}
                className={`cursor-pointer bg-white rounded-3xl border ${meta.ring} shadow-xs hover:shadow-md transition-all overflow-hidden flex flex-col`}
              >
                {cover ? (
                  <div className="relative h-36 bg-slate-100 overflow-hidden">
                    <img
                      src={`./${cover.src}`}
                      alt={unit.title}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-xl bg-slate-900/70 text-white text-xs font-bold backdrop-blur-xs">
                      P{String(unit.pageNumber).padStart(2, '0')} / 20
                    </span>
                    <span className={`absolute top-3 right-3 px-2.5 py-1 rounded-xl text-xs font-bold ${meta.pill}`}>
                      {meta.badge}
                    </span>
                  </div>
                ) : (
                  <div className="px-5 pt-4 flex items-center justify-between">
                    <span className="px-2.5 py-1 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold">
                      P{String(unit.pageNumber).padStart(2, '0')} / 20
                    </span>
                    <span className={`px-2.5 py-1 rounded-xl text-xs font-bold ${meta.pill}`}>{meta.badge}</span>
                  </div>
                )}

                <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <h3 className="text-base sm:text-lg font-extrabold text-slate-900">{unit.title}</h3>
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2">{unit.summary}</p>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-slate-600">
                        共 {unit.words.length} 词 · 已熟 {mastered}
                        {tricky > 0 ? <span className="text-rose-500 ml-1.5">· 生词 {tricky}</span> : ''}
                      </span>
                      <span className="text-emerald-600">{pct}%</span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-500 rounded-full transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    <div className="pt-1 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenUnit(unit.id, 'wall');
                        }}
                        className="flex-1 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center justify-center gap-1"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>图文点读</span>
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenUnit(unit.id, 'flashcard');
                        }}
                        className="flex-1 h-10 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1"
                      >
                        <Star className="w-3.5 h-3.5" />
                        <span>闪卡认读</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
