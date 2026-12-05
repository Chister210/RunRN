import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  Flame,
  Heart,
  Home,
  Music,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { CATEGORY_META } from '../data/questions';
import { gameEvents } from '../game/eventBus';
import type { GameHudState, GameSettings } from '../types/game';
import { WavingSkylie } from './WavingSkylie';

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
                    fill={filled ? '#FF478C' : '#FFE0EC'}
                    color={filled ? '#E63279' : '#FFB8D2'}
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
                    color: '#D97706',
                    fontWeight: 800,
                    fontSize: '0.82rem',
                  }}
                >
                  <Shield size={16} fill="#FDE68A" />
                  PPE
                </span>
              )}
            </div>

            {hud.streak > 0 && (
              <div className="hud-pill" style={{ background: 'linear-gradient(90deg, #FF6FA6, #FF478C)', color: '#FFFFFF', borderColor: '#FF478C' }}>
                <Flame size={16} fill="#FFFFFF" />
                <span className="font-display" style={{ fontWeight: 700 }}>
                  {hud.streak}x NCLEX
                </span>
              </div>
            )}
          </div>

          {/* Score + Pause */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div className="hud-pill" style={{ flexDirection: 'column', alignItems: 'flex-end', gap: 0, padding: '6px 16px' }}>
              <span className="font-display" style={{ fontSize: '1.22rem', fontWeight: 700, color: 'var(--pink-600)', lineHeight: 1.1 }}>
                {hud.score.toLocaleString()}
              </span>
              <span style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--berry-500)' }}>
                {hud.distance}m • {hud.speedMultiplier}x
              </span>
            </div>

            <button
              className="btn-icon"
              style={{ pointerEvents: 'auto', opacity: settings.musicEnabled ? 1 : 0.55 }}
              onClick={onToggleMusic}
              aria-label="Toggle Background Music"
              title={settings.musicEnabled ? 'Mute Music' : 'Play Music'}
            >
              <Music size={18} />
            </button>

            <button
              className="btn-icon"
              style={{ pointerEvents: 'auto' }}
              onClick={() => gameEvents.emit('toggle-pause', undefined)}
              aria-label="Pause"
            >
              <Pause size={19} />
            </button>
          </div>
        </div>

        {/* Active Nursing Quiz Question Banner */}
        {hud.activeQuiz && (
          <div className="quiz-hud-container">
            <div className="quiz-prompt-card">
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                <span className="pill-badge" style={{ padding: '3px 10px', fontSize: '0.74rem' }}>
                  {CATEGORY_META[hud.activeQuiz.question.category]?.emoji ?? '🩺'} {hud.activeQuiz.question.category}
                </span>
                <span style={{ fontSize: '0.74rem', fontWeight: 800, color: 'var(--pink-500)' }}>
                  RUN INTO THE CORRECT LANE!
                </span>
              </div>

              <div className="font-display" style={{ fontSize: 'clamp(1rem, 2.4vw, 1.26rem)', fontWeight: 700, color: 'var(--berry-900)' }}>
                {hud.activeQuiz.question.prompt}
              </div>

              <div className="quiz-timer-track">
                <div
                  className="quiz-timer-fill"
                  style={{ width: `${Math.max(4, (1 - hud.activeQuiz.progress) * 100)}%` }}
                />
              </div>
            </div>

            <div className="quiz-lanes-grid">
              {hud.activeQuiz.question.options.map((opt, idx) => {
                const selected = hud.activeQuiz?.playerLane === idx;
                return (
                  <div key={idx} className={`quiz-lane-card ${selected ? 'selected' : ''}`}>
                    <span className="lane-letter">{LANE_LETTERS[idx]}</span>
                    <span style={{ fontWeight: 800, fontSize: 'clamp(0.76rem, 1.9vw, 0.92rem)', color: 'var(--berry-900)', lineHeight: 1.2 }}>
                      {opt}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Area: Feedback Toast + Optional Touch Controls */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center' }}>
        {showToast && hud.lastFeedback && (
          <div
            className="feedback-toast"
            style={{
              borderColor:
                hud.lastFeedback.type === 'wrong'
                  ? '#FB7185'
                  : hud.lastFeedback.type === 'shield'
                    ? '#FBBF24'
                    : '#FF6FA6',
            }}
          >
            <div
              className="font-display"
              style={{
                fontWeight: 700,
                fontSize: '0.98rem',
                color: hud.lastFeedback.type === 'wrong' ? '#E11D48' : 'var(--pink-600)',
              }}
            >
              {hud.lastFeedback.title}
            </div>
            {hud.lastFeedback.detail && (
              <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--berry-700)', marginTop: 2 }}>
                {hud.lastFeedback.detail}
              </div>
            )}
          </div>
        )}

        {settings.showTouchControls && (
          <div
            style={{
              pointerEvents: 'auto',
              display: 'flex',
              justifyContent: 'space-between',
              width: '100%',
              maxWidth: 420,
              gap: 12,
            }}
          >
            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn-icon" style={{ width: 54, height: 54 }} onClick={() => gameEvents.emit('mobile-action', 'left')}>
                <ArrowLeft size={24} />
              </button>
              <button className="btn-icon" style={{ width: 54, height: 54 }} onClick={() => gameEvents.emit('mobile-action', 'right')}>
                <ArrowRight size={24} />
              </button>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn-icon" style={{ width: 54, height: 54 }} onClick={() => gameEvents.emit('mobile-action', 'slide')}>
                <ArrowDown size={24} />
              </button>
              <button className="btn-icon" style={{ width: 54, height: 54 }} onClick={() => gameEvents.emit('mobile-action', 'jump')}>
                <ArrowUp size={24} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* NCLEX Answer Review Modal (pauses game on both correct and wrong answers) */}
      {hud.pendingReview && (
        <div className="modal-backdrop">
          <div
            className="modal-card"
            style={{
              maxWidth: 480,
              textAlign: 'left',
              borderColor: hud.pendingReview.isCorrect ? '#6EE7B7' : '#FDA4AF',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <span
                className="pill-badge"
                style={{
                  background: hud.pendingReview.isCorrect ? '#D1FAE5' : '#FFE4E6',
                  color: hud.pendingReview.isCorrect ? '#047857' : '#BE123C',
                }}
              >
                {hud.pendingReview.isCorrect ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
                <span>{hud.pendingReview.isCorrect ? 'Correct Answer!' : 'Let’s Review This!'}</span>
              </span>

              <span className="pill-badge" style={{ fontSize: '0.78rem' }}>
                {CATEGORY_META[hud.pendingReview.question.category]?.emoji ?? '🩺'}{' '}
                {hud.pendingReview.question.category}
              </span>
            </div>

            {/* Avatar turns around to face the player: happy if correct, sad if wrong! */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 14,
                background: hud.pendingReview.isCorrect ? '#F0FDF9' : '#FFF1F4',
                borderRadius: 20,
                padding: '10px 14px',
                border: `2px solid ${hud.pendingReview.isCorrect ? '#A7F3D0' : '#FECDD3'}`,
              }}
            >
              <div style={{ flexShrink: 0, position: 'relative' }}>
                {hud.pendingReview.isCorrect ? (
                  <div className="avatar-react-happy">
                    <WavingSkylie avatarId={settings.avatarId} width={72} />
                  </div>
                ) : (
                  <div className="avatar-react-sad">
                    <img
                      src={settings.avatarId === 'aia' ? '/aia-wave.webp' : '/skylie-wave.webp'}
                      alt={settings.avatarId === 'aia' ? 'Sad Aia' : 'Sad Skylie'}
                      style={{ width: 68, height: 'auto', display: 'block' }}
                    />
                    <span
                      style={{
                        position: 'absolute',
                        top: 10,
                        right: -4,
                        fontSize: '1.15rem',
                      }}
                    >
                      💧
                    </span>
                  </div>
                )}
              </div>

              <div>
                {hud.pendingReview.isCorrect ? (
                  <>
                    <div className="font-display" style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--pink-600)' }}>
                      +{hud.pendingReview.bonusPoints} pts
                      {hud.pendingReview.streakAfter >= 2 ? ` • ${hud.pendingReview.streakAfter}x Streak! 💖` : ' 💖'}
                    </div>
                    <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#047857', marginTop: 2 }}>
                      {settings.avatarId === 'aia' ? 'Aia' : 'Skylie'} is so proud of you! ✨
                    </div>
                  </>
                ) : (
                  <>
                    <div className="font-display" style={{ fontSize: '1.08rem', fontWeight: 700, color: '#E11D48' }}>
                      -1 Heart ❤️ {hud.pendingReview.willEndRun ? '• Shift Ended' : ''}
                    </div>
                    <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#9F1239', marginTop: 2 }}>
                      {settings.avatarId === 'aia' ? 'Aia' : 'Skylie'} says: “Aww, let’s review this one!” 🥺
                    </div>
                  </>
                )}
              </div>
            </div>

            <div
              style={{
                background: 'var(--pink-50)',
                borderRadius: 18,
                padding: '13px 15px',
                border: '2px solid var(--pink-100)',
              }}
            >
              <div className="font-display" style={{ fontWeight: 700, fontSize: '1.06rem', color: 'var(--berry-900)' }}>
                {hud.pendingReview.question.prompt}
              </div>

              <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ fontSize: '0.88rem', fontWeight: 800, color: '#059669' }}>
                  ✓ Correct Answer ({LANE_LETTERS[hud.pendingReview.question.correctLane]}):{' '}
                  {hud.pendingReview.question.options[hud.pendingReview.question.correctLane]}
                </div>
                {!hud.pendingReview.isCorrect && (
                  <div style={{ fontSize: '0.86rem', fontWeight: 700, color: '#E11D48' }}>
                    ✕ Your Lane ({LANE_LETTERS[hud.pendingReview.chosenLane]}):{' '}
                    {hud.pendingReview.question.options[hud.pendingReview.chosenLane]}
                  </div>
                )}
              </div>
            </div>

            <div>
              <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--pink-500)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Clinical Rationale
              </div>
              <p style={{ fontSize: '0.92rem', fontWeight: 600, color: 'var(--berry-700)', marginTop: 4, lineHeight: 1.5 }}>
                {hud.pendingReview.question.rationale}
              </p>
            </div>

            {hud.pendingReview.question.mnemonic && (
              <div
                style={{
                  background: '#FFF0F6',
                  border: '2px dashed var(--pink-300)',
                  borderRadius: 16,
                  padding: '10px 13px',
                  fontSize: '0.85rem',
                  fontWeight: 800,
                  color: 'var(--pink-700)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 7,
                }}
              >
                <Sparkles size={16} style={{ flexShrink: 0 }} />
                <span>{hud.pendingReview.question.mnemonic}</span>
              </div>
            )}

            <button
              className="btn-pink"
              style={{ width: '100%', marginTop: 4 }}
              onClick={() => gameEvents.emit('continue-from-review', undefined)}
            >
              <Play size={19} fill="#FFFFFF" />
              <span>{hud.pendingReview.willEndRun ? 'See Shift Results' : 'Back to Shift!'}</span>
            </button>

            <div style={{ textAlign: 'center', fontSize: '0.76rem', fontWeight: 700, color: 'var(--berry-500)' }}>
              Tip: Press Space or Enter to continue
            </div>
          </div>
        </div>
      )}

      {/* Pause Modal */}
      {hud.isPaused && !hud.pendingReview && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <h2 style={{ fontSize: '1.7rem', color: 'var(--pink-600)' }}>Shift Paused 💖</h2>
            <p style={{ color: 'var(--berry-700)', fontWeight: 700, fontSize: '0.94rem' }}>
              Take a quick breather, hydrate, and jump right back in!
            </p>

            <button className="btn-pink" onClick={() => gameEvents.emit('set-paused', false)}>
              <Play size={19} fill="#FFFFFF" />
              <span>Resume Run</span>
            </button>

            <button className="btn-white" onClick={() => gameEvents.emit('restart-run', undefined)}>
              <RotateCcw size={18} />
              <span>Restart Shift</span>
            </button>

            <button className="btn-white" onClick={onToggleMusic}>
              <Music size={18} />
              <span>Music: {settings.musicEnabled ? 'On' : 'Off'}</span>
            </button>

            <button className="btn-white" onClick={onToggleSound}>
              {settings.soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
              <span>SFX: {settings.soundEnabled ? 'On' : 'Muted'}</span>
            </button>

            <button className="btn-white" onClick={onExitToMenu} style={{ color: 'var(--berry-700)' }}>
              <Home size={18} />
              <span>Back to Menu</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
