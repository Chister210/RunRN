import {
  Activity,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Flame,
  Home,
  Lightbulb,
  Play,
  RotateCcw,
  Sparkles,
  Stethoscope,
  Timer,
  TimerOff,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { CATEGORY_META, NURSING_CATEGORIES, NURSING_QUESTIONS } from '../data/questions';
import { sfx } from '../game/soundEffects';
import type {
  AnsweredQuestionRecord,
  GameSettings,
  NursingCategory,
  NursingQuestion,
  QuestionMasteryRecord,
  WardDeckFilter,
  WardRoundLength,
  WardSessionSummary,
} from '../types/game';
import { WavingSkylie } from './WavingSkylie';

interface WardRoundsScreenProps {
  initialCategory: NursingCategory;
  mastery: Record<string, QuestionMasteryRecord>;
  settings: GameSettings;
  onToggleAvatar: () => void;
  onSessionComplete: (summary: WardSessionSummary) => Promise<void> | void;
  onOpenDashboard: () => void;
  onBackToMenu: () => void;
}

const LANE_LETTERS = ['A', 'B', 'C'] as const;
const CASE_TIMER_SECONDS = 25;

type WardPhase = 'setup' | 'active' | 'summary';

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function buildDeck(
  category: NursingCategory,
  filter: WardDeckFilter,
  mastery: Record<string, QuestionMasteryRecord>,
  length: WardRoundLength
): NursingQuestion[] {
  const pool =
    category === 'All Topics'
      ? NURSING_QUESTIONS
      : NURSING_QUESTIONS.filter((q) => q.category === category);

  let ordered: NursingQuestion[];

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

export function WardRoundsScreen({
  initialCategory,
  mastery,
  settings,
  onToggleAvatar,
  onSessionComplete,
  onOpenDashboard,
  onBackToMenu,
}: WardRoundsScreenProps) {
  const [phase, setPhase] = useState<WardPhase>('setup');
  const [category, setCategory] = useState<NursingCategory>(initialCategory);
  const [deckFilter, setDeckFilter] = useState<WardDeckFilter>('all');
  const [roundLength, setRoundLength] = useState<WardRoundLength>(10);
  const [timedMode, setTimedMode] = useState(false);

  const [deck, setDeck] = useState<NursingQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedLane, setSelectedLane] = useState<0 | 1 | 2 | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [hintRevealed, setHintRevealed] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(CASE_TIMER_SECONDS);

  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [xpEarned, setXpEarned] = useState(0);
  const [answered, setAnswered] = useState<AnsweredQuestionRecord[]>([]);
  const [sessionSaved, setSessionSaved] = useState(false);

  const mascotName = settings.avatarId === 'aia' ? 'Aia' : 'Skylie';
  const currentQuestion = deck[currentIndex] ?? null;
  const isAnswered = selectedLane !== null || timedOut;
  const isCorrect = selectedLane !== null && currentQuestion !== null && selectedLane === currentQuestion.correctLane;

  const availablePool = useMemo(() => {
    return category === 'All Topics'
      ? NURSING_QUESTIONS
      : NURSING_QUESTIONS.filter((q) => q.category === category);
  }, [category]);

  const weakCount = useMemo(() => {
    return availablePool.filter((q) => {
      const m = mastery[q.id];
      return m && m.timesSeen > 0 && m.timesCorrect / m.timesSeen < 0.85;
    }).length;
  }, [availablePool, mastery]);

  const unseenCount = useMemo(() => {
    return availablePool.filter((q) => !mastery[q.id] || mastery[q.id].timesSeen === 0).length;
  }, [availablePool, mastery]);

  // Keep SFX enabled flag in sync with settings
  useEffect(() => {
    sfx.enabled = settings.soundEnabled;
  }, [settings.soundEnabled]);

  const finishRound = useCallback(
    async (records: AnsweredQuestionRecord[], finalBestStreak: number, finalXp: number) => {
      setPhase('summary');
      if (!sessionSaved && records.length > 0) {
        setSessionSaved(true);
        const correctCount = records.filter((r) => r.isCorrect).length;
        await onSessionComplete({
          category,
          questionsAnswered: records.length,
          questionsCorrect: correctCount,
          bestStreak: finalBestStreak,
          xpEarned: finalXp,
          answeredQuestions: records,
        });
      }
    },
    [category, onSessionComplete, sessionSaved]
  );

  const startRound = useCallback(
    (customDeck?: NursingQuestion[]) => {
      const nextDeck = customDeck ?? buildDeck(category, deckFilter, mastery, roundLength);
      if (nextDeck.length === 0) return;
      setDeck(nextDeck);
      setCurrentIndex(0);
      setSelectedLane(null);
      setTimedOut(false);
      setHintRevealed(false);
      setSecondsLeft(CASE_TIMER_SECONDS);
      setStreak(0);
      setBestStreak(0);
      setXpEarned(0);
      setAnswered([]);
      setSessionSaved(false);
      setPhase('active');
    },
    [category, deckFilter, mastery, roundLength]
  );

  const submitAnswer = useCallback(
    (lane: 0 | 1 | 2) => {
      if (!currentQuestion || isAnswered) return;
      const correct = lane === currentQuestion.correctLane;
      setSelectedLane(lane);

      const nextStreak = correct ? streak + 1 : 0;
      const nextBest = Math.max(bestStreak, nextStreak);
      const gain = correct ? 20 + Math.min(nextStreak, 5) * 5 : 5;
      const nextXp = xpEarned + gain;

      setStreak(nextStreak);
      setBestStreak(nextBest);
      setXpEarned(nextXp);

      const record: AnsweredQuestionRecord = {
        question: currentQuestion,
        chosenLane: lane,
        isCorrect: correct,
        timestamp: Date.now(),
      };
      setAnswered((prev) => [...prev, record]);

      if (correct) {
        sfx.quizCorrect();
      } else {
        sfx.quizWrong();
      }
    },
    [bestStreak, currentQuestion, isAnswered, streak, xpEarned]
  );

  const handleNextCase = useCallback(() => {
    if (!isAnswered) return;

    if (currentIndex + 1 < deck.length) {
      setCurrentIndex((i) => i + 1);
      setSelectedLane(null);
      setTimedOut(false);
      setHintRevealed(false);
      setSecondsLeft(CASE_TIMER_SECONDS);
      return;
    }

    if (roundLength === 'endless') {
      // Refill with a freshly shuffled pool for endless mode
      const refill = buildDeck(category, deckFilter, mastery, 'endless');
      setDeck((prev) => [...prev, ...refill]);
      setCurrentIndex((i) => i + 1);
      setSelectedLane(null);
      setTimedOut(false);
      setHintRevealed(false);
      setSecondsLeft(CASE_TIMER_SECONDS);
      return;
    }

    void finishRound(answered, bestStreak, xpEarned);
  }, [
    answered,
    bestStreak,
    category,
    currentIndex,
    deck.length,
    deckFilter,
    finishRound,
    isAnswered,
    mastery,
    roundLength,
    xpEarned,
  ]);

  // Optional 25s timer countdown
  useEffect(() => {
    if (phase !== 'active' || !timedMode || isAnswered || !currentQuestion) return;

    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          setTimedOut(true);
          setStreak(0);
          const fallbackWrongLane: 0 | 1 | 2 = currentQuestion.correctLane === 0 ? 1 : 0;
          setXpEarned((x) => x + 5);
          setAnswered((recs) => [
            ...recs,
            {
              question: currentQuestion,
              chosenLane: fallbackWrongLane,
              isCorrect: false,
              timestamp: Date.now(),
            },
          ]);
          sfx.quizWrong();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [phase, timedMode, isAnswered, currentQuestion]);

  // Keyboard shortcuts during active rounds
  useEffect(() => {
    if (phase !== 'active' || !currentQuestion) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (!isAnswered) {
        if (key === '1' || key === 'a') {
          e.preventDefault();
          submitAnswer(0);
        } else if (key === '2' || key === 'b') {
          e.preventDefault();
          submitAnswer(1);
        } else if (key === '3' || key === 'c') {
          e.preventDefault();
          submitAnswer(2);
        } else if (key === 'h' && currentQuestion.mnemonic && !hintRevealed) {
          e.preventDefault();
          setHintRevealed(true);
          sfx.collectPill();
        }
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleNextCase();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, currentQuestion, isAnswered, hintRevealed, submitAnswer, handleNextCase]);

  const missedQuestions = useMemo(
    () => answered.filter((r) => !r.isCorrect).map((r) => r.question),
    [answered]
  );

  const accuracyPct =
    answered.length > 0
      ? Math.round((answered.filter((r) => r.isCorrect).length / answered.length) * 100)
      : 100;

  const ecgStatus: 'calm' | 'happy' | 'alert' = !isAnswered
    ? timedMode && secondsLeft <= 6
      ? 'alert'
      : 'calm'
    : isCorrect
      ? 'happy'
      : 'alert';

  return (
    <div className="page-shell">
      <div className="bg-blobs">
        <div className="bg-blob" style={{ width: 260, height: 260, top: -60, right: -60 }} />
        <div className="bg-blob" style={{ width: 300, height: 300, bottom: -80, left: -70 }} />
      </div>

      <div className="page-container" style={{ maxWidth: 780 }}>
        {/* Top Navigation Bar */}
        <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <button
            className="btn-white"
            onClick={() => {
              if (phase === 'active' && answered.length > 0) {
                void finishRound(answered, bestStreak, xpEarned);
              } else {
                onBackToMenu();
              }
            }}
          >
            <ArrowLeft size={18} />
            <span>{phase === 'active' && answered.length > 0 ? 'Finish & Save' : 'Menu'}</span>
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              className="pill-badge"
              onClick={onToggleAvatar}
              title="Tap to switch study buddy"
              style={{
                background: '#FFFFFF',
                border: '2px solid var(--pink-200)',
                cursor: 'pointer',
              }}
            >
              <span>🐾 Buddy: {mascotName}</span>
            </button>
            <div className="pill-badge" style={{ background: '#FFFFFF', border: '2px solid var(--pink-200)' }}>
              <Stethoscope size={15} />
              <span>Ward Rounds</span>
            </div>
          </div>
        </header>

        {/* ==================== PHASE 1: SETUP ==================== */}
        {phase === 'setup' && (
          <section className="cute-card" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 16,
                background: 'var(--pink-50)',
                border: '2px solid var(--pink-100)',
                borderRadius: 22,
                padding: '14px 18px',
              }}
            >
              <div style={{ flexShrink: 0 }}>
                <WavingSkylie avatarId={settings.avatarId} width={76} />
              </div>
              <div>
                <h1 style={{ fontSize: 'clamp(1.45rem, 3.6vw, 1.9rem)', color: 'var(--pink-600)' }}>
                  Ward Rounds Study Mode 🩺
                </h1>
                <p style={{ color: 'var(--berry-700)', fontWeight: 700, fontSize: '0.92rem', marginTop: 3 }}>
                  Chill, interactive bedside cases with {mascotName}! No obstacles—just clinical reasoning, mnemonic hints, and instant rationales.
                </p>
              </div>
            </div>

            {/* Nursing Focus */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <h2 style={{ fontSize: '1.06rem', color: 'var(--berry-900)' }}>1. Choose Subject</h2>
                <span style={{ fontSize: '0.82rem', fontWeight: 800, color: 'var(--pink-500)' }}>
                  {availablePool.length} cases available
                </span>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <button
                  className={`topic-chip ${category === 'All Topics' ? 'active' : ''}`}
                  onClick={() => setCategory('All Topics')}
                >
                  <span>✨</span>
                  <span>All Topics</span>
                </button>
                {NURSING_CATEGORIES.map((cat) => {
                  const meta = CATEGORY_META[cat];
                  return (
                    <button
                      key={cat}
                      className={`topic-chip ${category === cat ? 'active' : ''}`}
                      onClick={() => setCategory(cat)}
                    >
                      <span>{meta.emoji}</span>
                      <span>{meta.shortName}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Smart Queue Filter */}
            <div style={{ borderTop: '2px dashed var(--pink-100)', paddingTop: 16 }}>
              <h2 style={{ fontSize: '1.06rem', color: 'var(--berry-900)', marginBottom: 10 }}>
                2. Question Priority
              </h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
                {(
                  [
                    { id: 'all', title: 'All Shuffled', sub: `${availablePool.length} total cases` },
                    {
                      id: 'weakest',
                      title: 'Missed & Weakest',
                      sub: weakCount > 0 ? `${weakCount} to reinforce` : 'None missed yet!',
                    },
                    {
                      id: 'unseen',
                      title: 'Unseen First',
                      sub: `${unseenCount} fresh cases`,
                    },
                  ] as const
                ).map((item) => {
                  const active = deckFilter === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => setDeckFilter(item.id)}
                      style={{
                        padding: '12px 10px',
                        borderRadius: 16,
                        border: `2px solid ${active ? 'var(--pink-500)' : 'var(--pink-200)'}`,
                        background: active ? 'var(--pink-100)' : '#FFFFFF',
                        textAlign: 'center',
                        transition: 'all 0.14s ease',
                      }}
                    >
                      <div
                        className="font-display"
                        style={{ fontWeight: 700, color: active ? 'var(--pink-700)' : 'var(--berry-900)' }}
                      >
                        {item.title}
                      </div>
                      <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--berry-500)', marginTop: 2 }}>
                        {item.sub}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Session Length & Optional Timer */}
            <div
              style={{
                borderTop: '2px dashed var(--pink-100)',
                paddingTop: 16,
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: 16,
              }}
            >
              <div>
                <h2 style={{ fontSize: '1.06rem', color: 'var(--berry-900)', marginBottom: 10 }}>3. Round Length</h2>
                <div style={{ display: 'flex', gap: 8 }}>
                  {([10, 20, 'endless'] as const).map((len) => {
                    const active = roundLength === len;
                    return (
                      <button
                        key={String(len)}
                        className={`topic-chip ${active ? 'active' : ''}`}
                        style={{ flex: 1, justifyContent: 'center' }}
                        onClick={() => setRoundLength(len)}
                      >
                        {len === 'endless' ? '∞ Endless' : `${len} Cases`}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <h2 style={{ fontSize: '1.06rem', color: 'var(--berry-900)', marginBottom: 10 }}>
                  4. Pacing (Optional Timer)
                </h2>
                <button
                  onClick={() => setTimedMode((v) => !v)}
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: 16,
                    border: `2px solid ${timedMode ? 'var(--pink-500)' : 'var(--pink-200)'}`,
                    background: timedMode ? 'var(--pink-100)' : '#FFFFFF',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 800, fontSize: '0.9rem' }}>
                    {timedMode ? <Timer size={18} color="#E63279" /> : <TimerOff size={18} color="#9F6784" />}
                    <span>{timedMode ? `Timed (${CASE_TIMER_SECONDS}s / case)` : 'Untimed (Relaxed Study)'}</span>
                  </span>
                  <span
                    className="pill-badge"
                    style={{
                      padding: '3px 10px',
                      fontSize: '0.75rem',
                      background: timedMode ? 'var(--pink-500)' : 'var(--pink-100)',
                      color: timedMode ? '#FFFFFF' : 'var(--pink-700)',
                    }}
                  >
                    {timedMode ? 'ON' : 'OFF'}
                  </span>
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', marginTop: 4 }}>
              <button
                className="btn-pink"
                style={{ fontSize: '1.14rem', padding: '15px 40px', minWidth: 240 }}
                onClick={() => startRound()}
              >
                <Play size={20} fill="#FFFFFF" />
                <span>Begin Ward Rounds</span>
              </button>
            </div>
          </section>
        )}

        {/* ==================== PHASE 2: ACTIVE BEDSIDE CASE ==================== */}
        {phase === 'active' && currentQuestion && (
          <>
            {/* Animated Bedside ECG / Vitals Monitor */}
            <section className={`ward-monitor status-${ecgStatus}`}>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Activity size={18} />
                  <span className="font-display" style={{ fontWeight: 700, fontSize: '1.02rem' }}>
                    Patient {currentIndex + 1}
                    {roundLength === 'endless' ? ' (Endless)' : ` of ${deck.length}`}
                  </span>
                </div>

                {/* Live Animated SVG ECG Wave */}
                <svg
                  className="ward-ecg-svg"
                  viewBox="0 0 220 34"
                  width="180"
                  height="28"
                  aria-hidden="true"
                >
                  <path
                    className="ward-ecg-trace"
                    d="M0 18 L34 18 L42 18 L48 6 L54 28 L60 12 L66 18 L112 18 L120 18 L126 4 L132 30 L138 11 L144 18 L220 18"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>

                <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontWeight: 800, fontSize: '0.86rem' }}>
                  {streak > 0 && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Flame size={15} fill="currentColor" /> {streak}x
                    </span>
                  )}
                  <span>+{xpEarned} XP</span>
                  {timedMode && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Clock size={15} /> {secondsLeft}s
                    </span>
                  )}
                </div>
              </div>

              {timedMode && (
                <div className="ward-timer-track">
                  <div
                    className="ward-timer-fill"
                    style={{
                      width: `${Math.max(0, (secondsLeft / CASE_TIMER_SECONDS) * 100)}%`,
                    }}
                  />
                </div>
              )}
            </section>

            {/* Main Bedside Case Card */}
            <section className="cute-card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* Category + Difficulty + Hint Button */}
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span className="pill-badge">
                    {CATEGORY_META[currentQuestion.category]?.emoji ?? '🩺'} {currentQuestion.category}
                  </span>
                  <span
                    className="pill-badge"
                    style={{
                      background: '#FFF5F9',
                      border: '1.5px solid var(--pink-200)',
                      textTransform: 'capitalize',
                      fontSize: '0.76rem',
                    }}
                  >
                    {currentQuestion.difficulty}
                  </span>
                </div>

                {!isAnswered && currentQuestion.mnemonic && (
                  <button
                    className="btn-white"
                    style={{ padding: '7px 14px', fontSize: '0.84rem' }}
                    disabled={hintRevealed}
                    onClick={() => {
                      setHintRevealed(true);
                      sfx.collectPill();
                    }}
                  >
                    <Lightbulb size={15} />
                    <span>{hintRevealed ? 'Hint Shown' : `Ask ${mascotName} for Hint (H)`}</span>
                  </button>
                )}
              </div>

              {/* Mascot Companion Strip */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 14,
                  background: !isAnswered
                    ? 'var(--pink-50)'
                    : isCorrect
                      ? '#F0FDF9'
                      : '#FFF1F4',
                  border: `2px solid ${
                    !isAnswered ? 'var(--pink-100)' : isCorrect ? '#A7F3D0' : '#FECDD3'
                  }`,
                  borderRadius: 20,
                  padding: '10px 14px',
                  transition: 'all 0.2s ease',
                }}
              >
                <div style={{ flexShrink: 0, position: 'relative' }}>
                  {!isAnswered ? (
                    <WavingSkylie avatarId={settings.avatarId} width={64} />
                  ) : isCorrect ? (
                    <div className="avatar-react-happy">
                      <WavingSkylie avatarId={settings.avatarId} width={68} />
                    </div>
                  ) : (
                    <div className="avatar-react-sad">
                      <img
                        src={settings.avatarId === 'aia' ? '/aia-wave.webp' : '/skylie-wave.webp'}
                        alt={`Sad ${mascotName}`}
                        style={{ width: 64, height: 'auto', display: 'block' }}
                      />
                      <span style={{ position: 'absolute', top: 8, right: -4, fontSize: '1.1rem' }}>💧</span>
                    </div>
                  )}
                </div>

                <div style={{ flex: 1 }}>
                  {!isAnswered ? (
                    <>
                      <div className="font-display" style={{ fontWeight: 700, fontSize: '0.98rem', color: 'var(--pink-600)' }}>
                        {mascotName} is checking the patient chart...
                      </div>
                      <div style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--berry-700)' }}>
                        Pick the best nursing action below (or press A / B / C).
                      </div>
                    </>
                  ) : isCorrect ? (
                    <>
                      <div className="font-display" style={{ fontWeight: 700, fontSize: '1.08rem', color: '#059669' }}>
                        Vitals Stabilized! Excellent Nursing Judgment! 💖
                      </div>
                      <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#047857' }}>
                        {mascotName} is cheering for you! {streak >= 2 ? `(${streak}x study streak ✨)` : ''}
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="font-display" style={{ fontWeight: 700, fontSize: '1.06rem', color: '#E11D48' }}>
                        {timedOut ? 'Time’s Up! Let’s review this case together.' : 'Not quite—let’s lock in the rationale! 🥺'}
                      </div>
                      <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#9F1239' }}>
                        {mascotName} says: “Every missed case now is a point saved on exam day!”
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Clinical Question Prompt */}
              <div
                className="font-display"
                style={{
                  fontSize: 'clamp(1.12rem, 2.6vw, 1.35rem)',
                  fontWeight: 700,
                  color: 'var(--berry-900)',
                  lineHeight: 1.38,
                }}
              >
                {currentQuestion.prompt}
              </div>

              {/* Optional Pre-Answer Mnemonic Hint */}
              {hintRevealed && !isAnswered && currentQuestion.mnemonic && (
                <div className="ward-hint-box">
                  <Sparkles size={17} style={{ flexShrink: 0 }} />
                  <span>
                    <strong>{mascotName}’s Memory Tip:</strong> {currentQuestion.mnemonic}
                  </span>
                </div>
              )}

              {/* 3 Interactive Choice Cards */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {currentQuestion.options.map((opt, idx) => {
                  const lane = idx as 0 | 1 | 2;
                  let stateClass = '';
                  if (isAnswered) {
                    if (lane === currentQuestion.correctLane) {
                      stateClass = 'is-correct';
                    } else if (lane === selectedLane) {
                      stateClass = 'is-wrong';
                    } else {
                      stateClass = 'is-dimmed';
                    }
                  }

                  return (
                    <button
                      key={idx}
                      className={`ward-option-btn ${stateClass}`}
                      disabled={isAnswered}
                      onClick={() => submitAnswer(lane)}
                    >
                      <span className="ward-option-letter">{LANE_LETTERS[idx]}</span>
                      <span style={{ flex: 1, textAlign: 'left', fontWeight: 800, fontSize: '0.98rem', lineHeight: 1.3 }}>
                        {opt}
                      </span>
                      {isAnswered && lane === currentQuestion.correctLane && (
                        <CheckCircle2 size={20} color="#059669" style={{ flexShrink: 0 }} />
                      )}
                      {isAnswered && lane === selectedLane && lane !== currentQuestion.correctLane && (
                        <XCircle size={20} color="#E11D48" style={{ flexShrink: 0 }} />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Instant Clinical Rationale Drawer */}
              {isAnswered && (
                <div
                  style={{
                    background: isCorrect ? '#F0FDF9' : '#FFF1F4',
                    border: `2px solid ${isCorrect ? '#A7F3D0' : '#FECDD3'}`,
                    borderRadius: 20,
                    padding: '15px 17px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                  }}
                >
                  <div>
                    <div
                      style={{
                        fontSize: '0.76rem',
                        fontWeight: 800,
                        color: 'var(--pink-600)',
                        textTransform: 'uppercase',
                        letterSpacing: '0.04em',
                      }}
                    >
                      Clinical Rationale
                    </div>
                    <p style={{ fontSize: '0.94rem', fontWeight: 600, color: 'var(--berry-900)', marginTop: 4, lineHeight: 1.5 }}>
                      {currentQuestion.rationale}
                    </p>
                  </div>

                  {currentQuestion.mnemonic && (
                    <div className="ward-hint-box" style={{ background: '#FFFFFF' }}>
                      <Sparkles size={16} style={{ flexShrink: 0 }} />
                      <span>
                        <strong>Study Tip:</strong> {currentQuestion.mnemonic}
                      </span>
                    </div>
                  )}

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 4 }}>
                    <button className="btn-pink" style={{ flex: 1, minWidth: 200 }} onClick={handleNextCase}>
                      <span>
                        {roundLength !== 'endless' && currentIndex + 1 >= deck.length
                          ? 'View Ward Summary'
                          : 'Next Patient'}
                      </span>
                      <ArrowRight size={18} />
                    </button>

                    {roundLength === 'endless' && (
                      <button
                        className="btn-white"
                        onClick={() => void finishRound(answered, bestStreak, xpEarned)}
                      >
                        <span>End & Save</span>
                      </button>
                    )}
                  </div>

                  <div style={{ textAlign: 'center', fontSize: '0.76rem', fontWeight: 700, color: 'var(--berry-500)' }}>
                    Tip: Press Space or Enter to continue
                  </div>
                </div>
              )}
            </section>
          </>
        )}

        {/* ==================== PHASE 3: WARD SUMMARY ==================== */}
        {phase === 'summary' && (
          <>
            <section className="cute-card" style={{ textAlign: 'center' }}>
              <div className="pill-badge" style={{ marginBottom: 10 }}>
                <Stethoscope size={15} />
                <span>Ward Rounds Complete!</span>
              </div>

              <h1 style={{ fontSize: '2rem', color: 'var(--pink-600)' }}>Great Study Session! 💖</h1>
              <p style={{ color: 'var(--berry-700)', fontWeight: 700, marginTop: 4 }}>
                Subject: {category} • +{xpEarned} Study XP synced to your Study Hub
              </p>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))',
                  gap: 10,
                  marginTop: 18,
                }}
              >
                <div style={{ background: 'var(--pink-50)', borderRadius: 18, padding: 14 }}>
                  <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--pink-500)' }}>CASES</div>
                  <div className="font-display" style={{ fontSize: '1.5rem', fontWeight: 700 }}>
                    {answered.length}
                  </div>
                </div>
                <div style={{ background: 'var(--pink-50)', borderRadius: 18, padding: 14 }}>
                  <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--pink-500)' }}>ACCURACY</div>
                  <div className="font-display" style={{ fontSize: '1.5rem', fontWeight: 700 }}>
                    {accuracyPct}%
                  </div>
                </div>
                <div style={{ background: 'var(--pink-50)', borderRadius: 18, padding: 14 }}>
                  <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--pink-500)' }}>BEST STREAK</div>
                  <div className="font-display" style={{ fontSize: '1.5rem', fontWeight: 700 }}>
                    {bestStreak}x
                  </div>
                </div>
                <div style={{ background: 'var(--pink-50)', borderRadius: 18, padding: 14 }}>
                  <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--pink-500)' }}>STUDY XP</div>
                  <div className="font-display" style={{ fontSize: '1.5rem', fontWeight: 700 }}>
                    +{xpEarned}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 10, marginTop: 22 }}>
                {missedQuestions.length > 0 && (
                  <button
                    className="btn-pink"
                    onClick={() => startRound(shuffleArray(missedQuestions))}
                  >
                    <RotateCcw size={18} />
                    <span>Retry Missed ({missedQuestions.length})</span>
                  </button>
                )}
                <button
                  className={missedQuestions.length > 0 ? 'btn-white' : 'btn-pink'}
                  onClick={() => setPhase('setup')}
                >
                  <Stethoscope size={18} />
                  <span>New Round</span>
                </button>
                <button className="btn-white" onClick={onOpenDashboard}>
                  <BookOpen size={18} />
                  <span>Study Hub</span>
                </button>
                <button className="btn-white" onClick={onBackToMenu}>
                  <Home size={18} />
                  <span>Main Menu</span>
                </button>
              </div>
            </section>

            {/* Full Rationale Review */}
            <section className="cute-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <h2 style={{ fontSize: '1.2rem', color: 'var(--berry-900)' }}>Bedside Chart Review</h2>
                <span className="pill-badge">
                  {answered.filter((r) => r.isCorrect).length}/{answered.length} Correct
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {answered.map((rec, idx) => (
                  <div
                    key={`${rec.question.id}-${idx}`}
                    style={{
                      borderRadius: 18,
                      border: `2px solid ${rec.isCorrect ? '#A7F3D0' : '#FECDD3'}`,
                      background: rec.isCorrect ? '#F0FDF9' : '#FFF1F4',
                      padding: 14,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                      <span className="pill-badge" style={{ fontSize: '0.74rem' }}>
                        {CATEGORY_META[rec.question.category]?.emoji ?? '🩺'} {rec.question.category}
                      </span>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          fontWeight: 800,
                          fontSize: '0.84rem',
                          color: rec.isCorrect ? '#059669' : '#E11D48',
                        }}
                      >
                        {rec.isCorrect ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
                        {rec.isCorrect ? 'Correct' : 'Review Me'}
                      </span>
                    </div>

                    <div className="font-display" style={{ fontWeight: 700, fontSize: '1.02rem' }}>
                      {rec.question.prompt}
                    </div>
                    <div style={{ fontSize: '0.86rem', fontWeight: 800, color: '#059669', marginTop: 6 }}>
                      ✓ {rec.question.options[rec.question.correctLane]}
                    </div>
                    {!rec.isCorrect && (
                      <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#E11D48', marginTop: 2 }}>
                        ✕ Your Choice: {rec.question.options[rec.chosenLane]}
                      </div>
                    )}
                    <p style={{ fontSize: '0.88rem', color: 'var(--berry-700)', fontWeight: 600, marginTop: 6, lineHeight: 1.45 }}>
                      {rec.question.rationale}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
