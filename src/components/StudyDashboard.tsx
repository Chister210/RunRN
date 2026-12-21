import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Flame,
  Lightbulb,
  Play,
  Target,
  Trophy,
} from 'lucide-react';
import { useState } from 'react';
import { CATEGORY_META, STUDY_CATEGORIES, STUDY_QUESTIONS } from '../data/questions';
import type {
  QuestionMasteryRecord,
  RunSummary,
  StudyCategory,
  StudyProfile,
} from '../types/game';

interface StudyDashboardProps {
  profile: StudyProfile;
  runs: RunSummary[];
  mastery: Record<string, QuestionMasteryRecord>;
  onPracticeTopic: (category: StudyCategory) => void;
  onStudyTopic: (category: StudyCategory) => void;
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

  const categoryStats = STUDY_CATEGORIES.map((cat) => {
    const questions = STUDY_QUESTIONS.filter((q) => q.category === cat);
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

  const reviewDeck = STUDY_QUESTIONS.filter((q) => {
    const m = mastery[q.id];
    if (!m) return false;
    return m.timesCorrect / m.timesSeen < 0.85;
  });
  const displayDeck = reviewDeck.length > 0 ? reviewDeck : STUDY_QUESTIONS.slice(0, 6);

  return (
    <div className="page-shell">
      <div className="page-container">
        {/* Top Nav */}
        <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <button className="btn-white" onClick={onBack}>
            <ArrowLeft size={18} />
            <span>Back</span>
          </button>
          <div className="pill-badge" style={{ background: '#FFFFFF', border: '2px solid var(--sun-300)' }}>
            <BookOpen size={15} />
            <span>Study Hub</span>
          </div>
        </header>

        {/* Overview Banner */}
        <section className="cute-card">
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
            <div>
              <h1 style={{ fontSize: '1.8rem', color: 'var(--ink-900)' }}>Your Review Progress</h1>
              <p style={{ color: 'var(--ink-700)', fontWeight: 700, marginTop: 4 }}>
                Track your mastery across all {STUDY_QUESTIONS.length} review questions.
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
          <h2 style={{ fontSize: '1.18rem', marginBottom: 14 }}>Topic Mastery</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(240px, 100%), 1fr))', gap: 12 }}>
            {categoryStats.map((item) => {
              return (
                <div
                  key={item.cat}
                  style={{
                    background: 'var(--sun-50)',
                    border: '2px solid var(--sun-200)',
                    borderRadius: 20,
                    padding: 14,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontWeight: 800, fontSize: '0.94rem', color: 'var(--ink-900)' }}>
                      {item.cat}
                    </span>
                    <span className="pill-badge" style={{ fontSize: '0.74rem', padding: '3px 9px' }}>
                      {item.mastered}/{item.total}
                    </span>
                  </div>

                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${item.progress}%` }} />
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--ink-500)' }}>
                      {item.seen > 0 ? `${item.accuracy}% accuracy` : 'Not practiced yet'}
                    </span>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        className="btn-white"
                        style={{ padding: '6px 11px', fontSize: '0.78rem' }}
                        onClick={() => onStudyTopic(item.cat)}
                      >
                        <ClipboardCheck size={13} /> Drill
                      </button>
                      <button
                        className="btn-primary"
                        style={{ padding: '6px 12px', fontSize: '0.78rem', boxShadow: '0 3px 0 #b45309' }}
                        onClick={() => onPracticeTopic(item.cat)}
                      >
                        <Play size={13} fill="currentColor" /> Run
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Quick Flashcard Review */}
        <section className="cute-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <h2 style={{ fontSize: '1.22rem' }}>
              {reviewDeck.length > 0 ? 'Focus Review Cards (Missed Items)' : 'Sample LET Study Cards'}
            </h2>
            <span className="pill-badge">{displayDeck.length} Cards</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {displayDeck.slice(0, 8).map((q) => {
              const revealed = revealedCardId === q.id;
              const meta = CATEGORY_META[q.category];
              return (
                <button
                  key={q.id}
                  onClick={() => setRevealedCardId(revealed ? null : q.id)}
                  style={{
                    textAlign: 'left',
                    background: '#FFFFFF',
                    border: `2px solid ${revealed ? 'var(--sun-400)' : 'var(--sun-200)'}`,
                    borderRadius: 18,
                    padding: 14,
                    transition: 'all 0.14s ease',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <span className="pill-badge" style={{ background: meta.bg, color: meta.color, fontSize: '0.74rem' }}>
                      {q.category}
                    </span>
                    <span style={{ fontSize: '0.76rem', fontWeight: 800, color: 'var(--sun-600)' }}>
                      {revealed ? 'Tap to hide' : 'Tap to reveal answer'}
                    </span>
                  </div>
                  <div style={{ fontWeight: 800, fontSize: '0.94rem', color: 'var(--ink-900)' }}>{q.prompt}</div>

                  {revealed && (
                    <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1.5px dashed var(--sun-200)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#059669', fontWeight: 800, fontSize: '0.88rem', marginBottom: 4 }}>
                        <CheckCircle2 size={16} />
                        <span>{q.options[q.correctLane]}</span>
                      </div>
                      <p style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--ink-700)', lineHeight: 1.45 }}>
                        {q.rationale}
                      </p>
                      {q.mnemonic && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 6, fontSize: '0.8rem', fontWeight: 800, color: '#92400E' }}>
                          <Lightbulb size={14} />
                          <span>{q.mnemonic}</span>
                        </div>
                      )}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* Recent Runs */}
        {runs.length > 0 && (
          <section className="cute-card">
            <h2 style={{ fontSize: '1.22rem', marginBottom: 12 }}>Recent Runs</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {runs.slice(0, 6).map((r) => (
                <div
                  key={r.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 8,
                    background: 'var(--sun-50)',
                    border: '1.5px solid var(--sun-200)',
                    borderRadius: 14,
                    padding: '10px 14px',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '0.92rem' }}>{r.category}</div>
                    <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--ink-500)' }}>
                      {r.distance}m • {r.questionsCorrect}/{r.questionsAnswered} correct • Best {r.bestStreak}x
                    </div>
                  </div>
                  <div className="font-display" style={{ fontWeight: 700, color: 'var(--sun-600)', fontSize: '1.1rem' }}>
                    {r.score.toLocaleString()} pts
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
