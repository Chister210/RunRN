import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Flame,
  Home,
  Lightbulb,
  Play,
  RotateCcw,
  Timer,
  TimerOff,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { CATEGORY_META, STUDY_CATEGORIES, STUDY_QUESTIONS } from '../data/questions';
import { sfx } from '../game/soundEffects';
import type {
  AnsweredQuestionRecord,
  DrillDeckFilter,
  DrillRoundLength,
  DrillSessionSummary,
  GameSettings,
  QuestionMasteryRecord,
  StudyCategory,
  StudyQuestion,
} from '../types/game';
import { WavingMascot, type MascotMood } from './WavingMascot';

interface ReviewDrillScreenProps {
  initialCategory: StudyCategory;
  mastery: Record<string, QuestionMasteryRecord>;
  settings: GameSettings;
  onToggleAvatar: () => void;
  onSessionComplete: (summary: DrillSessionSummary) => Promise<void> | void;
  onOpenDashboard: () => void;
  onBackToMenu: () => void;
}

const LANE_LETTERS = ['A', 'B', 'C'] as const;
const QUESTION_TIMER_SECONDS = 25;

type DrillPhase = 'setup' | 'active' | 'summary';

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function buildDeck(
  category: StudyCategory,
  filter: DrillDeckFilter,
  mastery: Record<string, QuestionMasteryRecord>,
  length: DrillRoundLength
): StudyQuestion[] {
  const pool =
    category === 'All Topics'
      ? STUDY_QUESTIONS
      : STUDY_QUESTIONS.filter((q) => q.category === category);

  let ordered: StudyQuestion[];

  if (filter === 'weakest') {
    const weak = pool.filter((q) => {
      const m = mastery[q.id];
      return m && m.timesSeen > 0 && m.timesCorrect / m.timesSeen < 0.85;
    });
    const rest = pool.filter((q) => !weak.some((w) => w.id === q.id));
    ordered = [...shuffleArray(weak), ...shuffleArray(rest)];
  } else if (filter === 'unseen') {
    const unseen = pool.filter((q) => !mastery[q.id] || mastery[q.id].timesSeen === 0);
    const seen = pool.filter((q) => mastery[q.id] && mastery[q.id].timesSeen > 0);
    ordered = [...shuffleArray(unseen), ...shuffleArray(seen)];
  } else {
    ordered = shuffleArray(pool);
  }

  if (length === 'endless') {
    return ordered;
  }
  return ordered.slice(0, Math.min(length, ordered.length));
}

export function ReviewDrillScreen({
  initialCategory,
  mastery,
  settings,
  onToggleAvatar,
  onSessionComplete,
  onOpenDashboard,
  onBackToMenu,
}: ReviewDrillScreenProps) {
  const [phase, setPhase] = useState<DrillPhase>('setup');
  const [category, setCategory] = useState<StudyCategory>(initialCategory);
  const [deckFilter, setDeckFilter] = useState<DrillDeckFilter>('all');
  const [roundLength, setRoundLength] = useState<DrillRoundLength>(10);
  const [timedMode, setTimedMode] = useState(false);

  const [deck, setDeck] = useState<StudyQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedLane, setSelectedLane] = useState<0 | 1 | 2 | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [hintRevealed, setHintRevealed] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(QUESTION_TIMER_SECONDS);

  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [xpEarned, setXpEarned] = useState(0);
  const [answered, setAnswered] = useState<AnsweredQuestionRecord[]>([]);
  const [sessionSaved, setSessionSaved] = useState(false);

  const mascotName = settings.avatarId === 'mikmik' ? 'MikMik' : 'Choco';
  const currentQuestion = deck[currentIndex];
  const isAnswered = selectedLane !== null || timedOut;
  const isCorrect = selectedLane !== null && currentQuestion && selectedLane === currentQuestion.correctLane;

  const poolCount = useMemo(() => {
    const pool =
      category === 'All Topics'
        ? STUDY_QUESTIONS
        : STUDY_QUESTIONS.filter((q) => q.category === category);
    return pool.length;
  }, [category]);

  const finishSession = useCallback(
    async (records: AnsweredQuestionRecord[], finalBestStreak: number, finalXp: number) => {
      setPhase('summary');
      if (sessionSaved || records.length === 0) return;
      setSessionSaved(true);
      const questionsCorrect = records.filter((r) => r.isCorrect).length;
      await onSessionComplete({
        category,
        questionsAnswered: records.length,
        questionsCorrect,
        bestStreak: finalBestStreak,
        xpEarned: finalXp,
        answeredQuestions: records,
      });
    },
    [category, onSessionComplete, sessionSaved]
  );

  const startDrill = () => {
    sfx.enabled = settings.soundEnabled;
    sfx.volume = settings.musicVolume;
    const nextDeck = buildDeck(category, deckFilter, mastery, roundLength);
    setDeck(nextDeck);
    setCurrentIndex(0);
    setSelectedLane(null);
    setTimedOut(false);
    setHintRevealed(false);
    setSecondsLeft(QUESTION_TIMER_SECONDS);
    setStreak(0);
    setBestStreak(0);
    setXpEarned(0);
    setAnswered([]);
    setSessionSaved(false);
    setPhase('active');
  };

  const handleChoose = useCallback(
    (lane: 0 | 1 | 2) => {
      if (!currentQuestion || isAnswered) return;
      const correct = lane === currentQuestion.correctLane;
      setSelectedLane(lane);

      const nextStreak = correct ? streak + 1 : 0;
      const nextBest = Math.max(bestStreak, nextStreak);
      const gained = correct ? 35 + nextStreak * 10 : 10;

      setStreak(nextStreak);
      setBestStreak(nextBest);
      setXpEarned((prev) => prev + gained);

      if (correct) {
        sfx.quizCorrect();
      } else {
        sfx.quizWrong();
      }

      setAnswered((prev) => [
        ...prev,
        {
          question: currentQuestion,
          chosenLane: lane,
          isCorrect: correct,
          timestamp: Date.now(),
        },
      ]);
    },
    [bestStreak, currentQuestion, isAnswered, streak]
  );

  useEffect(() => {
    if (phase !== 'active' || !timedMode || isAnswered || !currentQuestion) return;
    if (secondsLeft <= 0) {
      setTimedOut(true);
      setStreak(0);
      sfx.quizWrong();
      const wrongLane = ((currentQuestion.correctLane + 1) % 3) as 0 | 1 | 2;
      setAnswered((prev) => [
        ...prev,
        {
          question: currentQuestion,
          chosenLane: wrongLane,
          isCorrect: false,
          timestamp: Date.now(),
        },
      ]);
      return;
    }
    const id = window.setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => window.clearTimeout(id);
  }, [currentQuestion, isAnswered, phase, secondsLeft, timedMode]);

  const handleNext = useCallback(() => {
    if (currentIndex + 1 >= deck.length) {
      void finishSession(answered, bestStreak, xpEarned);
      return;
    }
    setCurrentIndex((i) => i + 1);
    setSelectedLane(null);
    setTimedOut(false);
    setHintRevealed(false);
    setSecondsLeft(QUESTION_TIMER_SECONDS);
  }, [answered, bestStreak, currentIndex, deck.length, finishSession, xpEarned]);

  useEffect(() => {
    if (phase !== 'active') return;
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (!isAnswered) {
        if (k === 'a' || k === '1') handleChoose(0);
        else if (k === 'b' || k === '2') handleChoose(1);
        else if (k === 'c' || k === '3') handleChoose(2);
      } else if (k === 'enter' || k === ' ') {
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleChoose, handleNext, isAnswered, phase]);

  // ==================== SETUP PHASE ====================
  if (phase === 'setup') {
    return (
      <div className="page-shell">
        <div className="page-container" style={{ maxWidth: 740 }}>
          <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <button className="btn-white" onClick={onBackToMenu}>
              <ArrowLeft size={18} />
              <span>Back</span>
            </button>
            <div className="pill-badge" style={{ background: '#FFFFFF', border: '2px solid var(--sun-300)' }}>
              <ClipboardCheck size={15} />
              <span>Review Drill</span>
            </div>
          </header>

          <section className="cute-card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
              <button
                onClick={onToggleAvatar}
                title="Switch companion"
                style={{
                  background: 'var(--sun-50)',
                  border: '2px solid var(--sun-200)',
                  borderRadius: 20,
                  padding: '8px 12px',
                }}
              >
                <WavingMascot avatarId={settings.avatarId} width={72} />
              </button>
              <div style={{ flex: 1, minWidth: 220 }}>
                <h1 style={{ fontSize: '1.7rem', color: 'var(--ink-900)' }}>Review Drill</h1>
                <p style={{ color: 'var(--ink-700)', fontWeight: 700, fontSize: '0.9rem', marginTop: 4 }}>
                  Practice at your own pace with {mascotName}. Tap {mascotName} to switch characters.
                </p>
              </div>
            </div>

            <div>
              <div style={{ fontWeight: 800, fontSize: '0.88rem', marginBottom: 8 }}>
                Topic ({poolCount} questions)
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <button
                  className={`topic-chip ${category === 'All Topics' ? 'active' : ''}`}
                  onClick={() => setCategory('All Topics')}
                >
                  All Topics
                </button>
                {STUDY_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    className={`topic-chip ${category === cat ? 'active' : ''}`}
                    onClick={() => setCategory(cat)}
                  >
                    {CATEGORY_META[cat].shortName}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
              <div>
                <div style={{ fontWeight: 800, fontSize: '0.88rem', marginBottom: 8 }}>Deck Order</div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {(
                    [
                      { id: 'all', label: 'Shuffled' },
                      { id: 'weakest', label: 'Weakest First' },
                      { id: 'unseen', label: 'Unseen First' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      className={`topic-chip ${deckFilter === opt.id ? 'active' : ''}`}
                      style={{ fontSize: '0.82rem', padding: '7px 12px' }}
                      onClick={() => setDeckFilter(opt.id)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div style={{ fontWeight: 800, fontSize: '0.88rem', marginBottom: 8 }}>Questions</div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {([10, 20, 'endless'] as const).map((len) => (
                    <button
                      key={String(len)}
                      className={`topic-chip ${roundLength === len ? 'active' : ''}`}
                      style={{ fontSize: '0.82rem', padding: '7px 12px' }}
                      onClick={() => setRoundLength(len)}
                    >
                      {len === 'endless' ? 'All' : `${len}`}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                background: 'var(--sun-50)',
                border: '1.5px solid var(--sun-200)',
                borderRadius: 16,
                padding: '12px 14px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {timedMode ? <Timer size={18} color="#D97706" /> : <TimerOff size={18} color="#8C5E3C" />}
                <div>
                  <div style={{ fontWeight: 800, fontSize: '0.88rem' }}>25-Second Timer</div>
                  <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--ink-500)' }}>
                    Timed pace per question
                  </div>
                </div>
              </div>
              <button
                className={`toggle-pill ${timedMode ? 'on' : ''}`}
                onClick={() => setTimedMode((v) => !v)}
                aria-label="Toggle Timer"
              >
                <div className="toggle-knob" />
              </button>
            </div>

            <button className="btn-primary" onClick={startDrill} style={{ width: '100%', fontSize: '1.06rem' }}>
              <Play size={18} fill="currentColor" />
              <span>Start Drill</span>
            </button>
          </section>
        </div>
      </div>
    );
  }

  // ==================== SUMMARY PHASE ====================
  if (phase === 'summary') {
    const correctCount = answered.filter((a) => a.isCorrect).length;
    const acc = answered.length > 0 ? Math.round((correctCount / answered.length) * 100) : 0;

    return (
      <div className="page-shell">
        <div className="page-container" style={{ maxWidth: 700 }}>
          <section className="cute-card" style={{ textAlign: 'center' }}>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 8 }}>
              <WavingMascot
                avatarId={settings.avatarId}
                mood={acc >= 50 ? 'happy' : 'cry'}
                width={116}
              />
            </div>
            <h1 style={{ fontSize: '1.9rem', color: 'var(--ink-900)' }}>Drill Complete</h1>
            <p style={{ color: 'var(--ink-700)', fontWeight: 700, marginTop: 4 }}>
              {category} • +{xpEarned} XP
            </p>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                gap: 10,
                marginTop: 18,
              }}
            >
              <div style={{ background: 'var(--sun-50)', border: '1.5px solid var(--sun-200)', borderRadius: 16, padding: 12 }}>
                <div style={{ fontSize: '0.74rem', fontWeight: 800, color: 'var(--sun-600)' }}>SCORE</div>
                <div className="font-display" style={{ fontSize: '1.45rem', fontWeight: 700 }}>
                  {correctCount}/{answered.length}
                </div>
              </div>
              <div style={{ background: 'var(--sun-50)', border: '1.5px solid var(--sun-200)', borderRadius: 16, padding: 12 }}>
                <div style={{ fontSize: '0.74rem', fontWeight: 800, color: 'var(--sun-600)' }}>ACCURACY</div>
                <div className="font-display" style={{ fontSize: '1.45rem', fontWeight: 700 }}>{acc}%</div>
              </div>
              <div style={{ background: 'var(--sun-50)', border: '1.5px solid var(--sun-200)', borderRadius: 16, padding: 12 }}>
                <div style={{ fontSize: '0.74rem', fontWeight: 800, color: 'var(--sun-600)' }}>BEST STREAK</div>
                <div className="font-display" style={{ fontSize: '1.45rem', fontWeight: 700 }}>{bestStreak}x</div>
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 10, marginTop: 20 }}>
              <button className="btn-primary" onClick={startDrill}>
                <RotateCcw size={17} />
                <span>Drill Again</span>
              </button>
              <button className="btn-white" onClick={onOpenDashboard}>
                <BookOpen size={17} />
                <span>Study Hub</span>
              </button>
              <button className="btn-white" onClick={onBackToMenu}>
                <Home size={17} />
                <span>Main Menu</span>
              </button>
            </div>
          </section>
        </div>
      </div>
    );
  }

  // ==================== ACTIVE DRILL PHASE ====================
  if (!currentQuestion) return null;
  const drillMood: MascotMood = !isAnswered ? 'wave' : isCorrect ? 'happy' : 'cry';
  const statusText = !isAnswered
    ? 'Pick the right answer'
    : isCorrect
      ? 'Correct!'
      : timedOut
        ? "Time's up"
        : 'Not quite';

  return (
    <div className="page-shell">
      <div className="page-container" style={{ maxWidth: 720 }}>
        <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <button
            className="btn-white"
            onClick={() => void finishSession(answered, bestStreak, xpEarned)}
          >
            <ArrowLeft size={17} />
            <span>Finish</span>
          </button>

          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            {timedMode && (
              <span className="pill-badge" style={{ background: '#FFFFFF', border: '2px solid var(--sun-300)' }}>
                <Clock size={14} /> {secondsLeft}s
              </span>
            )}
            {streak > 0 && (
              <span className="pill-badge" style={{ background: '#FBBF24', color: '#3B2314' }}>
                <Flame size={14} /> {streak}x
              </span>
            )}
            <span className="pill-badge" style={{ background: '#FFFFFF', border: '2px solid var(--sun-300)' }}>
              {currentIndex + 1} / {deck.length}
            </span>
          </div>
        </header>

        {/* Main Question Card with Integrated Reacting Companion */}
        <section className="cute-card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Companion + Topic Header */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 14,
              paddingBottom: 14,
              borderBottom: '1.5px solid var(--sun-100)',
            }}
          >
            <button
              onClick={onToggleAvatar}
              title="Switch between Choco and MikMik"
              style={{ flexShrink: 0 }}
            >
              <WavingMascot avatarId={settings.avatarId} mood={drillMood} width={76} />
            </button>

            <div style={{ flex: 1 }}>
              <span className="pill-badge" style={{ fontSize: '0.74rem', padding: '3px 10px', marginBottom: 4 }}>
                {currentQuestion.category}
              </span>
              <div
                className="font-display"
                style={{
                  fontWeight: 700,
                  fontSize: '1.02rem',
                  color:
                    drillMood === 'happy'
                      ? '#059669'
                      : drillMood === 'cry'
                        ? '#DC2626'
                        : 'var(--ink-700)',
                }}
              >
                {statusText}
              </div>
              <div style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--ink-500)', marginTop: 2 }}>
                {mascotName} • tap to switch
              </div>
            </div>
          </div>

          {timedMode && (
            <div className="progress-track" style={{ height: 6, marginTop: -6 }}>
              <div
                className="progress-fill"
                style={{ width: `${Math.round((secondsLeft / QUESTION_TIMER_SECONDS) * 100)}%` }}
              />
            </div>
          )}

          <h2 style={{ fontSize: '1.16rem', color: 'var(--ink-900)', lineHeight: 1.42 }}>
            {currentQuestion.prompt}
          </h2>

          {!isAnswered && currentQuestion.mnemonic && (
            <div>
              {hintRevealed ? (
                <div className="drill-hint-box">
                  <Lightbulb size={16} />
                  <span>{currentQuestion.mnemonic}</span>
                </div>
              ) : (
                <button
                  className="btn-white"
                  style={{ fontSize: '0.82rem', padding: '6px 14px' }}
                  onClick={() => setHintRevealed(true)}
                >
                  <Lightbulb size={14} />
                  <span>Show Hint</span>
                </button>
              )}
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {currentQuestion.options.map((opt, idx) => {
              const lane = idx as 0 | 1 | 2;
              let stateClass = '';
              if (isAnswered) {
                if (lane === currentQuestion.correctLane) stateClass = 'is-correct';
                else if (lane === selectedLane) stateClass = 'is-wrong';
                else stateClass = 'is-dimmed';
              }
              return (
                <button
                  key={idx}
                  disabled={isAnswered}
                  className={`drill-option-btn ${stateClass}`}
                  onClick={() => handleChoose(lane)}
                >
                  <span className="drill-option-letter">{LANE_LETTERS[idx]}</span>
                  <span style={{ fontWeight: 800, fontSize: '0.96rem', textAlign: 'left', flex: 1 }}>{opt}</span>
                  {isAnswered && lane === currentQuestion.correctLane && <CheckCircle2 size={20} color="#10B981" />}
                  {isAnswered && lane === selectedLane && lane !== currentQuestion.correctLane && (
                    <XCircle size={20} color="#DC2626" />
                  )}
                </button>
              );
            })}
          </div>

          {isAnswered && (
            <div
              style={{
                background: isCorrect ? '#ECFDF5' : '#FEF2F2',
                border: `2px solid ${isCorrect ? '#A7F3D0' : '#FECACA'}`,
                borderRadius: 16,
                padding: 14,
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <p style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--ink-700)', lineHeight: 1.48 }}>
                {currentQuestion.rationale}
              </p>
              {currentQuestion.mnemonic && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.82rem', fontWeight: 800, color: '#92400E' }}>
                  <Lightbulb size={14} />
                  <span>{currentQuestion.mnemonic}</span>
                </div>
              )}

              <button className="btn-primary" style={{ marginTop: 8 }} onClick={handleNext}>
                <span>{currentIndex + 1 >= deck.length ? 'View Summary' : 'Next Question'}</span>
                <ArrowRight size={18} />
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
