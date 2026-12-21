import {
  ArrowLeft,
  Cloud,
  LogOut,
  Mail,
  Music,
  Smartphone,
  Trash2,
  UserCheck,
  Volume2,
} from 'lucide-react';
import { isSupabaseConfigured } from '../lib/supabase';
import type { GameSettings } from '../types/game';

interface SettingsScreenProps {
  activeEmail: string;
  settings: GameSettings;
  onUpdateSettings: (next: GameSettings) => void;
  onSignOut: () => void;
  onResetProgress: () => void;
  onBack: () => void;
}

export function SettingsScreen({
  activeEmail,
  settings,
  onUpdateSettings,
  onSignOut,
  onResetProgress,
  onBack,
}: SettingsScreenProps) {
  const update = <K extends keyof GameSettings>(key: K, value: GameSettings[K]) => {
    onUpdateSettings({ ...settings, [key]: value });
  };

  return (
    <div className="page-shell">
      <div className="page-container" style={{ maxWidth: 680 }}>
        <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <button className="btn-white" onClick={onBack}>
            <ArrowLeft size={18} />
            <span>Back</span>
          </button>
          <div className="pill-badge" style={{ background: '#FFFFFF', border: '2px solid var(--sun-300)' }}>
            <span>Settings & Sync</span>
          </div>
        </header>

        {/* Reviewer Profile & Gameplay Settings */}
        <section className="cute-card" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <h1 style={{ fontSize: '1.6rem', color: 'var(--ink-900)' }}>Settings</h1>

          <div>
            <label style={{ display: 'block', fontWeight: 800, fontSize: '0.88rem', marginBottom: 6 }}>
              Reviewer Display Name
            </label>
            <input
              className="cute-input"
              value={settings.playerName}
              maxLength={24}
              onChange={(e) => update('playerName', e.target.value)}
              placeholder="Reviewer"
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <div>
              <div style={{ fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Music size={17} color="#D97706" /> Background Music
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--ink-500)', fontWeight: 600 }}>
                Calm menu melody & upbeat review run loop
              </div>
            </div>
            <button
              className={`toggle-pill ${settings.musicEnabled ? 'on' : ''}`}
              onClick={() => update('musicEnabled', !settings.musicEnabled)}
              aria-label="Toggle Background Music"
            >
              <div className="toggle-knob" />
            </button>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <div>
              <div style={{ fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Volume2 size={17} color="#D97706" /> Sound Effects
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--ink-500)', fontWeight: 600 }}>
                Chimes for golden stars, jumps, and answer streaks
              </div>
            </div>
            <button
              className={`toggle-pill ${settings.soundEnabled ? 'on' : ''}`}
              onClick={() => update('soundEnabled', !settings.soundEnabled)}
              aria-label="Toggle Sound"
            >
              <div className="toggle-knob" />
            </button>
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: '0.88rem', marginBottom: 6 }}>
              <span>Audio Volume</span>
              <span style={{ color: 'var(--sun-600)' }}>{Math.round(settings.musicVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.musicVolume}
              onChange={(e) => update('musicVolume', Number(e.target.value))}
              style={{ width: '100%', accentColor: '#F59E0B' }}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <div>
              <div style={{ fontWeight: 800 }}>Show Mnemonic & Rationale Toasts</div>
              <div style={{ fontSize: '0.82rem', color: 'var(--ink-500)', fontWeight: 600 }}>
                Display quick study tips right after quiz gates
              </div>
            </div>
            <button
              className={`toggle-pill ${settings.showRationaleToast ? 'on' : ''}`}
              onClick={() => update('showRationaleToast', !settings.showRationaleToast)}
              aria-label="Toggle Rationale Toasts"
            >
              <div className="toggle-knob" />
            </button>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <div>
              <div style={{ fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Smartphone size={17} color="#D97706" /> On-Screen Touch Buttons
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--ink-500)', fontWeight: 600 }}>
                Show directional buttons in addition to swipe controls
              </div>
            </div>
            <button
              className={`toggle-pill ${settings.showTouchControls ? 'on' : ''}`}
              onClick={() => update('showTouchControls', !settings.showTouchControls)}
              aria-label="Toggle Touch Controls"
            >
              <div className="toggle-knob" />
            </button>
          </div>
        </section>

        {/* Signed-in Account & Sync */}
        <section className="cute-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 style={{ fontSize: '1.15rem', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Cloud size={19} color="#D97706" />
            <span>Account & Progress</span>
          </h2>

          <div
            style={{
              background: 'var(--sun-50)',
              border: '1.5px solid var(--sun-200)',
              borderRadius: 16,
              padding: '12px 14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, fontSize: '0.9rem' }}>
              <Mail size={16} color="#D97706" />
              <span>{activeEmail}</span>
            </div>
            <span className="pill-badge" style={{ fontSize: '0.76rem' }}>
              <UserCheck size={13} />
              <span>{isSupabaseConfigured ? 'Cloud Sync Active' : 'Local Profile Saved'}</span>
            </span>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 4 }}>
            <button className="btn-white" onClick={onSignOut}>
              <LogOut size={16} />
              <span>Switch Email / Sign Out</span>
            </button>

            <button
              className="btn-white"
              style={{ color: '#DC2626', borderColor: '#FECACA' }}
              onClick={() => {
                if (window.confirm('Reset all local high scores and topic mastery?')) {
                  onResetProgress();
                }
              }}
            >
              <Trash2 size={16} />
              <span>Reset Progress</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
