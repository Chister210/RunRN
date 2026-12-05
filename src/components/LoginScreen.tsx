import { ArrowRight, CheckCircle2, Mail, Sparkles } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { deriveNurseNameFromEmail, normalizeEmail, signInWithEmailLocal } from '../lib/studyStore';
import { PinkChrysanthemums } from './PinkChrysanthemums';
import { WavingSkylie } from './WavingSkylie';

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
      setError('Please enter a valid email address (e.g., email@gmail.com).');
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

    // Record login server-side (non-blocking so students enter instantly)
    const displayName = deriveNurseNameFromEmail(cleaned);
    void fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: cleaned, displayName }),
      keepalive: true,
    }).catch(() => {
      // Ignore network errors in offline/local dev mode
    });

    // Instant passwordless local email login
    const signedEmail = signInWithEmailLocal(cleaned);
    onEmailAuthenticated(signedEmail);
  };

  return (
    <div className="page-shell" style={{ justifyContent: 'center' }}>
      <div className="bg-blobs">
        <div className="bg-blob" style={{ width: 280, height: 280, top: -60, left: -70 }} />
        <div className="bg-blob" style={{ width: 340, height: 340, bottom: -80, right: -90 }} />
        <div className="bg-blob" style={{ width: 180, height: 180, top: '34%', right: '8%' }} />
      </div>

      <div className="page-container" style={{ maxWidth: 460 }}>
        <section
          className="cute-card"
          style={{
            textAlign: 'center',
            background: 'linear-gradient(180deg, #FFFFFF 0%, #FFF6FA 100%)',
            padding: '26px 24px 28px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 14,
          }}
        >
          <div className="pill-badge">
            <Sparkles size={14} />
            <span>NURSING STUDY RUNNER</span>
          </div>

          <PinkChrysanthemums />

          <h1 style={{ fontSize: '2.35rem', color: 'var(--pink-600)', lineHeight: 1.05, marginTop: -4 }}>
            Run<span style={{ color: 'var(--berry-900)' }}>RN</span>
          </h1>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              background: '#FFFFFF',
              border: '2px solid var(--pink-100)',
              borderRadius: 20,
              padding: '10px 14px',
              width: '100%',
              textAlign: 'left',
            }}
          >
            <div style={{ flexShrink: 0 }}>
              <WavingSkylie avatarId="skylie" width={58} />
            </div>
            <div style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--berry-700)', lineHeight: 1.4 }}>
              Welcome, Future RN! Enter your email to save your nursing streaks, high scores, and reviewer mastery.
            </div>
          </div>

          {magicLinkSentTo ? (
            <div
              style={{
                width: '100%',
                background: '#F0FDF9',
                border: '2px solid #A7F3D0',
                borderRadius: 20,
                padding: '18px 16px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <CheckCircle2 size={32} color="#059669" />
              <div className="font-display" style={{ fontWeight: 700, fontSize: '1.1rem', color: '#047857' }}>
                Check Your Inbox! 💌
              </div>
              <p style={{ fontSize: '0.86rem', fontWeight: 700, color: 'var(--berry-700)', lineHeight: 1.45 }}>
                We sent a one-tap sign-in link to <strong>{magicLinkSentTo}</strong>. Open it on this device to enter RunRN!
              </p>
              <button
                className="btn-white"
                style={{ marginTop: 6, fontSize: '0.86rem', padding: '8px 16px' }}
                onClick={() => setMagicLinkSentTo(null)}
              >
                Use a different email
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 12, marginTop: 2 }}
              noValidate
            >
              <div style={{ textAlign: 'left' }}>
                <label
                  htmlFor="runrn-login-email"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    fontWeight: 800,
                    fontSize: '0.86rem',
                    color: 'var(--berry-900)',
                    marginBottom: 6,
                  }}
                >
                  <Mail size={15} color="#E63279" />
                  <span>Student Email Address</span>
                </label>
                <input
                  id="runrn-login-email"
                  className="cute-input"
                  type="email"
                  autoComplete="email"
                  autoFocus
                  placeholder="email@gmail.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError(null);
                  }}
                />
              </div>

              {error && (
                <div
                  style={{
                    fontSize: '0.84rem',
                    fontWeight: 800,
                    color: '#E11D48',
                    background: '#FFF1F4',
                    border: '1.5px solid #FECDD3',
                    borderRadius: 12,
                    padding: '8px 12px',
                    textAlign: 'left',
                  }}
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                className="btn-pink"
                disabled={busy}
                style={{ width: '100%', padding: '14px 24px', fontSize: '1.08rem', marginTop: 2 }}
              >
                <span>{busy ? 'Sending Sign-In Link...' : 'Continue with Email'}</span>
                <ArrowRight size={19} />
              </button>

              <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--berry-500)' }}>
                {isSupabaseConfigured
                  ? 'No password needed — we’ll email you a magic login link.'
                  : 'No password needed — your progress is saved to your email on this device.'}
              </div>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}
