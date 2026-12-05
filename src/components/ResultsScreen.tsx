import {
  BookOpen,
  CheckCircle2,
  Home,
  RotateCcw,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';
import { CATEGORY_META } from '../data/questions';
import type { RunSummary } from '../types/game';

interface ResultsScreenProps {
  summary: RunSummary;
  onPlayAgain: () => void;
  onOpenDashboard: () => void;
  onBackToMenu: () => void;
}

export function ResultsScreen({
  summary,
  onPlayAgain,
  onOpenDashboard,
  onBackToMenu,
}: ResultsScreenProps) {
  const accuracy =
    summary.questionsAnswered > 0
      ? Math.round((summary.questionsCorrect / summary.questionsAnswered) * 100)
      : 100;

  return (
    <div className="page-shell">
      <div className="page-container" style={{ maxWidth: 780 }}>
        {/* Summary Hero Card */}
        <section className="cute-card" style={{ textAlign: 'center' }}>
          {summary.isNewBest && (
            <div
              className="pill-badge"
              style={{
                background: 'linear-gradient(90deg, #FF6FA6, #FF478C)',
                color: '#FFFFFF',
                marginBottom: 10,
              }}
            >
              <Trophy size={14} />
              <span>NEW PERSONAL BEST!</span>
            </div>
          )}

          <h1 style={{ fontSize: '2.1rem', color: 'var(--pink-600)' }}>Shift Complete! 🩺</h1>
          <p style={{ color: 'var(--berry-700)', fontWeight: 700, marginTop: 4 }}>
            Topic: {summary.category} • +{summary.xpEarned} Study XP earned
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
              <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--pink-500)' }}>SCORE</div>
              <div className="font-display" style={{ fontSize: '1.55rem', fontWeight: 700 }}>
                {summary.score.toLocaleString()}
              </div>
            </div>

            <div style={{ background: 'var(--pink-50)', borderRadius: 18, padding: 14 }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--pink-500)' }}>DISTANCE</div>
              <div className="font-display" style={{ fontSize: '1.55rem', fontWeight: 700 }}>
                {summary.distance}m
              </div>
            </div>

            <div style={{ background: 'var(--pink-50)', borderRadius: 18, padding: 14 }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--pink-500)' }}>NCLEX ACCURACY</div>
              <div className="font-display" style={{ fontSize: '1.55rem', fontWeight: 700 }}>
                {summary.questionsAnswered > 0 ? `${accuracy}%` : '—'}
              </div>
            </div>

            <div style={{ background: 'var(--pink-50)', borderRadius: 18, padding: 14 }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--pink-500)' }}>BEST STREAK</div>
              <div className="font-display" style={{ fontSize: '1.55rem', fontWeight: 700 }}>
                {summary.bestStreak}x
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 12, marginTop: 22 }}>
            <button className="btn-pink" onClick={onPlayAgain}>
              <RotateCcw size={18} />
              <span>Run Again!</span>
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

        {/* Clinical Rationale Review */}
        <section className="cute-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h2 style={{ fontSize: '1.22rem', color: 'var(--berry-900)' }}>NCLEX Rationale Review</h2>
            <span className="pill-badge">
              {summary.questionsCorrect}/{summary.questionsAnswered} Correct
            </span>
          </div>

          {summary.answeredQuestions.length === 0 ? (
            <p style={{ color: 'var(--berry-500)', fontWeight: 700, textAlign: 'center', padding: '18px 0' }}>
              You finished before reaching a quiz gate! Run a little further to unlock NCLEX questions 💖
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {summary.answeredQuestions.map((rec, idx) => {
                const correctText = rec.question.options[rec.question.correctLane];
                const chosenText = rec.question.options[rec.chosenLane];
                return (
                  <div
                    key={`${rec.question.id}-${idx}`}
                    style={{
                      borderRadius: 18,
                      border: `2px solid ${rec.isCorrect ? '#A7F3D0' : '#FECDD3'}`,
                      background: rec.isCorrect ? '#F0FDF9' : '#FFF1F4',
                      padding: 15,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 6 }}>
                      <span className="pill-badge" style={{ fontSize: '0.75rem' }}>
                        {CATEGORY_META[rec.question.category]?.emoji ?? '🩺'} {rec.question.category}
                      </span>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          fontWeight: 800,
                          fontSize: '0.84rem',
                          color: rec.isCorrect ? '#059669' : '#E11D48',
                        }}
                      >
                        {rec.isCorrect ? <CheckCircle2 size={17} /> : <XCircle size={17} />}
                        {rec.isCorrect ? 'Correct!' : 'Review Me'}
                      </span>
                    </div>

                    <div className="font-display" style={{ fontWeight: 700, fontSize: '1.02rem', color: 'var(--berry-900)' }}>
                      {rec.question.prompt}
                    </div>

                    <div style={{ fontSize: '0.86rem', fontWeight: 800, marginTop: 6, color: '#059669' }}>
                      Correct Answer: {correctText}
                    </div>
                    {!rec.isCorrect && (
                      <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#E11D48', marginTop: 2 }}>
                        Your Lane: {chosenText}
                      </div>
                    )}

                    <p style={{ fontSize: '0.88rem', color: 'var(--berry-700)', fontWeight: 600, marginTop: 8, lineHeight: 1.45 }}>
                      {rec.question.rationale}
                    </p>

                    {rec.question.mnemonic && (
                      <div
                        style={{
                          marginTop: 8,
                          background: '#FFFFFF',
                          borderRadius: 12,
                          padding: '7px 11px',
                          fontSize: '0.82rem',
                          fontWeight: 800,
                          color: 'var(--pink-600)',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                        }}
                      >
                        <Sparkles size={14} />
                        <span>Tip: {rec.question.mnemonic}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
