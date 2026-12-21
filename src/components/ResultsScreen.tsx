import {
  BookOpen,
  CheckCircle2,
  Home,
  Lightbulb,
  RotateCcw,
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
                background: 'linear-gradient(90deg, #FBBF24, #F59E0B)',
                color: '#3B2314',
                marginBottom: 10,
              }}
            >
              <Trophy size={14} />
              <span>NEW PERSONAL BEST!</span>
            </div>
          )}

          <h1 style={{ fontSize: '2rem', color: 'var(--ink-900)' }}>Run Complete</h1>
          <p style={{ color: 'var(--ink-700)', fontWeight: 700, marginTop: 4 }}>
            {summary.category} • +{summary.xpEarned} XP
          </p>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(130px, 100%), 1fr))',
              gap: 10,
              marginTop: 18,
            }}
          >
            <div style={{ background: 'var(--sun-50)', border: '1.5px solid var(--sun-200)', borderRadius: 18, padding: 14 }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--sun-600)' }}>SCORE</div>
              <div className="font-display" style={{ fontSize: '1.55rem', fontWeight: 700 }}>
                {summary.score.toLocaleString()}
              </div>
            </div>

            <div style={{ background: 'var(--sun-50)', border: '1.5px solid var(--sun-200)', borderRadius: 18, padding: 14 }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--sun-600)' }}>DISTANCE</div>
              <div className="font-display" style={{ fontSize: '1.55rem', fontWeight: 700 }}>
                {summary.distance}m
              </div>
            </div>

            <div style={{ background: 'var(--sun-50)', border: '1.5px solid var(--sun-200)', borderRadius: 18, padding: 14 }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--sun-600)' }}>QUIZ ACCURACY</div>
              <div className="font-display" style={{ fontSize: '1.55rem', fontWeight: 700 }}>
                {summary.questionsAnswered > 0 ? `${accuracy}%` : '—'}
              </div>
            </div>

            <div style={{ background: 'var(--sun-50)', border: '1.5px solid var(--sun-200)', borderRadius: 18, padding: 14 }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--sun-600)' }}>BEST STREAK</div>
              <div className="font-display" style={{ fontSize: '1.55rem', fontWeight: 700 }}>
                {summary.bestStreak}x
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 12, marginTop: 22 }}>
            <button className="btn-primary" onClick={onPlayAgain}>
              <RotateCcw size={18} />
              <span>Play Again</span>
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

        {/* Answer & Rationale Review */}
        <section className="cute-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h2 style={{ fontSize: '1.22rem', color: 'var(--ink-900)' }}>Answer & Rationale Review</h2>
            <span className="pill-badge">
              {summary.questionsCorrect}/{summary.questionsAnswered} Correct
            </span>
          </div>

          {summary.answeredQuestions.length === 0 ? (
            <p style={{ color: 'var(--ink-500)', fontWeight: 700, textAlign: 'center', padding: '18px 0' }}>
              Run a little further to reach your first quiz gate.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {summary.answeredQuestions.map((rec, idx) => {
                const meta = CATEGORY_META[rec.question.category];
                return (
                  <div
                    key={`${rec.question.id}-${idx}`}
                    style={{
                      border: `2px solid ${rec.isCorrect ? '#A7F3D0' : '#FECACA'}`,
                      background: rec.isCorrect ? '#F0FDF9' : '#FEF2F2',
                      borderRadius: 18,
                      padding: 14,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 6 }}>
                      <span
                        className="pill-badge"
                        style={{ background: meta.bg, color: meta.color, fontSize: '0.75rem' }}
                      >
                        {rec.question.category}
                      </span>
                      {rec.isCorrect ? (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#059669', fontWeight: 800, fontSize: '0.82rem' }}>
                          <CheckCircle2 size={16} /> Correct
                        </span>
                      ) : (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#DC2626', fontWeight: 800, fontSize: '0.82rem' }}>
                          <XCircle size={16} /> Review
                        </span>
                      )}
                    </div>

                    <div style={{ fontWeight: 800, fontSize: '0.94rem', color: 'var(--ink-900)', marginBottom: 6 }}>
                      {rec.question.prompt}
                    </div>

                    <div style={{ fontSize: '0.84rem', fontWeight: 800, color: '#059669', marginBottom: 4 }}>
                      ✓ Answer: {rec.question.options[rec.question.correctLane]}
                    </div>

                    {!rec.isCorrect && (
                      <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#DC2626', marginBottom: 4 }}>
                        ✗ You chose: {rec.question.options[rec.chosenLane]}
                      </div>
                    )}

                    <p style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--ink-700)', lineHeight: 1.45 }}>
                      {rec.question.rationale}
                    </p>

                    {rec.question.mnemonic && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 6, fontSize: '0.8rem', fontWeight: 800, color: '#92400E' }}>
                        <Lightbulb size={14} />
                        <span>{rec.question.mnemonic}</span>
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
