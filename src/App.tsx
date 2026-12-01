import React, { useMemo, useState } from 'react';
import { AppTab, Layout } from './components/Layout';
import { AppProvider, useApp } from './store/AppContext';
import { HomeView } from './views/HomeView';
import { ListenPlayerView } from './views/ListenPlayerView';
import { ParentView } from './views/ParentView';
import { QuizView } from './views/QuizView';
import { UnitStudyView } from './views/UnitStudyView';
import { WordbookView } from './views/WordbookView';
import { WordItem } from './types/pack';

const AppShell: React.FC = () => {
  const { ready, pack } = useApp();
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [activeUnitId, setActiveUnitId] = useState<string>('p01');
  const [studyMode, setStudyMode] = useState<'wall' | 'flashcard'>('wall');

  const [listenPreset, setListenPreset] = useState<{
    unitIds?: string[];
    sourceMode?: 'sprint' | 'tricky' | 'core' | 'unit';
    title?: string;
  }>({});

  const [quizPreset, setQuizPreset] = useState<{
    words?: WordItem[];
    title?: string;
  }>({});

  const activeUnit = useMemo(
    () => pack.units.find((u) => u.id === activeUnitId) ?? pack.units[0],
    [pack.units, activeUnitId],
  );

  if (!ready) {
    return (
      <div className="min-h-screen bg-[#FFFDF7] flex items-center justify-center">
        <div className="text-center space-y-2">
          <div className="text-4xl">👑</div>
          <div className="text-sm font-bold text-slate-600">正在加载词王争霸赛词库...</div>
        </div>
      </div>
    );
  }

  const handleOpenUnit = (unitId: string, mode: 'wall' | 'flashcard' = 'wall') => {
    setActiveUnitId(unitId);
    setStudyMode(mode);
    setActiveTab('study');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartListenUnitIds = (unitIds: string[], title: string) => {
    setListenPreset({ unitIds, sourceMode: 'unit', title });
    setActiveTab('listen');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartQuizWords = (words: WordItem[], title: string) => {
    setQuizPreset({ words, title });
    setActiveTab('quiz');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartQuizUnitIds = (unitIds: string[], title: string) => {
    const words = pack.units.filter((u) => unitIds.includes(u.id)).flatMap((u) => u.words);
    handleStartQuizWords(words, title);
  };

  const handleTabChange = (tab: AppTab) => {
    if (tab === 'listen') {
      setListenPreset({});
    }
    if (tab === 'quiz') {
      setQuizPreset({});
    }
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <Layout activeTab={activeTab} onSelectTab={handleTabChange}>
      {activeTab === 'home' && (
        <HomeView
          onOpenUnit={handleOpenUnit}
          onStartListen={handleStartListenUnitIds}
          onStartQuiz={handleStartQuizUnitIds}
        />
      )}

      {activeTab === 'study' && (
        <UnitStudyView
          unit={activeUnit}
          initialMode={studyMode}
          onBack={() => setActiveTab('home')}
          onStartListen={handleStartListenUnitIds}
          onStartQuiz={handleStartQuizWords}
        />
      )}

      {activeTab === 'listen' && (
        <ListenPlayerView
          initialUnitIds={listenPreset.unitIds}
          initialSourceMode={listenPreset.sourceMode}
          initialTitle={listenPreset.title}
        />
      )}

      {activeTab === 'quiz' && (
        <QuizView presetWords={quizPreset.words} presetTitle={quizPreset.title} />
      )}

      {activeTab === 'wordbook' && (
        <WordbookView
          onStartListen={() => {
            setListenPreset({ sourceMode: 'tricky', title: '生词本磨耳朵' });
            setActiveTab('listen');
          }}
          onStartQuiz={handleStartQuizWords}
        />
      )}

      {activeTab === 'parent' && <ParentView />}
    </Layout>
  );
};

export function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}

export default App;
