import React from 'react';
import { BookOpen, Crown, GraduationCap, Headphones, Home, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { useApp } from '../store/AppContext';

export type AppTab = 'home' | 'study' | 'listen' | 'quiz' | 'wordbook' | 'parent';

interface LayoutProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({ activeTab, onSelectTab, children }) => {
  const { settings, setAccent, updateSettings, todayLog, trickyWords, dailyLogs } = useApp();

  const totalCrowns = Object.values(dailyLogs).reduce((acc, log) => acc + (log.crownsEarned || 0), 0);

  const navItems: Array<{ id: AppTab; label: string; icon: React.ReactNode; badge?: number }> = [
    { id: 'home', label: '7天冲刺', icon: <Home className="w-5 h-5" /> },
    { id: 'listen', label: '磨耳朵', icon: <Headphones className="w-5 h-5" /> },
    { id: 'quiz', label: '认读闯关', icon: <Sparkles className="w-5 h-5" /> },
    { id: 'wordbook', label: '生词本', icon: <BookOpen className="w-5 h-5" />, badge: trickyWords.length },
    { id: 'parent', label: '家长面板', icon: <GraduationCap className="w-5 h-5" /> },
  ];

  const isNavActive = (id: AppTab) => (activeTab === 'study' && id === 'home' ? true : activeTab === id);

  return (
    <div className="min-h-screen flex flex-col bg-[#FFFDF7] text-slate-800">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-30 pt-safe bg-[#FFFDF7]/90 backdrop-blur-md border-b border-amber-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <button
            onClick={() => onSelectTab('home')}
            className="flex items-center gap-2.5 text-left active:scale-95 transition-transform"
          >
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-white flex items-center justify-center shadow-sm">
              <Crown className="w-6 h-6" />
            </div>
            <div>
              <div className="font-extrabold text-base sm:text-lg leading-tight text-slate-900">
                King of Word
              </div>
              <div className="text-xs text-amber-700 font-medium leading-tight">
                四年级 · 词王争霸赛
              </div>
            </div>
          </button>

          {/* Desktop / iPad Landscape inline tabs */}
          <nav className="hidden md:flex items-center gap-1 bg-amber-50/80 p-1 rounded-2xl border border-amber-100">
            {navItems.map((item) => {
              const active = isNavActive(item.id);
              return (
                <button
                  key={item.id}
                  onClick={() => onSelectTab(item.id)}
                  className={`relative flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold transition-all ${
                    active
                      ? 'bg-white text-blue-600 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="ml-0.5 px-1.5 py-0.5 text-[11px] leading-none font-bold rounded-full bg-rose-500 text-white">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Quick Controls: Accent + Crown + SFX */}
          <div className="flex items-center gap-2">
            {/* US / UK Accent Switch */}
            <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200/80">
              <button
                onClick={() => setAccent('us')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  settings.accent === 'us'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                title="美式发音"
              >
                美 US
              </button>
              <button
                onClick={() => setAccent('uk')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  settings.accent === 'uk'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                title="英式发音"
              >
                英 UK
              </button>
            </div>

            <button
              onClick={() => updateSettings({ sfxEnabled: !settings.sfxEnabled })}
              className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-600 hover:text-blue-600 active:scale-95 transition"
              title={settings.sfxEnabled ? '关闭提示音效' : '开启提示音效'}
            >
              {settings.sfxEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>

            <div
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-100/80 border border-amber-200 text-amber-800 text-xs font-bold"
              title={`今日已学 ${todayLog.studiedWordIds.length} 词`}
            >
              <Crown className="w-4 h-4 text-amber-600" />
              <span>{totalCrowns}</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-5 pb-28 md:pb-10">
        {children}
      </main>

      {/* Mobile / iPad Portrait Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 pb-safe bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-lg">
        <div className="grid grid-cols-5 gap-1 px-2 pt-1.5">
          {navItems.map((item) => {
            const active = isNavActive(item.id);
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                className={`relative flex flex-col items-center justify-center py-2 rounded-xl text-xs font-semibold transition-colors ${
                  active ? 'text-blue-600 bg-blue-50/70' : 'text-slate-500'
                }`}
              >
                <div className="relative">
                  {item.icon}
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 px-1.5 py-0.5 text-[10px] leading-none font-bold rounded-full bg-rose-500 text-white">
                      {item.badge}
                    </span>
                  )}
                </div>
                <span className="mt-1">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
