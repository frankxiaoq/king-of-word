import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Download,
  HardDriveDownload,
  Package,
  Trash2,
  Upload,
} from 'lucide-react';
import { getAllPacks } from '../data/packs/registry';
import { cacheTierMedia, getMediaCacheCount } from '../services/offlineCache';
import { useApp } from '../store/AppContext';
import { PackTier } from '../types/pack';

export const ParentView: React.FC = () => {
  const {
    pack,
    allWords,
    progressMap,
    dailyLogs,
    trickyWords,
    settings,
    updateSettings,
    exportBackup,
    importBackup,
    resetProgress,
  } = useApp();

  const [cacheCount, setCacheCount] = useState<number>(0);
  const [caching, setCaching] = useState<boolean>(false);
  const [cacheProgress, setCacheProgress] = useState<{ done: number; total: number } | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cacheAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    void getMediaCacheCount().then(setCacheCount);
  }, []);

  const tierStats = useMemo(() => {
    const calc = (tier: PackTier) => {
      const words = pack.units.filter((u) => u.tier === tier).flatMap((u) => u.words);
      const mastered = words.filter((w) => progressMap[w.id]?.status === 'mastered').length;
      const tricky = words.filter((w) => progressMap[w.id]?.status === 'tricky').length;
      return { total: words.length, mastered, tricky };
    };
    return {
      core: calc('core'),
      appendix: calc('appendix'),
      extension: calc('extension'),
    };
  }, [pack.units, progressMap]);

  const totalListenMinutes = Math.round(
    Object.values(dailyLogs).reduce((acc, l) => acc + (l.listenSeconds || 0), 0) / 60,
  );
  const totalQuizzes = Object.values(dailyLogs).reduce((acc, l) => acc + (l.quizCount || 0), 0);

  const handleCacheOffline = async (scope: PackTier | 'all') => {
    cacheAbortRef.current?.abort();
    const ctrl = new AbortController();
    cacheAbortRef.current = ctrl;
    setCaching(true);
    setStatusMsg(null);
    try {
      const res = await cacheTierMedia(
        pack,
        settings.accent,
        scope,
        (done, total) => setCacheProgress({ done, total }),
        ctrl.signal,
      );
      const cnt = await getMediaCacheCount();
      setCacheCount(cnt);
      setStatusMsg(`离线资源缓存完成：已就绪 ${res.cached} / ${res.total} 个文件（当前口音：${settings.accent.toUpperCase()}）`);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : '缓存失败，请确认网络正常');
    } finally {
      setCaching(false);
    }
  };

  const handleExport = async () => {
    const json = await exportBackup();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `king-of-word-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('学习进度已导出为 JSON 备份文件。');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      await importBackup(text);
      setStatusMsg('进度备份已成功恢复！');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : '导入失败');
    } finally {
      e.target.value = '';
    }
  };

  const handleCopyTricky = async () => {
    if (trickyWords.length === 0) return;
    const text = trickyWords.map((w, i) => `${i + 1}. ${w.en} — ${w.zh}`).join('\n');
    await navigator.clipboard.writeText(text);
    setStatusMsg(`已复制 ${trickyWords.length} 个生词清单到剪贴板，可直接粘贴打印。`);
  };

  const handleReset = async () => {
    if (!window.confirm('确定要清空所有学习进度和生词本记录吗？此操作不可撤销。')) return;
    await resetProgress();
    setStatusMsg('所有学习记录已重置。');
  };

  const packs = getAllPacks();

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs space-y-4">
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">家长统计与离线设置面板</h1>

        {statusMsg && (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm font-bold text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{statusMsg}</span>
          </div>
        )}

        {/* Summary Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-2xl bg-blue-50 p-4 border border-blue-100">
            <div className="text-xs font-bold text-blue-700">参赛核心 P1-9</div>
            <div className="text-2xl font-extrabold text-slate-900 mt-1">
              {tierStats.core.mastered} <span className="text-sm font-bold text-slate-400">/ {tierStats.core.total}</span>
            </div>
            <div className="text-xs text-rose-600 mt-1">生词 {tierStats.core.tricky}</div>
          </div>

          <div className="rounded-2xl bg-amber-50 p-4 border border-amber-100">
            <div className="text-xs font-bold text-amber-800">专题附录 P10-14,19-20</div>
            <div className="text-2xl font-extrabold text-slate-900 mt-1">
              {tierStats.appendix.mastered}{' '}
              <span className="text-sm font-bold text-slate-400">/ {tierStats.appendix.total}</span>
            </div>
            <div className="text-xs text-rose-600 mt-1">生词 {tierStats.appendix.tricky}</div>
          </div>

          <div className="rounded-2xl bg-emerald-50 p-4 border border-emerald-100">
            <div className="text-xs font-bold text-emerald-800">拓展加餐 P15-18</div>
            <div className="text-2xl font-extrabold text-slate-900 mt-1">
              {tierStats.extension.mastered}{' '}
              <span className="text-sm font-bold text-slate-400">/ {tierStats.extension.total}</span>
            </div>
            <div className="text-xs text-rose-600 mt-1">生词 {tierStats.extension.tricky}</div>
          </div>

          <div className="rounded-2xl bg-slate-50 p-4 border border-slate-200">
            <div className="text-xs font-bold text-slate-600">累计听说练习</div>
            <div className="text-2xl font-extrabold text-slate-900 mt-1">{totalListenMinutes} 分钟</div>
            <div className="text-xs text-slate-500 mt-1">完成闯关 {totalQuizzes} 轮 · 总词数 {allWords.length}</div>
          </div>
        </div>
      </div>

      {/* Offline Audio Pre-fetcher for iPad */}
      <div className="bg-white rounded-3xl p-6 border border-blue-200 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <HardDriveDownload className="w-5 h-5 text-blue-600" />
              <span>iPad 离线音频与插图一键缓存</span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              把当前口音（{settings.accent === 'us' ? '美音 US' : '英音 UK'}）的 MP3 和插图预先下载到 iPad，断网也能秒发音！当前已缓存 {cacheCount} 个媒体文件。
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            disabled={caching}
            onClick={() => void handleCacheOffline('core')}
            className="h-11 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-bold active:scale-95"
          >
            缓存参赛核心（P1–9）
          </button>
          <button
            disabled={caching}
            onClick={() => void handleCacheOffline('all')}
            className="h-11 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-sm font-bold active:scale-95"
          >
            缓存全册 20 页全部音频与图片
          </button>
        </div>

        {cacheProgress && (
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-bold text-slate-600">
              <span>{caching ? '正在下载缓存中...' : '缓存就绪'}</span>
              <span>
                {cacheProgress.done} / {cacheProgress.total}
              </span>
            </div>
            <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-600 transition-all"
                style={{
                  width: `${cacheProgress.total > 0 ? Math.round((cacheProgress.done / cacheProgress.total) * 100) : 0}%`,
                }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Per-unit progress bars */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-extrabold text-slate-900">各单元掌握详情（P1–P20）</h2>
          {trickyWords.length > 0 && (
            <button
              onClick={() => void handleCopyTricky()}
              className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>复制生词清单 ({trickyWords.length})</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {pack.units.map((u) => {
            const m = u.words.filter((w) => progressMap[w.id]?.status === 'mastered').length;
            const t = u.words.filter((w) => progressMap[w.id]?.status === 'tricky').length;
            const pct = u.words.length > 0 ? Math.round((m / u.words.length) * 100) : 0;
            return (
              <div key={u.id} className="rounded-2xl bg-slate-50 p-3.5 border border-slate-100 space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-slate-800 truncate">
                    P{String(u.pageNumber).padStart(2, '0')} · {u.title}
                  </span>
                  <span className="text-slate-500 shrink-0 ml-2">
                    {m}/{u.words.length} {t > 0 ? `(生词 ${t})` : ''}
                  </span>
                </div>
                <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Sprint Start Date & Backup & Modular Packs */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs space-y-4">
          <h2 className="text-lg font-extrabold text-slate-900">冲刺计划设置与数据备份</h2>

          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="font-bold text-slate-700">7天冲刺起始日期</span>
            <input
              type="date"
              value={settings.sprintStartDate}
              onChange={(e) => e.target.value && updateSettings({ sprintStartDate: e.target.value })}
              className="px-3 py-1.5 rounded-xl border border-slate-300 text-sm font-semibold"
            />
          </div>

          <div className="flex flex-wrap gap-2.5 pt-2">
            <button
              onClick={() => void handleExport()}
              className="h-11 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Download className="w-4 h-4" />
              <span>导出进度备份 (JSON)</span>
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="h-11 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Upload className="w-4 h-4" />
              <span>导入恢复备份</span>
            </button>
            <input ref={fileInputRef} type="file" accept="application/json" onChange={handleImportFile} className="hidden" />
            <button
              onClick={() => void handleReset()}
              className="h-11 px-4 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Trash2 className="w-4 h-4" />
              <span>清空进度</span>
            </button>
          </div>
        </div>

        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs space-y-3">
          <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
            <Package className="w-5 h-5 text-amber-600" />
            <span>模块化词书包（后续扩展）</span>
          </h2>
          {packs.map((p) => (
            <div key={p.id} className="rounded-2xl bg-amber-50/60 border border-amber-200 p-3.5">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-slate-900 text-sm">{p.name}</span>
                <span className="px-2 py-0.5 rounded-lg bg-emerald-100 text-emerald-800 text-[11px] font-bold">
                  使用中 · v{p.version}
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-1">{p.subtitle}</p>
            </div>
          ))}
          <p className="text-xs text-slate-500">
            本应用采用 LearningPack 数据契约，未来可直接追加校内新学期课本、分级阅读绘本、拼写听写与句子跟读模块。
          </p>
        </div>
      </div>
    </div>
  );
};
