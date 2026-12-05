import { useCallback, useEffect, useState } from 'react';
import { AdminScreen } from './components/AdminScreen';
import { CharacterSelectModal } from './components/CharacterSelectModal';
import { GameCanvas } from './components/GameCanvas';
import { GameHUD } from './components/GameHUD';
import { HomeMenu } from './components/HomeMenu';
import { LoginScreen } from './components/LoginScreen';
import { ResultsScreen } from './components/ResultsScreen';
import { SettingsScreen } from './components/SettingsScreen';
import { StudyDashboard } from './components/StudyDashboard';
import { WardRoundsScreen } from './components/WardRoundsScreen';
import { bgm } from './game/backgroundMusic';
import { gameEvents } from './game/eventBus';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import {
  ADMIN_EMAIL,
  getActiveEmail,
  loadMasteryMap,
  loadProfile,
  loadRunHistory,
  loadSettings,
  recordCompletedRun,
  recordWardSession,
  resetLocalProgress,
  saveSettings,
  signInWithEmailLocal,
  signOutLocal,
} from './lib/studyStore';
import type {
  AppScreen,
  DifficultyMode,
  GameHudState,
  GameSettings,
  NursingCategory,
  QuestionMasteryRecord,
  RunSummary,
  StudyProfile,
  WardSessionSummary,
} from './types/game';

const INITIAL_HUD: GameHudState = {
  score: 0,
  distance: 0,
  hearts: 3,
  maxHearts: 3,
  streak: 0,
  bestStreak: 0,
  hasShield: false,
  speedMultiplier: 1,
  activeQuiz: null,
  pendingReview: null,
  lastFeedback: null,
  isPaused: false,
};

export function App() {
  const [activeEmail, setActiveEmail] = useState<string | null>(() => getActiveEmail());
  const [screen, setScreen] = useState<AppScreen>('menu');
  const [profile, setProfile] = useState<StudyProfile>(() => loadProfile());
  const [runs, setRuns] = useState<RunSummary[]>(() => loadRunHistory());
  const [mastery, setMastery] = useState<Record<string, QuestionMasteryRecord>>(() => loadMasteryMap());
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());

  const reloadAccountData = useCallback(() => {
    const nextSettings = loadSettings();
    setProfile(loadProfile());
    setRuns(loadRunHistory());
    setMastery(loadMasteryMap());
    setSettings(nextSettings);
    bgm.setEnabled(nextSettings.musicEnabled);
    bgm.setVolume(nextSettings.musicVolume);
  }, []);

  // Sync Supabase Magic Link session automatically when Supabase is configured
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;

    supabase.auth.getUser().then(({ data }) => {
      const email = data.user?.email;
      if (email) {
        const signed = signInWithEmailLocal(email);
        setActiveEmail(signed);
        reloadAccountData();
      }
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      const email = session?.user?.email;
      if (email) {
        const signed = signInWithEmailLocal(email);
        setActiveEmail(signed);
        reloadAccountData();
      } else {
        signOutLocal();
        setActiveEmail(null);
      }
    });

    return () => {
      sub.subscription.unsubscribe();
    };
  }, [reloadAccountData]);

  const handleEmailAuthenticated = useCallback(
    (email: string) => {
      setActiveEmail(email);
      reloadAccountData();
      setScreen('menu');
    },
    [reloadAccountData]
  );

  const handleSignOut = useCallback(async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    signOutLocal();
    setActiveEmail(null);
    setScreen('menu');
  }, []);

  const [selectedCategory, setSelectedCategory] = useState<NursingCategory>('All Topics');
  const [showCharSelect, setShowCharSelect] = useState(false);
  const [runSeed, setRunSeed] = useState(1);
  const [hud, setHud] = useState<GameHudState>(INITIAL_HUD);
  const [lastRun, setLastRun] = useState<RunSummary | null>(null);

  useEffect(() => {
    const unsubHud = gameEvents.on('hud-update', (nextHud) => {
      setHud(nextHud);
    });

    const unsubEnd = gameEvents.on('run-ended', async (summary) => {
      setLastRun(summary);
      const updated = await recordCompletedRun(summary);
      setProfile(updated.profile);
      setRuns(updated.runs);
      setMastery(updated.mastery);
      setScreen('results');
    });

    return () => {
      unsubHud();
      unsubEnd();
    };
  }, []);

  // Unlock Web Audio BGM on the first user interaction
  useEffect(() => {
    bgm.setEnabled(settings.musicEnabled);
    bgm.setVolume(settings.musicVolume);

    const unlock = () => {
      bgm.unlockAndStart();
    };
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Switch BGM mood between Menu and Active Run
  useEffect(() => {
    bgm.setMode(screen === 'playing' ? 'run' : 'menu');
  }, [screen]);

  // Softly duck music volume when paused or reviewing a rationale
  useEffect(() => {
    bgm.setDucked(screen === 'playing' && (hud.isPaused || Boolean(hud.pendingReview)));
  }, [screen, hud.isPaused, hud.pendingReview]);

  const handleUpdateSettings = useCallback((next: GameSettings) => {
    setSettings(next);
    saveSettings(next);
    setProfile(loadProfile());
    bgm.setEnabled(next.musicEnabled);
    bgm.setVolume(next.musicVolume);
    gameEvents.emit('settings-updated', next);
  }, []);

  const handleSelectDifficulty = useCallback(
    (difficulty: DifficultyMode) => {
      handleUpdateSettings({ ...settings, difficulty });
    },
    [handleUpdateSettings, settings]
  );

  const startShift = useCallback((overrideCategory?: NursingCategory) => {
    if (overrideCategory) {
      setSelectedCategory(overrideCategory);
    }
    setHud(INITIAL_HUD);
    setRunSeed((n) => n + 1);
    setScreen('playing');
  }, []);

  const openWardRounds = useCallback((overrideCategory?: NursingCategory) => {
    if (overrideCategory) {
      setSelectedCategory(overrideCategory);
    }
    setScreen('ward-rounds');
  }, []);

  const handleWardSessionComplete = useCallback(async (summary: WardSessionSummary) => {
    const updated = await recordWardSession(summary);
    setProfile(updated.profile);
    setMastery(updated.mastery);
  }, []);

  const handleResetProgress = useCallback(async () => {
    await resetLocalProgress();
    setProfile(loadProfile());
    setRuns([]);
    setMastery({});
  }, []);

  if (!activeEmail) {
    return <LoginScreen onEmailAuthenticated={handleEmailAuthenticated} />;
  }

  const isAdmin = activeEmail === ADMIN_EMAIL;

  if (screen === 'admin' && isAdmin) {
    return <AdminScreen activeEmail={activeEmail} onBack={() => setScreen('menu')} />;
  }

  if (screen === 'playing') {
    return (
      <div className="game-stage-wrapper">
        <GameCanvas
          key={runSeed}
          config={{
            category: selectedCategory,
            difficulty: settings.difficulty,
            previousHighScore: profile.highScore,
            settings,
          }}
        />
        <GameHUD
          hud={hud}
          settings={settings}
          onToggleSound={() => handleUpdateSettings({ ...settings, soundEnabled: !settings.soundEnabled })}
          onToggleMusic={() => handleUpdateSettings({ ...settings, musicEnabled: !settings.musicEnabled })}
          onExitToMenu={() => setScreen('menu')}
        />
      </div>
    );
  }

  if (screen === 'results' && lastRun) {
    return (
      <ResultsScreen
        summary={lastRun}
        onPlayAgain={() => startShift()}
        onOpenDashboard={() => setScreen('dashboard')}
        onBackToMenu={() => setScreen('menu')}
      />
    );
  }

  if (screen === 'ward-rounds') {
    return (
      <WardRoundsScreen
        initialCategory={selectedCategory}
        mastery={mastery}
        settings={settings}
        onToggleAvatar={() =>
          handleUpdateSettings({
            ...settings,
            avatarId: settings.avatarId === 'skylie' ? 'aia' : 'skylie',
          })
        }
        onSessionComplete={handleWardSessionComplete}
        onOpenDashboard={() => setScreen('dashboard')}
        onBackToMenu={() => setScreen('menu')}
      />
    );
  }

  if (screen === 'dashboard') {
    return (
      <StudyDashboard
        profile={profile}
        runs={runs}
        mastery={mastery}
        onPracticeTopic={(cat) => startShift(cat)}
        onStudyTopic={(cat) => openWardRounds(cat)}
        onBack={() => setScreen('menu')}
      />
    );
  }

  if (screen === 'settings') {
    return (
      <SettingsScreen
        activeEmail={activeEmail}
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        onSignOut={handleSignOut}
        onResetProgress={handleResetProgress}
        onBack={() => setScreen('menu')}
      />
    );
  }

  return (
    <>
      <HomeMenu
        profile={profile}
        mastery={mastery}
        selectedCategory={selectedCategory}
        difficulty={settings.difficulty}
        onSelectCategory={setSelectedCategory}
        onSelectDifficulty={handleSelectDifficulty}
        isAdmin={isAdmin}
        onStartRun={() => setShowCharSelect(true)}
        onOpenWardRounds={() => openWardRounds()}
        onOpenDashboard={() => setScreen('dashboard')}
        onOpenSettings={() => setScreen('settings')}
        onOpenAdmin={() => setScreen('admin')}
      />
      {showCharSelect && (
        <CharacterSelectModal
          selectedAvatar={settings.avatarId}
          onSelectAvatar={(avatarId) => handleUpdateSettings({ ...settings, avatarId })}
          onConfirm={() => {
            setShowCharSelect(false);
            startShift();
          }}
          onClose={() => setShowCharSelect(false)}
        />
      )}
    </>
  );
}
export default App;
