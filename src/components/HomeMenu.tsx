import {
  BookOpen,
  ClipboardCheck,
  Flame,
  Play,
  Settings,
  Shield,
  Trophy,
  User,
  Zap,
} from 'lucide-react';
import { CATEGORY_META, STUDY_CATEGORIES, STUDY_QUESTIONS } from '../data/questions';
import type {
  DifficultyMode,
  QuestionMasteryRecord,
  StudyCategory,
  StudyProfile,
} from '../types/game';
import { HeroMascotStage } from './HeroMascotStage';

interface HomeMenuProps {
  profile: StudyProfile;
  mastery: Record<string, QuestionMasteryRecord>;
  selectedCategory: StudyCategory;
  difficulty: DifficultyMode;
  onSelectCategory: (cat: StudyCategory) => void;
  onSelectDifficulty: (diff: DifficultyMode) => void;
  isAdmin?: boolean;
  onStartRun: () => void;
  onOpenReviewDrill: () => void;
  onOpenDashboard: () => void;
  onOpenSettings: () => void;
  onOpenAdmin?: () => void;
}

const DIFFICULTY_OPTIONS: Array<{ id: DifficultyMode; label: string; sub: string }> = [
  { id: 'relaxed', label: 'Warm-Up', sub: 'Relaxed' },
  { id: 'standard', label: 'Standard', sub: 'Balanced' },
  { id: 'blitz', label: 'Exam Blitz', sub: 'Fast' },
];

export function HomeMenu({
  profile,
  mastery,
  selectedCategory,
  difficulty,
  onSelectCategory,
  onSelectDifficulty,
  isAdmin = false,
  onStartRun,
  onOpenReviewDrill,
  onOpenDashboard,
  onOpenSettings,
  onOpenAdmin,
}: HomeMenuProps) {
  const masteryValues = Object.values(mastery);
  const totalSeen = masteryValues.reduce((acc, m) => acc + m.timesSeen, 0);
  const totalCorrect = masteryValues.reduce((acc, m) => acc + m.timesCorrect, 0);
  const accuracyPct = totalSeen > 0 ? Math.round((totalCorrect / totalSeen) * 100) : 0;

  return (
    <div className="page-shell">
      <div className="page-container">
        {/* Top Header Bar */}
        <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div className="pill-badge" style={{ background: '#FFFFFF', border: '2px solid var(--sun-300)' }}>
            <User size={15} color="#B45309" />
            <span>{profile.displayName}</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {isAdmin && onOpenAdmin && (
              <button className="btn-white" onClick={onOpenAdmin} title="Owner Admin Directory">
                <Shield size={17} />
                <span>Admin</span>
              </button>
            )}
            <button className="btn-white" onClick={onOpenDashboard}>
              <BookOpen size={17} />
              <span>Study Hub</span>
            </button>
            <button className="btn-icon" onClick={onOpenSettings} aria-label="Settings">
              <Settings size={20} />
            </button>
          </div>
        </header>

        {/* Hero Card */}
        <section
          className="cute-card"
          style={{
            textAlign: 'center',
            padding: '26px 24px',
          }}
        >
          <span className="pill-badge" style={{ letterSpacing: '0.04em', fontSize: '0.76rem' }}>
            LET REVIEW RUNNER
          </span>

          <HeroMascotStage />

          <h1 style={{ fontSize: 'clamp(2.1rem, 5vw, 2.9rem)', color: 'var(--sun-600)', lineHeight: 1.05, marginTop: 4 }}>
            Study<span style={{ color: 'var(--ink-900)' }}>Dash</span>
          </h1>

          <p style={{ color: 'var(--ink-700)', fontWeight: 700, marginTop: 6, maxWidth: 480, marginInline: 'auto', fontSize: '0.95rem' }}>
            Dodge obstacles, collect stars, and run through the right answer lane.
          </p>

          {/* Quick Stats Row */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
              gap: 10,
              marginTop: 18,
              maxWidth: 480,
              marginInline: 'auto',
            }}
          >
            <div style={{ background: 'var(--sun-50)', border: '1.5px solid var(--sun-200)', borderRadius: 16, padding: '11px 10px' }}>
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 5, color: 'var(--sun-600)', fontWeight: 800, fontSize: '0.74rem' }}>
                <Trophy size={13} /> BEST
              </div>
              <div className="font-display" style={{ fontSize: '1.3rem', fontWeight: 700, marginTop: 2 }}>
                {profile.highScore.toLocaleString()}
              </div>
            </div>

            <div style={{ background: 'var(--sun-50)', border: '1.5px solid var(--sun-200)', borderRadius: 16, padding: '11px 10px' }}>
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 5, color: 'var(--sun-600)', fontWeight: 800, fontSize: '0.74rem' }}>
                <Flame size={13} /> STREAK
              </div>
              <div className="font-display" style={{ fontSize: '1.3rem', fontWeight: 700, marginTop: 2 }}>
                {profile.studyStreak}d
              </div>
            </div>

            <div style={{ background: 'var(--sun-50)', border: '1.5px solid var(--sun-200)', borderRadius: 16, padding: '11px 10px' }}>
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 5, color: 'var(--sun-600)', fontWeight: 800, fontSize: '0.74rem' }}>
                <Zap size={13} /> ACCURACY
              </div>
              <div className="font-display" style={{ fontSize: '1.3rem', fontWeight: 700, marginTop: 2 }}>
                {totalSeen > 0 ? `${accuracyPct}%` : '—'}
              </div>
            </div>
          </div>

          {/* Primary Play CTAs */}
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 12, marginTop: 22 }}>
            <button
              className="btn-primary"
              onClick={onStartRun}
              style={{ fontSize: '1.1rem', padding: '14px 32px' }}
            >
              <Play size={20} fill="currentColor" />
              <span>Play Runner</span>
            </button>

            <button
              className="btn-white"
              onClick={onOpenReviewDrill}
              style={{ fontSize: '1rem', padding: '13px 24px' }}
            >
              <ClipboardCheck size={18} />
              <span>Review Drill</span>
            </button>
          </div>
        </section>

        {/* Topic Selector */}
        <section className="cute-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, gap: 10, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <h2 style={{ fontSize: '1.12rem', color: 'var(--ink-900)' }}>Topics</h2>
              <span className="pill-badge" style={{ fontSize: '0.75rem', padding: '3px 10px' }}>
                Philippine Literature
              </span>
            </div>
            <span style={{ fontSize: '0.82rem', fontWeight: 800, color: 'var(--ink-500)' }}>
              {STUDY_QUESTIONS.length} questions
            </span>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <button
              className={`topic-chip ${selectedCategory === 'All Topics' ? 'active' : ''}`}
              onClick={() => onSelectCategory('All Topics')}
            >
              All Topics ({STUDY_QUESTIONS.length})
            </button>

            {STUDY_CATEGORIES.map((cat) => {
              const meta = CATEGORY_META[cat];
              return (
                <button
                  key={cat}
                  className={`topic-chip ${selectedCategory === cat ? 'active' : ''}`}
                  onClick={() => onSelectCategory(cat)}
                >
                  {meta.shortName}
                </button>
              );
            })}
          </div>
        </section>

        {/* Pace Selector */}
        <section className="cute-card">
          <h2 style={{ fontSize: '1.12rem', color: 'var(--ink-900)', marginBottom: 12 }}>Speed</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 10 }}>
            {DIFFICULTY_OPTIONS.map((opt) => {
              const active = difficulty === opt.id;
              return (
                <button
                  key={opt.id}
                  onClick={() => onSelectDifficulty(opt.id)}
                  style={{
                    padding: '11px 10px',
                    borderRadius: 16,
                    border: `2px solid ${active ? 'var(--sun-500)' : 'var(--sun-200)'}`,
                    background: active ? 'var(--sun-100)' : '#FFFFFF',
                    textAlign: 'center',
                    transition: 'all 0.14s ease',
                  }}
                >
                  <div className="font-display" style={{ fontWeight: 700, color: active ? 'var(--sun-700)' : 'var(--ink-900)' }}>
                    {opt.label}
                  </div>
                  <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--ink-500)', marginTop: 2 }}>
                    {opt.sub}
                  </div>
                </button>
              );
            })}
          </div>

          <p style={{ fontSize: '0.8rem', color: 'var(--ink-500)', fontWeight: 700, textAlign: 'center', marginTop: 12 }}>
            Controls: Arrow keys / WASD or Swipe (Left, Right, Up to Jump, Down to Slide)
          </p>
        </section>
      </div>
    </div>
  );
}
