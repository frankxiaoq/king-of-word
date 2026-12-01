import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getDefaultPack, getPackById } from '../data/packs/registry';
import {
  AppSettings,
  DEFAULT_SETTINGS,
  DailyLog,
  WordProgress,
  exportBackupJson,
  getTodayKey,
  importBackupJson,
  loadAllDailyLogs,
  loadAllProgress,
  loadSettings,
  resetAllProgress,
  saveDailyLog,
  saveSettings,
  saveWordProgress,
} from '../services/db';
import { Accent, LearningPack, MasteryStatus, WordItem } from '../types/pack';

interface AppContextValue {
  ready: boolean;
  pack: LearningPack;
  allWords: WordItem[];
  settings: AppSettings;
  progressMap: Record<string, WordProgress>;
  dailyLogs: Record<string, DailyLog>;
  todayLog: DailyLog;
  currentSprintDay: number;
  trickyWords: WordItem[];
  setAccent: (accent: Accent) => void;
  updateSettings: (patch: Partial<AppSettings>) => void;
  markWordStatus: (wordId: string, status: MasteryStatus, isQuizResult?: boolean) => void;
  recordQuizRound: (correctCount: number, totalCount: number) => void;
  addListenSeconds: (sec: number) => void;
  toggleSprintDayDone: (day: number) => void;
  exportBackup: () => Promise<string>;
  importBackup: (json: string) => Promise<void>;
  resetProgress: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

function emptyDailyLog(dateKey: string): DailyLog {
  return {
    dateKey,
    studiedWordIds: [],
    quizCount: 0,
    listenSeconds: 0,
    completedSprintDays: [],
    crownsEarned: 0,
  };
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [ready, setReady] = useState(false);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [progressMap, setProgressMap] = useState<Record<string, WordProgress>>({});
  const [dailyLogs, setDailyLogs] = useState<Record<string, DailyLog>>({});

  const hydrate = useCallback(async () => {
    const [loadedSettings, loadedProgress, loadedLogs] = await Promise.all([
      loadSettings(),
      loadAllProgress(),
      loadAllDailyLogs(),
    ]);
    setSettings(loadedSettings);
    setProgressMap(loadedProgress);
    setDailyLogs(loadedLogs);
    setReady(true);
  }, []);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  const pack = useMemo(
    () => getPackById(settings.activePackId || getDefaultPack().id),
    [settings.activePackId],
  );

  const allWords = useMemo(() => pack.units.flatMap((u) => u.words), [pack]);

  const todayKey = getTodayKey();
  const todayLog = useMemo(
    () => dailyLogs[todayKey] ?? emptyDailyLog(todayKey),
    [dailyLogs, todayKey],
  );

  const currentSprintDay = useMemo(() => {
    const start = new Date(`${settings.sprintStartDate}T00:00:00`);
    const now = new Date(`${todayKey}T00:00:00`);
    const diffDays = Math.floor((now.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    if (Number.isNaN(diffDays) || diffDays < 1) return 1;
    return Math.min(7, diffDays);
  }, [settings.sprintStartDate, todayKey]);

  const trickyWords = useMemo(
    () => allWords.filter((w) => progressMap[w.id]?.status === 'tricky'),
    [allWords, progressMap],
  );

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      void saveSettings(next);
      return next;
    });
  }, []);

  const setAccent = useCallback(
    (accent: Accent) => {
      updateSettings({ accent });
    },
    [updateSettings],
  );

  const markWordStatus = useCallback(
    (wordId: string, status: MasteryStatus, isQuizResult = false) => {
      const now = Date.now();
      setProgressMap((prev) => {
        const existing = prev[wordId] ?? {
          wordId,
          status: 'new',
          seenCount: 0,
          correctCount: 0,
          wrongCount: 0,
        };
        const isCorrect = status === 'mastered';
        const nextItem: WordProgress = {
          ...existing,
          status,
          seenCount: existing.seenCount + 1,
          correctCount: existing.correctCount + (isCorrect ? 1 : 0),
          wrongCount: existing.wrongCount + (status === 'tricky' ? 1 : 0),
          lastReviewedAt: now,
          nextReviewAt: status === 'mastered' ? now + 24 * 60 * 60 * 1000 : now + 2 * 60 * 60 * 1000,
        };
        void saveWordProgress(nextItem);
        return { ...prev, [wordId]: nextItem };
      });

      if (!isQuizResult || status === 'mastered' || status === 'tricky') {
        setDailyLogs((prev) => {
          const base = prev[todayKey] ?? emptyDailyLog(todayKey);
          const hasWord = base.studiedWordIds.includes(wordId);
          const nextStudied = hasWord ? base.studiedWordIds : [...base.studiedWordIds, wordId];
          const crownGain = !hasWord && nextStudied.length % 15 === 0 ? 1 : 0;
          const nextLog: DailyLog = {
            ...base,
            studiedWordIds: nextStudied,
            crownsEarned: base.crownsEarned + crownGain,
          };
          void saveDailyLog(nextLog);
          return { ...prev, [todayKey]: nextLog };
        });
      }
    },
    [todayKey],
  );

  const recordQuizRound = useCallback(
    (correctCount: number, totalCount: number) => {
      setDailyLogs((prev) => {
        const base = prev[todayKey] ?? emptyDailyLog(todayKey);
        const passBonus = totalCount > 0 && correctCount / totalCount >= 0.8 ? 1 : 0;
        const nextLog: DailyLog = {
          ...base,
          quizCount: base.quizCount + 1,
          crownsEarned: base.crownsEarned + passBonus,
        };
        void saveDailyLog(nextLog);
        return { ...prev, [todayKey]: nextLog };
      });
    },
    [todayKey],
  );

  const addListenSeconds = useCallback(
    (sec: number) => {
      if (sec <= 0) return;
      setDailyLogs((prev) => {
        const base = prev[todayKey] ?? emptyDailyLog(todayKey);
        const nextLog: DailyLog = {
          ...base,
          listenSeconds: base.listenSeconds + sec,
        };
        void saveDailyLog(nextLog);
        return { ...prev, [todayKey]: nextLog };
      });
    },
    [todayKey],
  );

  const toggleSprintDayDone = useCallback(
    (day: number) => {
      setDailyLogs((prev) => {
        const base = prev[todayKey] ?? emptyDailyLog(todayKey);
        const exists = base.completedSprintDays.includes(day);
        const nextDays = exists
          ? base.completedSprintDays.filter((d) => d !== day)
          : [...base.completedSprintDays, day];
        const nextLog: DailyLog = {
          ...base,
          completedSprintDays: nextDays,
          crownsEarned: base.crownsEarned + (exists ? 0 : 1),
        };
        void saveDailyLog(nextLog);
        return { ...prev, [todayKey]: nextLog };
      });
    },
    [todayKey],
  );

  const handleImportBackup = useCallback(
    async (json: string) => {
      await importBackupJson(json);
      await hydrate();
    },
    [hydrate],
  );

  const handleResetProgress = useCallback(async () => {
    await resetAllProgress();
    await hydrate();
  }, [hydrate]);

  const value: AppContextValue = {
    ready,
    pack,
    allWords,
    settings,
    progressMap,
    dailyLogs,
    todayLog,
    currentSprintDay,
    trickyWords,
    setAccent,
    updateSettings,
    markWordStatus,
    recordQuizRound,
    addListenSeconds,
    toggleSprintDayDone,
    exportBackup: exportBackupJson,
    importBackup: handleImportBackup,
    resetProgress: handleResetProgress,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
