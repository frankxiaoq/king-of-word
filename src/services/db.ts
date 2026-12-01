import { openDB, DBSchema, IDBPDatabase } from 'idb';
import { Accent, MasteryStatus } from '../types/pack';

export interface WordProgress {
  wordId: string;
  status: MasteryStatus;
  seenCount: number;
  correctCount: number;
  wrongCount: number;
  lastReviewedAt?: number;
  nextReviewAt?: number;
}

export interface DailyLog {
  dateKey: string; // YYYY-MM-DD
  studiedWordIds: string[];
  quizCount: number;
  listenSeconds: number;
  completedSprintDays: number[];
  crownsEarned: number;
}

export interface AppSettings {
  accent: Accent;
  showSyllables: boolean;
  showIpa: boolean;
  alwaysShowMeaning: boolean;
  sfxEnabled: boolean;
  playbackRate: number;
  activePackId: string;
  sprintStartDate: string;
  chunkSize: 10 | 15 | 0;
}

interface KowDB extends DBSchema {
  wordProgress: {
    key: string;
    value: WordProgress;
  };
  dailyLogs: {
    key: string;
    value: DailyLog;
  };
  settings: {
    key: string;
    value: AppSettings;
  };
}

const DB_NAME = 'king-of-word-db';
const DB_VERSION = 1;

export function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const DEFAULT_SETTINGS: AppSettings = {
  accent: 'us',
  showSyllables: true,
  showIpa: true,
  alwaysShowMeaning: false,
  sfxEnabled: true,
  playbackRate: 1.0,
  activePackId: 'king-of-word-4-6',
  sprintStartDate: getTodayKey(),
  chunkSize: 10,
};

let dbPromise: Promise<IDBPDatabase<KowDB>> | null = null;

function getDb(): Promise<IDBPDatabase<KowDB>> {
  if (!dbPromise) {
    dbPromise = openDB<KowDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('wordProgress')) {
          db.createObjectStore('wordProgress', { keyPath: 'wordId' });
        }
        if (!db.objectStoreNames.contains('dailyLogs')) {
          db.createObjectStore('dailyLogs', { keyPath: 'dateKey' });
        }
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings');
        }
      },
    });
  }
  return dbPromise;
}

export async function loadAllProgress(): Promise<Record<string, WordProgress>> {
  const db = await getDb();
  const rows = await db.getAll('wordProgress');
  const map: Record<string, WordProgress> = {};
  for (const row of rows) {
    map[row.wordId] = row;
  }
  return map;
}

export async function saveWordProgress(progress: WordProgress): Promise<void> {
  const db = await getDb();
  await db.put('wordProgress', progress);
}

export async function loadAllDailyLogs(): Promise<Record<string, DailyLog>> {
  const db = await getDb();
  const rows = await db.getAll('dailyLogs');
  const map: Record<string, DailyLog> = {};
  for (const row of rows) {
    map[row.dateKey] = row;
  }
  return map;
}

export async function saveDailyLog(log: DailyLog): Promise<void> {
  const db = await getDb();
  await db.put('dailyLogs', log);
}

export async function loadSettings(): Promise<AppSettings> {
  const db = await getDb();
  const stored = await db.get('settings', 'main');
  return { ...DEFAULT_SETTINGS, ...(stored ?? {}) };
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  const db = await getDb();
  await db.put('settings', settings, 'main');
}

export async function exportBackupJson(): Promise<string> {
  const [wordProgress, dailyLogs, settings] = await Promise.all([
    loadAllProgress(),
    loadAllDailyLogs(),
    loadSettings(),
  ]);
  return JSON.stringify(
    {
      schema: 'king-of-word-backup-v1',
      exportedAt: new Date().toISOString(),
      wordProgress: Object.values(wordProgress),
      dailyLogs: Object.values(dailyLogs),
      settings,
    },
    null,
    2,
  );
}

export async function importBackupJson(raw: string): Promise<void> {
  const parsed = JSON.parse(raw);
  if (!parsed || parsed.schema !== 'king-of-word-backup-v1') {
    throw new Error('备份文件格式不正确');
  }
  const db = await getDb();
  const tx = db.transaction(['wordProgress', 'dailyLogs', 'settings'], 'readwrite');
  await tx.objectStore('wordProgress').clear();
  await tx.objectStore('dailyLogs').clear();

  for (const item of parsed.wordProgress ?? []) {
    await tx.objectStore('wordProgress').put(item);
  }
  for (const log of parsed.dailyLogs ?? []) {
    await tx.objectStore('dailyLogs').put(log);
  }
  if (parsed.settings) {
    await tx.objectStore('settings').put({ ...DEFAULT_SETTINGS, ...parsed.settings }, 'main');
  }
  await tx.done;
}

export async function resetAllProgress(): Promise<void> {
  const db = await getDb();
  const tx = db.transaction(['wordProgress', 'dailyLogs'], 'readwrite');
  await tx.objectStore('wordProgress').clear();
  await tx.objectStore('dailyLogs').clear();
  await tx.done;
}
