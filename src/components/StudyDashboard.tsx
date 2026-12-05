import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Flame,
  Play,
  Sparkles,
  Stethoscope,
  Target,
  Trophy,
} from 'lucide-react';
import { useState } from 'react';
import { CATEGORY_META, NURSING_CATEGORIES, NURSING_QUESTIONS } from '../data/questions';
import type {
  NursingCategory,
  QuestionMasteryRecord,
  RunSummary,
  StudyProfile,
} from '../types/game';

interface StudyDashboardProps {
  profile: StudyProfile;
  runs: RunSummary[];
  mastery: Record<string, QuestionMasteryRecord>;
  onPracticeTopic: (category: NursingCategory) => void;
  onStudyTopic: (category: NursingCategory) => void;
  onBack: () => void;
}

export function StudyDashboard({
  profile,
  runs,
  mastery,
  onPracticeTopic,
  onStudyTopic,
  onBack,
}: StudyDashboardProps) {
  const [revealedCardId, setRevealedCardId] = useState<string | null>(null);

  const allMastery = Object.values(mastery);
  const totalSeen = allMastery.reduce((s, m) => s + m.timesSeen, 0);
  const totalCorrect = allMastery.reduce((s, m) => s + m.timesCorrect, 0);
  const overallAccuracy = totalSeen > 0 ? Math.round((totalCorrect / totalSeen) * 100) : 0;

  // Per-category stats
  const categoryStats = NURSING_CATEGORIES.map((cat) => {
    const questions = NURSING_QUESTIONS.filter((q) => q.category === cat);
    let seen = 0;
    let correct = 0;
    let mastered = 0;
    for (const q of questions) {
      const m = mastery[q.id];
      if (m) {
        seen += m.timesSeen;
        correct += m.timesCorrect;
        if (m.timesCorrect >= 1 && m.timesCorrect / m.timesSeen >= 0.7) {
          mastered += 1;
        }
      }
    }
    const accuracy = seen > 0 ? Math.round((correct / seen) * 100) : 0;
    const progress = Math.round((mastered / questions.length) * 100);
    return { cat, total: questions.length, seen, accuracy, mastered, progress };
  });

  // Questions needing review (seen and accuracy < 80%, or unseen sample)
  const reviewDeck = NURSING_QUESTIONS.filter((q) => {
    const m = mastery[q.id];
    if (!m) return false;
    return m.timesCorrect / m.timesSeen < 0.85;
  });
  const displayDeck = reviewDeck.length > 0 ? reviewDeck : NURSING_QUESTIONS.slice(0, 5);

  return (
    <div className="page-shell">
      <div className="page-container">
        {/* Top Nav */}
        <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <button className="btn-white" onClick={onBack}>
            <ArrowLeft size={18} />
            <span>Back</span>
          </button>
          <div className="pill-badge" style={{ background: '#FFFFFF', border: '2px solid var(--pink-200)' }}>
            <BookOpen size={15} />
            <span>NCLEX Study Hub</span>
          </div>
        </header>

        {/* Overview Banner */}
        <section className="cute-card">
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
            <div>
              <h1 style={{ fontSize: '1.85rem', color: 'var(--pink-600)' }}>Your Nursing Progress 💖</h1>
              <p style={{ color: 'var(--berry-700)', fontWeight: 700, marginTop: 4 }}>
                Keep running shifts to master all {NURSING_QUESTIONS.length} high-yield NCLEX cards!
              </p>
            </div>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <div className="pill-badge">
                <Trophy size={15} /> {profile.totalXp.toLocaleString()} XP
              </div>
              <div className="pill-badge">
                <Flame size={15} /> {profile.studyStreak} Day Streak
              </div>
              <div className="pill-badge">
                <Target size={15} /> {totalSeen > 0 ? `${overallAccuracy}% Accuracy` : 'Ready to Start!'}
              </div>
            </div>
          </div>
        </section>

        {/* Category Mastery Grid */}
        <section className="cute-card">
          <h2 style={{ fontSize: '1.22rem', marginBottom: 14 }}>Topic Mastery</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 12 }}>
            {categoryStats.map((item) => {
              const meta = CATEGORY_META[item.cat];
              return (
                <div
                  key={item.cat}
                  style={{
                    borderRadius: 20,
                    border: '2px solid var(--pink-100)',
                    background: 'var(--pink-50)',
                    padding: 15,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="font-display" style={{ fontWeight: 700, fontSize: '1.05rem' }}>
                      {meta.emoji} {item.cat}
                    </span>
                    <span style={{ fontSize: '0.82rem', fontWeight: 800, color: 'var(--pink-600)' }}>
                      {item.mastered}/{item.total} mastered
                    </span>
                  </div>

                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${Math.max(4, item.progress)}%` }} />
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--berry-500)' }}>
                      {item.seen > 0 ? `${item.accuracy}% accuracy` : 'Not practiced yet'}
                    </span>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        className="btn-white"
                        style={{ padding: '6px 11px', fontSize: '0.8rem' }}
                        onClick={() => onStudyTopic(item.cat)}
                      >
                        <Stethoscope size={13} />
                        <span>Study</span>
                      </button>
                      <button
                        className="btn-white"
                        style={{ padding: '6px 11px', fontSize: '0.8rem' }}
                        onClick={() => onPracticeTopic(item.cat)}
                      >
                        <Play size={13} fill="#E63279" />
                        <span>Run</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Flashcard Quick Review Deck */}
        <section className="cute-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <h2 style={{ fontSize: '1.22rem' }}>
              {reviewDeck.length > 0 ? 'Needs Review Flashcards' : 'Quick NCLEX Warm-Up Cards'}
            </h2>
            <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--berry-500)' }}>
              Tap a card to reveal rationale
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {displayDeck.slice(0, 6).map((q) => {
              const isOpen = revealedCardId === q.id;
              return (
                <button
                  key={q.id}
                  onClick={() => setRevealedCardId(isOpen ? null : q.id)}
                  style={{
                    textAlign: 'left',
                    borderRadius: 18,
                    border: `2px solid ${isOpen ? 'var(--pink-400)' : 'var(--pink-200)'}`,
                    background: isOpen ? 'var(--pink-50)' : '#FFFFFF',
                    padding: 14,
                    transition: 'all 0.14s ease',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <span className="pill-badge" style={{ fontSize: '0.74rem' }}>
                      {CATEGORY_META[q.category].emoji} {q.category}
                    </span>
                    <span style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--pink-500)' }}>
                      {isOpen ? 'Hide Answer' : 'Tap to Reveal'}
                    </span>
                  </div>
                  <div className="font-display" style={{ fontWeight: 700, fontSize: '1.02rem', marginTop: 6 }}>
                    {q.prompt}
                  </div>
                  {isOpen && (
                    <div style={{ marginTop: 10, paddingTop: 10, borderTop: '2px dashed var(--pink-200)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#059669', fontWeight: 800, fontSize: '0.9rem' }}>
                        <CheckCircle2 size={16} />
                        <span>{q.options[q.correctLane]}</span>
                      </div>
                      <p style={{ fontSize: '0.86rem', color: 'var(--berry-700)', fontWeight: 600, marginTop: 5, lineHeight: 1.45 }}>
                        {q.rationale}
                      </p>
                      {q.mnemonic && (
                        <div style={{ marginTop: 6, fontSize: '0.82rem', fontWeight: 800, color: 'var(--pink-600)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                          <Sparkles size={14} /> {q.mnemonic}
                        </div>
                      )}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* Recent Shift History */}
        <section className="cute-card">
          <h2 style={{ fontSize: '1.22rem', marginBottom: 12 }}>Recent Shifts</h2>
          {runs.length === 0 ? (
            <p style={{ color: 'var(--berry-500)', fontWeight: 700, textAlign: 'center', padding: '14px 0' }}>
              No shifts logged yet — hit Start Shift to begin your nursing streak!
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {runs.slice(0, 6).map((r) => (
                <div
                  key={r.id}
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                    padding: '11px 14px',
                    borderRadius: 16,
                    background: 'var(--pink-50)',
                    border: '1.5px solid var(--pink-100)',
                  }}
                >
                  <div>
                    <div className="font-display" style={{ fontWeight: 700 }}>
                      {r.category} • {r.score.toLocaleString()} pts
                    </div>
                    <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--berry-500)' }}>
                      {r.distance}m • {r.questionsCorrect}/{r.questionsAnswered} NCLEX correct
                    </div>
                  </div>
                  <span className="pill-badge">+{r.xpEarned} XP</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
