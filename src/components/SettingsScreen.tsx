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
          <div className="pill-badge" style={{ background: '#FFFFFF', border: '2px solid var(--pink-200)' }}>
            <span>Settings & Sync</span>
          </div>
        </header>

        {/* Nurse Profile & Gameplay Settings */}
        <section className="cute-card" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <h1 style={{ fontSize: '1.65rem', color: 'var(--pink-600)' }}>RunRN Settings ⚙️</h1>

          <div>
            <label style={{ display: 'block', fontWeight: 800, fontSize: '0.88rem', marginBottom: 6 }}>
              Nurse Display Name
            </label>
            <input
              className="cute-input"
              value={settings.nurseName}
              maxLength={24}
              onChange={(e) => update('nurseName', e.target.value)}
              placeholder="Nurse Alexa"
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <div>
              <div style={{ fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Music size={17} color="#E63279" /> Background Music
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--berry-500)', fontWeight: 600 }}>
                Dreamy menu lullaby & upbeat run synth loop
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
                <Volume2 size={17} color="#E63279" /> Cute Sound Effects
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--berry-500)', fontWeight: 600 }}>
                Chimes for pills, jumps, and NCLEX streaks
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
              <span style={{ color: 'var(--pink-600)' }}>{Math.round(settings.musicVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.musicVolume}
              onChange={(e) => update('musicVolume', Number(e.target.value))}
              style={{ width: '100%', accentColor: '#FF4D91' }}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <div>
              <div style={{ fontWeight: 800 }}>Show Mnemonic & Rationale Toasts</div>
              <div style={{ fontSize: '0.82rem', color: 'var(--berry-500)', fontWeight: 600 }}>
                Pop up study tips right after each quiz gate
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
                <Smartphone size={17} color="#E63279" /> On-Screen Touch Buttons
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--berry-500)', fontWeight: 600 }}>
                Show directional buttons in addition to swipe gestures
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

        {/* Email Account Panel */}
        <section className="cute-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <h2 style={{ fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: 8 }}>
              {isSupabaseConfigured ? <Cloud size={20} color="#E63279" /> : <Mail size={20} color="#E63279" />}
              <span>Student Email Account</span>
            </h2>
            <span className="pill-badge">
              {isSupabaseConfigured ? 'Cloud Synced' : 'Local Account'}
            </span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, color: '#059669' }}>
              <UserCheck size={18} />
              <span>{activeEmail}</span>
            </div>
            <button className="btn-white" onClick={onSignOut}>
              <LogOut size={16} />
              <span>Sign Out / Switch Email</span>
            </button>
          </div>
        </section>

        {/* Danger Zone */}
        <section className="cute-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <div>
            <div style={{ fontWeight: 800, color: '#E11D48' }}>Reset Local Study Data</div>
            <div style={{ fontSize: '0.82rem', color: 'var(--berry-500)', fontWeight: 600 }}>
              Clears local high score, mastery bars, and shift history
            </div>
          </div>
          <button
            className="btn-white"
            style={{ color: '#E11D48', borderColor: '#FECDD3' }}
            onClick={() => {
              if (window.confirm('Reset your local RunRN study progress and high score?')) {
                onResetProgress();
              }
            }}
          >
            <Trash2 size={16} />
            <span>Reset</span>
          </button>
        </section>
      </div>
    </div>
  );
}
