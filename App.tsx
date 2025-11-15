import React, { useState, useCallback, useMemo } from 'react';
import type { Participant, AppView, Scores, Category, PerformanceLevel, Criterion, Judge } from './types';
import Navbar from './components/Navbar';
import ParticipantManager from './components/ParticipantManager';
import JudgeManager from './components/JudgeManager';
import Ranking from './components/Ranking';
import ScoreSheet from './components/ScoreSheet';
import ScoreManager from './components/ScoreManager';
import ScoringSetup from './components/ScoringSetup';
import Sidebar from './components/Sidebar';
import AnimatedHamburgerIcon from './components/icons/AnimatedHamburgerIcon';
import { INITIAL_CATEGORIES_BY_LEVEL, INITIAL_PERFORMANCE_LEVELS } from './data';

const initialJudgesData: Judge[] = [
    { id: 'juri-1', name: 'Juri 1' },
    { id: 'juri-2', name: 'Juri 2' },
    { id: 'juri-3', name: 'Juri 3' },
];

export const LEVELS = ['SD', 'SMP', 'SLTA'];

const App: React.FC = () => {
  const [activeView, setActiveView] = useState<AppView>('participants');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  
  const [categoriesByLevel, setCategoriesByLevel] = useState<{ [key: string]: Category[] }>(INITIAL_CATEGORIES_BY_LEVEL);
  const [performanceLevels, setPerformanceLevels] = useState<PerformanceLevel[]>(INITIAL_PERFORMANCE_LEVELS);
  const [judges, setJudges] = useState<Judge[]>(initialJudgesData);
  
  const allCriteria = useMemo(() => 
    Object.values(categoriesByLevel).flatMap(cats => cats.flatMap(c => c.criteria)), 
    [categoriesByLevel]
  );

  const [participants, setParticipants] = useState<Participant[]>(() => {
    const demoScores: Scores = {};
    const criteriaForDemo = INITIAL_CATEGORIES_BY_LEVEL['SMP'].flatMap(c => c.criteria).slice(0, 4);
    criteriaForDemo.forEach(c => {
        demoScores[c.id] = c.id === 1 ? 40 : 45;
    })
    return [
        { id: crypto.randomUUID(), name: 'Tim A', level: 'SMP', scores: { [initialJudgesData[0].id]: demoScores } },
        { id: crypto.randomUUID(), name: 'Tim B', level: 'SD', scores: {} },
    ];
  });

  const [scoringState, setScoringState] = useState<{ participant: Participant; judge: Judge } | null>(null);

  const handleAddParticipant = useCallback((name: string, level: string) => {
    const newParticipant: Participant = {
      id: crypto.randomUUID(),
      name,
      level,
      scores: {},
    };
    setParticipants(prev => [...prev, newParticipant]);
  }, []);

  const handleUpdateParticipant = useCallback((id: string, newName: string, newLevel: string) => {
    setParticipants(prev =>
      prev.map(p => (p.id === id ? { ...p, name: newName, level: newLevel } : p))
    );
  }, []);

  const handleDeleteParticipant = useCallback((id: string) => {
    setParticipants(prev => prev.filter(p => p.id !== id));
  }, []);
  
  const handleAddJudge = useCallback((name: string) => {
    const newJudge: Judge = { id: crypto.randomUUID(), name };
    setJudges(prev => [...prev, newJudge]);
  }, []);

  const handleUpdateJudge = useCallback((id: string, newName: string) => {
    setJudges(prev => prev.map(j => j.id === id ? { ...j, name: newName } : j));
  }, []);

  const handleDeleteJudge = useCallback((id: string) => {
    setJudges(prev => prev.filter(j => j.id !== id));
    // Remove scores associated with the deleted judge
    setParticipants(prev => prev.map(p => {
        const newScores = { ...p.scores };
        if (newScores[id]) {
            delete newScores[id];
        }
        return { ...p, scores: newScores };
    }));
  }, []);


  const handleScoreChange = useCallback((participantId: string, judgeId: string, criterionId: number, score: number) => {
      setParticipants(prev =>
        prev.map(p => {
          if (p.id === participantId) {
            const judgeScores = p.scores[judgeId] || {};
            const newJudgeScores = { ...judgeScores };
            
            if (newJudgeScores[criterionId] === score) {
              delete newJudgeScores[criterionId];
            } else {
              newJudgeScores[criterionId] = score;
            }
            const newScores = { ...p.scores, [judgeId]: newJudgeScores };
            return { ...p, scores: newScores };
          }
          return p;
        })
      );

      if (scoringState && scoringState.participant.id === participantId && scoringState.judge.id === judgeId) {
        setScoringState(prev => {
            if (!prev) return null;
            
            const judgeScores = prev.participant.scores[judgeId] || {};
            const newJudgeScores = { ...judgeScores };

            if (newJudgeScores[criterionId] === score) {
              delete newJudgeScores[criterionId];
            } else {
              newJudgeScores[criterionId] = score;
            }
            const newScores = { ...prev.participant.scores, [judgeId]: newJudgeScores };
            return {...prev, participant: {...prev.participant, scores: newScores}};
        });
      }
    },
    [scoringState]
  );
  
  const handleAddCriterion = useCallback((level: string, categoryId: number, newCriterion: Omit<Criterion, 'id'>) => {
    setCategoriesByLevel(prev => {
        const newLevelCategories = (prev[level] || []).map(cat => {
            if (cat.id === categoryId) {
                const newId = Math.max(0, ...allCriteria.map(c => c.id)) + 1;
                return { ...cat, criteria: [...cat.criteria, { ...newCriterion, id: newId }] };
            }
            return cat;
        });
        return { ...prev, [level]: newLevelCategories };
    });
  }, [allCriteria]);
  
  const handleUpdateCriterion = useCallback((level: string, categoryId: number, updatedCriterion: Criterion) => {
    setCategoriesByLevel(prev => {
        const newLevelCategories = (prev[level] || []).map(cat => {
            if (cat.id === categoryId) {
                const updatedCriteria = cat.criteria.map(crit => crit.id === updatedCriterion.id ? updatedCriterion : crit);
                return { ...cat, criteria: updatedCriteria };
            }
            return cat;
        });
        return { ...prev, [level]: newLevelCategories };
    });
  }, []);
  
  const handleDeleteCriterion = useCallback((level: string, categoryId: number, criterionId: number) => {
    setCategoriesByLevel(prev => {
        const newLevelCategories = (prev[level] || []).map(cat => {
            if (cat.id === categoryId) {
                return { ...cat, criteria: cat.criteria.filter(crit => crit.id !== criterionId) };
            }
            return cat;
        });
        return { ...prev, [level]: newLevelCategories };
    });
    setParticipants(prev => prev.map(p => {
        const newScores = { ...p.scores };
        Object.keys(newScores).forEach(judgeId => {
            if (newScores[judgeId]?.[criterionId]) {
                delete newScores[judgeId][criterionId];
            }
        });
        return { ...p, scores: newScores };
    }));
  }, []);

  // Handlers for ScoreManager (Performance Levels)
  const handleAddPerformanceLevel = useCallback((level: Omit<PerformanceLevel, 'id'>) => {
    const newLevel = { ...level, id: crypto.randomUUID() };
    setPerformanceLevels(prev => [...prev, newLevel]);
    // Add a corresponding empty score array to all existing criteria
    setCategoriesByLevel(prevByLevel => {
        const newByLevel = { ...prevByLevel };
        Object.keys(newByLevel).forEach(levelKey => {
            newByLevel[levelKey] = newByLevel[levelKey].map(cat => ({
                ...cat,
                criteria: cat.criteria.map(crit => ({
                    ...crit,
                    scores: { ...crit.scores, [newLevel.id]: [] }
                }))
            }));
        });
        return newByLevel;
    });
  }, []);

  const handleUpdatePerformanceLevel = useCallback((updatedLevel: PerformanceLevel) => {
    setPerformanceLevels(prev => prev.map(level => level.id === updatedLevel.id ? updatedLevel : level));
  }, []);

  const handleDeletePerformanceLevel = useCallback((levelId: string) => {
    setPerformanceLevels(prev => prev.filter(level => level.id !== levelId));
    // Remove the corresponding score entry from all existing criteria
    setCategoriesByLevel(prevByLevel => {
        const newByLevel = { ...prevByLevel };
        Object.keys(newByLevel).forEach(levelKey => {
            newByLevel[levelKey] = newByLevel[levelKey].map(cat => ({
                ...cat,
                criteria: cat.criteria.map(crit => {
                    const newScores = { ...crit.scores };
                    delete newScores[levelId];
                    return { ...crit, scores: newScores };
                })
            }));
        });
        return newByLevel;
    });
  }, []);


  const handleStartScoring = useCallback((participantId: string, judgeId: string) => {
      const participant = participants.find(p => p.id === participantId);
      const judge = judges.find(j => j.id === judgeId);
      if (participant && judge) {
          setScoringState({ participant, judge });
      }
  }, [participants, judges]);
  
  const handleEndScoring = () => {
      setScoringState(null);
  };

  const categoriesForSheet = useMemo(() => (
    scoringState ? categoriesByLevel[scoringState.participant.level] || [] : []
  ), [scoringState, categoriesByLevel]);


  const renderContent = () => {
    if (scoringState) {
      return (
        <ScoreSheet
          participant={scoringState.participant}
          judge={scoringState.judge}
          onScoreChange={handleScoreChange}
          onClose={handleEndScoring}
          categories={categoriesForSheet}
          performanceLevels={performanceLevels}
        />
      );
    }

    switch (activeView) {
      case 'participants':
        return (
          <ParticipantManager
            participants={participants}
            onAdd={handleAddParticipant}
            onUpdate={handleUpdateParticipant}
            onDelete={handleDeleteParticipant}
            levels={LEVELS}
          />
        );
      case 'judges':
        return (
          <JudgeManager
            judges={judges}
            onAdd={handleAddJudge}
            onUpdate={handleUpdateJudge}
            onDelete={handleDeleteJudge}
          />
        );
      case 'scoring':
        return (
          <ScoringSetup 
            participants={participants}
            judges={judges}
            onStartScoring={handleStartScoring}
            levels={LEVELS}
          />
        );
      case 'score-management':
        return (
          <ScoreManager 
            categoriesByLevel={categoriesByLevel}
            onAddCriterion={handleAddCriterion}
            onUpdateCriterion={handleUpdateCriterion}
            onDeleteCriterion={handleDeleteCriterion}
            performanceLevels={performanceLevels}
            onAddPerformanceLevel={handleAddPerformanceLevel}
            onUpdatePerformanceLevel={handleUpdatePerformanceLevel}
            onDeletePerformanceLevel={handleDeletePerformanceLevel}
            levels={LEVELS}
          />
        );
      case 'ranking':
        return <Ranking participants={participants} judges={judges} categoriesByLevel={categoriesByLevel} levels={LEVELS} />;
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen flex flex-col text-gray-800 dark:text-gray-200">
      <Sidebar 
        isOpen={isSidebarOpen} 
        onClose={() => setIsSidebarOpen(false)} 
        activeView={activeView}
        setActiveView={setActiveView}
      />
       {/* Mobile navigation button */}
      <div className="md:hidden">
        <button
          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
          className="fixed top-4 right-4 z-50 p-2 rounded-full bg-white/50 dark:bg-gray-800/50 backdrop-blur-sm text-gray-800 dark:text-gray-200 shadow-lg"
          aria-label="Toggle menu"
        >
          <AnimatedHamburgerIcon isOpen={isSidebarOpen} />
        </button>
      </div>

      <header className="bg-white dark:bg-gray-800 shadow-md sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-3xl font-bold">
            <span className="text-blue-600 dark:text-blue-400">PBB</span>
            <span className="bg-gradient-to-r from-yellow-400 to-orange-500 bg-clip-text text-transparent">25</span>
          </h1>
          <Navbar activeView={activeView} setActiveView={setActiveView} />
        </div>
      </header>
      <main className="flex-grow container mx-auto p-4 md:p-6 lg:p-8">
        {renderContent()}
      </main>
      <footer className="bg-white dark:bg-gray-800 shadow-inner">
        <div className="container mx-auto px-4 py-4 text-center text-sm text-gray-500 dark:text-gray-400">
          <p>&copy; {new Date().getFullYear()} PBB25 Scoring App. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
};

export default App;