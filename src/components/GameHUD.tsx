import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  Flame,
  Heart,
  Home,
  Lightbulb,
  Music,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { CATEGORY_META } from '../data/questions';
import { gameEvents } from '../game/eventBus';
import type { GameHudState, GameSettings } from '../types/game';
import { WavingMascot } from './WavingMascot';

interface GameHUDProps {
  hud: GameHudState;
  settings: GameSettings;
  onToggleSound: () => void;
  onToggleMusic: () => void;
  onExitToMenu: () => void;
}

const LANE_LETTERS = ['A', 'B', 'C'] as const;

export function GameHUD({ hud, settings, onToggleSound, onToggleMusic, onExitToMenu }: GameHUDProps) {
  const [visibleToastId, setVisibleToastId] = useState<number | null>(null);

  useEffect(() => {
    if (!hud.lastFeedback) return;
    setVisibleToastId(hud.lastFeedback.id);
    const timer = window.setTimeout(() => {
      setVisibleToastId((curr) => (curr === hud.lastFeedback?.id ? null : curr));
    }, 2600);
    return () => window.clearTimeout(timer);
  }, [hud.lastFeedback]);

  useEffect(() => {
    if (!hud.pendingReview) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        gameEvents.emit('continue-from-review', undefined);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hud.pendingReview]);

  const showToast = hud.lastFeedback && visibleToastId === hud.lastFeedback.id && !hud.pendingReview;
  const mascotName = settings.avatarId === 'mikmik' ? 'MikMik' : 'Choco';

  return (
    <div className="game-hud-layer">
      {/* Top Bar + Active Quiz Gate Banner */}
      <div>
        <div className="hud-top-bar">
          {/* Hearts + Shield */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            <div className="hud-pill">
              {Array.from({ length: hud.maxHearts }).map((_, idx) => {
                const filled = idx < hud.hearts;
                return (
                  <Heart
                    key={idx}
                    size={20}
                    fill={filled ? '#EF4444' : '#FEF3C7'}
                    color={filled ? '#DC2626' : '#FCD34D'}
                  />
                );
              })}
              {hud.hasShield && (
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    marginLeft: 4,
                    color: '#B45309',
                    fontWeight: 800,
                    fontSize: '0.82rem',
                  }}
                >
                  <Shield size={16} fill="#FDE047" />
                  FOCUS
                </span>
              )}
            </div>

            {hud.streak > 0 && (
              <div
                className="hud-pill"
                style={{
                  background: 'linear-gradient(90deg, #FBBF24, #F59E0B)',
                  color: '#3B2314',
                  borderColor: '#D97706',
                }}
              >
                <Flame size={16} fill="#3B2314" />
                <span className="font-display" style={{ fontWeight: 700 }}>
                  {hud.streak}x STREAK
                </span>
              </div>
            )}
          </div>

          {/* Score + Audio + Pause */}
          <div className="hud-controls">
            <div className="hud-pill" style={{ flexDirection: 'column', alignItems: 'flex-end', gap: 0, padding: '5px 12px' }}>
              <span className="font-display" style={{ fontSize: 'clamp(1rem, 3.2vw, 1.22rem)', fontWeight: 700, color: 'var(--sun-600)', lineHeight: 1.1 }}>
                {hud.score.toLocaleString()}
              </span>
              <span style={{ fontSize: '0.68rem', fontWeight: 800, color: 'var(--ink-500)' }}>
                {hud.distance}m • {hud.speedMultiplier}x
              </span>
            </div>

            <button
              className="btn-icon hud-icon-btn"
              style={{ pointerEvents: 'auto', opacity: settings.musicEnabled ? 1 : 0.6 }}
              onClick={onToggleMusic}
              aria-label="Toggle Music"
            >
              <Music size={17} />
            </button>

            <button
              className="btn-icon hud-icon-btn"
              style={{ pointerEvents: 'auto' }}
              onClick={onToggleSound}
              aria-label="Toggle Sound"
            >
              {settings.soundEnabled ? <Volume2 size={17} /> : <VolumeX size={17} />}
            </button>

            <button
              className="btn-icon hud-icon-btn"
              style={{ pointerEvents: 'auto' }}
              onClick={() => gameEvents.emit('toggle-pause', undefined)}
              aria-label="Pause"
            >
              <Pause size={17} />
            </button>
          </div>
        </div>

        {/* Active Quiz Gate Banner */}
        {hud.activeQuiz && !hud.pendingReview && (
          <div className="quiz-hud-container">
            <div className="quiz-prompt-card">
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 5 }}>
                <span
                  className="pill-badge"
                  style={{
                    fontSize: '0.75rem',
                    padding: '3px 10px',
                    background: CATEGORY_META[hud.activeQuiz.question.category].bg,
                    color: CATEGORY_META[hud.activeQuiz.question.category].color,
                  }}
                >
                  {hud.activeQuiz.question.category}
                </span>
              </div>
              <div style={{ fontWeight: 800, fontSize: 'clamp(0.92rem, 2.2vw, 1.08rem)', color: 'var(--ink-900)', lineHeight: 1.35 }}>
                {hud.activeQuiz.question.prompt}
              </div>
              <div className="quiz-timer-track">
                <div
                  className="quiz-timer-fill"
                  style={{ width: `${Math.max(4, Math.round((1 - hud.activeQuiz.progress) * 100))}%` }}
                />
              </div>
            </div>

            <div className="quiz-lanes-grid">
              {hud.activeQuiz.question.options.map((option, idx) => {
                const selected = hud.activeQuiz?.playerLane === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    className={`quiz-lane-card ${selected ? 'selected' : ''}`}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      gameEvents.emit('select-lane', idx as 0 | 1 | 2);
                    }}
                  >
                    <span className="lane-letter">{LANE_LETTERS[idx]}</span>
                    <span style={{ fontSize: 'clamp(0.72rem, 2.2vw, 0.9rem)', fontWeight: 800, color: 'var(--ink-900)', lineHeight: 1.22 }}>
                      {option}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Area: Feedback Toast + Optional Touch Controls */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {showToast && hud.lastFeedback && (
          <div className="feedback-toast">
            <div
              className="font-display"
              style={{
                fontWeight: 700,
                fontSize: '0.98rem',
                color:
                  hud.lastFeedback.type === 'wrong'
                    ? '#DC2626'
                    : hud.lastFeedback.type === 'shield'
                      ? '#B45309'
                      : '#059669',
              }}
            >
              {hud.lastFeedback.title}
            </div>
            {hud.lastFeedback.detail && (
              <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--ink-700)', marginTop: 2 }}>
                {hud.lastFeedback.detail}
              </div>
            )}
          </div>
        )}

        {settings.showTouchControls && !hud.isPaused && !hud.pendingReview && (
          <div
            style={{
              pointerEvents: 'auto',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              maxWidth: 420,
              width: '100%',
              marginInline: 'auto',
              paddingBottom: 4,
            }}
          >
            <div style={{ display: 'flex', gap: 10 }}>
              <button
                className="btn-icon"
                style={{ width: 54, height: 54 }}
                onPointerDown={() => gameEvents.emit('mobile-action', 'left')}
                aria-label="Move Left"
              >
                <ArrowLeft size={24} />
              </button>
              <button
                className="btn-icon"
                style={{ width: 54, height: 54 }}
                onPointerDown={() => gameEvents.emit('mobile-action', 'right')}
                aria-label="Move Right"
              >
                <ArrowRight size={24} />
              </button>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button
                className="btn-icon"
                style={{ width: 54, height: 54 }}
                onPointerDown={() => gameEvents.emit('mobile-action', 'jump')}
                aria-label="Jump"
              >
                <ArrowUp size={24} />
              </button>
              <button
                className="btn-icon"
                style={{ width: 54, height: 54 }}
                onPointerDown={() => gameEvents.emit('mobile-action', 'slide')}
                aria-label="Slide"
              >
                <ArrowDown size={24} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Post-Quiz Rationale Review Modal */}
      {hud.pendingReview && (
        <div className="modal-backdrop">
          <div className="modal-card" style={{ maxWidth: 480, textAlign: 'left', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <WavingMascot
                avatarId={settings.avatarId}
                mood={hud.pendingReview.isCorrect ? 'happy' : 'cry'}
                width={84}
              />

              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  {hud.pendingReview.isCorrect ? (
                    <CheckCircle2 size={22} color="#10B981" />
                  ) : (
                    <XCircle size={22} color="#DC2626" />
                  )}
                  <h2
                    style={{
                      fontSize: '1.35rem',
                      color: hud.pendingReview.isCorrect ? '#059669' : '#DC2626',
                    }}
                  >
                    {hud.pendingReview.isCorrect
                      ? `Correct! +${hud.pendingReview.bonusPoints}`
                      : 'Not quite'}
                  </h2>
                </div>
                <p style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--ink-700)', marginTop: 2 }}>
                  {hud.pendingReview.isCorrect
                    ? `${mascotName} • ${hud.pendingReview.streakAfter}x streak`
                    : `${mascotName} • review the answer below`}
                </p>
              </div>
            </div>

            <div
              style={{
                background: 'var(--sun-50)',
                border: '1.5px solid var(--sun-200)',
                borderRadius: 16,
                padding: '12px 14px',
              }}
            >
              <div style={{ fontWeight: 800, fontSize: '0.92rem', color: 'var(--ink-900)', marginBottom: 6 }}>
                {hud.pendingReview.question.prompt}
              </div>

              <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#059669', marginBottom: 6 }}>
                ✓ Correct Answer ({LANE_LETTERS[hud.pendingReview.question.correctLane]}):{' '}
                {hud.pendingReview.question.options[hud.pendingReview.question.correctLane]}
              </div>

              <p style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--ink-700)', lineHeight: 1.45 }}>
                {hud.pendingReview.question.rationale}
              </p>

              {hud.pendingReview.question.mnemonic && (
                <div
                  style={{
                    marginTop: 8,
                    padding: '7px 10px',
                    borderRadius: 12,
                    background: '#FEF3C7',
                    color: '#92400E',
                    fontSize: '0.82rem',
                    fontWeight: 800,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <Lightbulb size={14} />
                  <span>{hud.pendingReview.question.mnemonic}</span>
                </div>
              )}
            </div>

            <button
              className="btn-primary"
              style={{ width: '100%' }}
              onClick={() => gameEvents.emit('continue-from-review', undefined)}
            >
              <Play size={18} fill="currentColor" />
              <span>{hud.pendingReview.willEndRun ? 'View Summary' : 'Continue'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Pause Modal */}
      {hud.isPaused && !hud.pendingReview && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <h2 style={{ fontSize: '1.55rem', color: 'var(--ink-900)' }}>Paused</h2>
            <p style={{ color: 'var(--ink-700)', fontWeight: 700, fontSize: '0.9rem' }}>
              Resume your run whenever you're ready.
            </p>
            <button
              className="btn-primary"
              onClick={() => gameEvents.emit('set-paused', false)}
            >
              <Play size={18} fill="currentColor" />
              <span>Resume</span>
            </button>
            <button
              className="btn-white"
              onClick={() => gameEvents.emit('restart-run', undefined)}
            >
              <RotateCcw size={17} />
              <span>Restart</span>
            </button>
            <button className="btn-white" onClick={onExitToMenu}>
              <Home size={17} />
              <span>Back to Menu</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
