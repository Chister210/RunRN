import {
  BookOpen,
  Flame,
  Heart,
  Play,
  Settings,
  Shield,
  Sparkles,
  Stethoscope,
  Trophy,
  Zap,
} from 'lucide-react';
import { CATEGORY_META, NURSING_CATEGORIES, NURSING_QUESTIONS } from '../data/questions';
import type {
  DifficultyMode,
  NursingCategory,
  QuestionMasteryRecord,
  StudyProfile,
} from '../types/game';
import { PinkChrysanthemums } from './PinkChrysanthemums';

interface HomeMenuProps {
  profile: StudyProfile;
  mastery: Record<string, QuestionMasteryRecord>;
  selectedCategory: NursingCategory;
  difficulty: DifficultyMode;
  onSelectCategory: (cat: NursingCategory) => void;
  onSelectDifficulty: (diff: DifficultyMode) => void;
  isAdmin?: boolean;
  onStartRun: () => void;
  onOpenWardRounds: () => void;
  onOpenDashboard: () => void;
  onOpenSettings: () => void;
  onOpenAdmin?: () => void;
}

const DIFFICULTY_OPTIONS: Array<{ id: DifficultyMode; label: string; sub: string }> = [
  { id: 'relaxed', label: 'Clinical Walk', sub: 'Chill pace' },
  { id: 'standard', label: 'Floor Shift', sub: 'Balanced' },
  { id: 'code-blue', label: 'Code Blue!', sub: 'Fast speed' },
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
  onOpenWardRounds,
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
      <div className="bg-blobs">
        <div className="bg-blob" style={{ width: 280, height: 280, top: -60, left: -70 }} />
        <div className="bg-blob" style={{ width: 340, height: 340, bottom: -80, right: -90 }} />
        <div className="bg-blob" style={{ width: 180, height: 180, top: '38%', right: '8%' }} />
      </div>

      <div className="page-container">
        {/* Top Header Bar */}
        <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div className="pill-badge" style={{ background: '#FFFFFF', border: '2px solid var(--pink-200)' }}>
            <Heart size={15} fill="#FF4D91" color="#FF4D91" />
            <span>Hi, {profile.displayName}!</span>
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

        {/* Hero Banner Card with Animated Pink Chrysanthemums */}
        <section
          className="cute-card"
          style={{
            textAlign: 'center',
            background: 'linear-gradient(180deg, #FFFFFF 0%, #FFF6FA 100%)',
            padding: '22px 24px 28px',
          }}
        >
          <div className="pill-badge" style={{ marginBottom: 4 }}>
            <Sparkles size={14} />
            <span>NCLEX ENDLESS RUNNER</span>
          </div>

          <PinkChrysanthemums />

          <h1 style={{ fontSize: 'clamp(2.2rem, 5.5vw, 3.1rem)', color: 'var(--pink-600)', lineHeight: 1.05, marginTop: 2 }}>
            Run<span style={{ color: 'var(--berry-900)' }}>RN</span>
          </h1>

          <p style={{ color: 'var(--berry-700)', fontWeight: 700, marginTop: 6, maxWidth: 500, marginInline: 'auto' }}>
            Dash through the Care Unit, dodge med carts, collect pills, and sprint through the right NCLEX answer lane!
          </p>

          {/* Quick Stats Row */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
              gap: 10,
              marginTop: 20,
              maxWidth: 540,
              marginInline: 'auto',
            }}
          >
            <div style={{ background: '#FFFFFF', borderRadius: 18, padding: '12px 10px', border: '2px solid var(--pink-100)' }}>
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 5, color: 'var(--pink-500)', fontWeight: 800, fontSize: '0.8rem' }}>
                <Trophy size={15} /> BEST
              </div>
              <div className="font-display" style={{ fontSize: '1.35rem', fontWeight: 700, marginTop: 2 }}>
                {profile.highScore.toLocaleString()}
              </div>
            </div>

            <div style={{ background: '#FFFFFF', borderRadius: 18, padding: '12px 10px', border: '2px solid var(--pink-100)' }}>
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 5, color: 'var(--pink-500)', fontWeight: 800, fontSize: '0.8rem' }}>
                <Flame size={15} /> STREAK
              </div>
              <div className="font-display" style={{ fontSize: '1.35rem', fontWeight: 700, marginTop: 2 }}>
                {profile.studyStreak}d
              </div>
            </div>

            <div style={{ background: '#FFFFFF', borderRadius: 18, padding: '12px 10px', border: '2px solid var(--pink-100)' }}>
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 5, color: 'var(--pink-500)', fontWeight: 800, fontSize: '0.8rem' }}>
                <Zap size={15} /> NCLEX
              </div>
              <div className="font-display" style={{ fontSize: '1.35rem', fontWeight: 700, marginTop: 2 }}>
                {totalSeen > 0 ? `${accuracyPct}%` : `${NURSING_QUESTIONS.length} Qs`}
              </div>
            </div>
          </div>

          {/* Big Primary Play & Study CTAs */}
          <div style={{ marginTop: 22, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 12 }}>
            <button
              className="btn-pink"
              onClick={onStartRun}
              style={{ fontSize: '1.16rem', padding: '15px 34px', minWidth: 210 }}
            >
              <Play size={21} fill="#FFFFFF" />
              <span>Start Shift!</span>
            </button>

            <button
              className="btn-white"
              onClick={onOpenWardRounds}
              style={{ fontSize: '1.08rem', padding: '14px 28px', minWidth: 210 }}
            >
              <Stethoscope size={20} />
              <span>Ward Rounds</span>
            </button>
          </div>
        </section>

        {/* Study Topic & Pace Selector */}
        <section className="cute-card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <h2 style={{ fontSize: '1.12rem', color: 'var(--berry-900)' }}>Choose Nursing Focus</h2>
              <span style={{ fontSize: '0.82rem', fontWeight: 800, color: 'var(--pink-500)' }}>
                {selectedCategory === 'All Topics'
                  ? `${NURSING_QUESTIONS.length} questions`
                  : `${NURSING_QUESTIONS.filter((q) => q.category === selectedCategory).length} questions`}
              </span>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <button
                className={`topic-chip ${selectedCategory === 'All Topics' ? 'active' : ''}`}
                onClick={() => onSelectCategory('All Topics')}
              >
                <span>✨</span>
                <span>All Topics</span>
              </button>
              {NURSING_CATEGORIES.map((cat) => {
                const meta = CATEGORY_META[cat];
                return (
                  <button
                    key={cat}
                    className={`topic-chip ${selectedCategory === cat ? 'active' : ''}`}
                    onClick={() => onSelectCategory(cat)}
                  >
                    <span>{meta.emoji}</span>
                    <span>{meta.shortName}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div style={{ borderTop: '2px dashed var(--pink-100)', paddingTop: 14 }}>
            <h2 style={{ fontSize: '1.05rem', color: 'var(--berry-900)', marginBottom: 10 }}>Shift Speed</h2>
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
                      border: `2px solid ${active ? 'var(--pink-500)' : 'var(--pink-200)'}`,
                      background: active ? 'var(--pink-100)' : '#FFFFFF',
                      textAlign: 'center',
                      transition: 'all 0.14s ease',
                    }}
                  >
                    <div className="font-display" style={{ fontWeight: 700, color: active ? 'var(--pink-700)' : 'var(--berry-900)', fontSize: '0.96rem' }}>
                      {opt.label}
                    </div>
                    <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--berry-500)' }}>{opt.sub}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
