import { ArrowRight, CheckCircle2, Mail } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { deriveReviewerNameFromEmail, normalizeEmail, signInWithEmailLocal } from '../lib/studyStore';
import { HeroMascotStage } from './HeroMascotStage';

interface LoginScreenProps {
  onEmailAuthenticated: (email: string) => void;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LoginScreen({ onEmailAuthenticated }: LoginScreenProps) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [magicLinkSentTo, setMagicLinkSentTo] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = normalizeEmail(email);

    if (!EMAIL_REGEX.test(cleaned)) {
      setError('Please enter a valid email address.');
      return;
    }

    setError(null);

    if (isSupabaseConfigured && supabase) {
      setBusy(true);
      const { error: authError } = await supabase.auth.signInWithOtp({
        email: cleaned,
        options: {
          emailRedirectTo: window.location.origin,
        },
      });
      setBusy(false);

      if (authError) {
        setError(authError.message);
        return;
      }

      setMagicLinkSentTo(cleaned);
      return;
    }

    const displayName = deriveReviewerNameFromEmail(cleaned);
    void fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: cleaned, displayName }),
      keepalive: true,
    }).catch(() => {
      // Ignore network errors in offline/local dev mode
    });

    const signedEmail = signInWithEmailLocal(cleaned);
    onEmailAuthenticated(signedEmail);
  };

  return (
    <div className="page-shell" style={{ justifyContent: 'center' }}>
      <div className="page-container" style={{ maxWidth: 440 }}>
        <section
          className="cute-card"
          style={{
            textAlign: 'center',
            padding: '28px 24px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 14,
          }}
        >
          <span className="pill-badge" style={{ letterSpacing: '0.04em', fontSize: '0.76rem' }}>
            LET REVIEW RUNNER
          </span>

          <HeroMascotStage compact />

          <h1 style={{ fontSize: '2.2rem', color: 'var(--sun-600)', lineHeight: 1.05, marginTop: -2 }}>
            Study<span style={{ color: 'var(--ink-900)' }}>Dash</span>
          </h1>

          <p style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--ink-700)', lineHeight: 1.45, maxWidth: 340 }}>
            Enter your email to save your scores, streaks, and topic mastery.
          </p>

          {magicLinkSentTo ? (
            <div
              style={{
                width: '100%',
                background: '#ECFDF5',
                border: '2px solid #A7F3D0',
                borderRadius: 18,
                padding: 16,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <CheckCircle2 size={30} color="#10B981" />
              <div className="font-display" style={{ fontSize: '1.05rem', fontWeight: 700, color: '#065F46' }}>
                Check your email
              </div>
              <p style={{ fontSize: '0.84rem', fontWeight: 700, color: '#047857', lineHeight: 1.45 }}>
                We sent a sign-in link to <strong>{magicLinkSentTo}</strong>.
              </p>
              <button
                className="btn-white"
                style={{ marginTop: 4, fontSize: '0.86rem', padding: '8px 16px' }}
                onClick={() => setMagicLinkSentTo(null)}
              >
                Use a different email
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ textAlign: 'left' }}>
                <label
                  htmlFor="studydash-email"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    fontWeight: 800,
                    fontSize: '0.84rem',
                    color: 'var(--ink-700)',
                    marginBottom: 6,
                  }}
                >
                  <Mail size={15} color="#D97706" />
                  <span>Email Address</span>
                </label>
                <input
                  id="studydash-email"
                  type="email"
                  autoComplete="email"
                  required
                  className="cute-input"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="name@gmail.com"
                />
              </div>

              {error && (
                <div
                  style={{
                    background: '#FEF2F2',
                    border: '1.5px solid #FECACA',
                    color: '#B91C1C',
                    borderRadius: 12,
                    padding: '8px 12px',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    textAlign: 'left',
                  }}
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                className="btn-primary"
                disabled={busy}
                style={{ width: '100%', padding: '13px 20px', fontSize: '1.04rem' }}
              >
                <span>{busy ? 'Sending link...' : 'Continue'}</span>
                <ArrowRight size={18} />
              </button>

              <p style={{ fontSize: '0.76rem', color: 'var(--ink-500)', fontWeight: 700 }}>
                No password required. Progress saves automatically per email.
              </p>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}
