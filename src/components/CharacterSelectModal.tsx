import { Check, Play, Sparkles, X } from 'lucide-react';
import type { AvatarId } from '../types/game';
import { WavingSkylie } from './WavingSkylie';

interface CharacterSelectModalProps {
  selectedAvatar: AvatarId;
  onSelectAvatar: (avatar: AvatarId) => void;
  onConfirm: () => void;
  onClose: () => void;
}

export function CharacterSelectModal({
  selectedAvatar,
  onSelectAvatar,
  onConfirm,
  onClose,
}: CharacterSelectModalProps) {
  return (
    <div className="modal-backdrop" style={{ zIndex: 60 }}>
      <div
        className="modal-card"
        style={{
          position: 'relative',
          maxWidth: 460,
          background: 'linear-gradient(180deg, #FFFFFF 0%, #FFF4F9 100%)',
          padding: '24px 22px 26px',
          gap: 14,
        }}
      >
        <button
          className="btn-icon"
          onClick={onClose}
          aria-label="Close"
          style={{ position: 'absolute', top: 14, right: 14, width: 36, height: 36 }}
        >
          <X size={18} />
        </button>

        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <span className="pill-badge">
            <Sparkles size={14} />
            <span>CHOOSE YOUR RUNNER</span>
          </span>
        </div>

        <h2 style={{ fontSize: '1.65rem', color: 'var(--pink-600)', lineHeight: 1.1 }}>
          Welcome to RunRN! 💖
        </h2>

        {/* Featured Animated Character Preview */}
        <div
          style={{
            background: '#FFFFFF',
            borderRadius: 24,
            border: '2px solid var(--pink-200)',
            padding: '16px 14px 12px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <div
            style={{
              background: selectedAvatar === 'aia' ? '#EBF5FF' : 'var(--pink-100)',
              color: selectedAvatar === 'aia' ? '#1D4ED8' : 'var(--pink-700)',
              borderRadius: 999,
              padding: '5px 14px',
              fontSize: '0.82rem',
              fontWeight: 800,
            }}
          >
            {selectedAvatar === 'skylie'
              ? '“Hi! I’m Skylie! Ready to ace the NCLEX?” 🐾'
              : '“Hi! I’m Aia! Let’s crush this shift together!” 🐾'}
          </div>

          <WavingSkylie avatarId={selectedAvatar} width={selectedAvatar === 'aia' ? 148 : 154} />
        </div>

        {/* Character Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
          <button
            onClick={() => onSelectAvatar('skylie')}
            style={{
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '10px 12px',
              borderRadius: 18,
              border: `2.5px solid ${selectedAvatar === 'skylie' ? 'var(--pink-500)' : 'var(--pink-200)'}`,
              background: selectedAvatar === 'skylie' ? 'var(--pink-100)' : '#FFFFFF',
              textAlign: 'left',
              transition: 'all 0.14s ease',
            }}
          >
            <img
              src="/skylie-wave.webp"
              alt="Skylie"
              style={{ width: 42, height: 48, objectFit: 'contain', flexShrink: 0 }}
            />
            <div>
              <div className="font-display" style={{ fontWeight: 700, fontSize: '0.98rem', color: 'var(--berry-900)' }}>
                Skylie 🐾
              </div>
              <div style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--berry-500)' }}>
                Golden Pup
              </div>
            </div>
            {selectedAvatar === 'skylie' && (
              <span
                style={{
                  position: 'absolute',
                  top: 6,
                  right: 6,
                  width: 20,
                  height: 20,
                  borderRadius: '50%',
                  background: 'var(--pink-500)',
                  color: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Check size={13} strokeWidth={3} />
              </span>
            )}
          </button>

          <button
            onClick={() => onSelectAvatar('aia')}
            style={{
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '10px 12px',
              borderRadius: 18,
              border: `2.5px solid ${selectedAvatar === 'aia' ? 'var(--pink-500)' : 'var(--pink-200)'}`,
              background: selectedAvatar === 'aia' ? 'var(--pink-100)' : '#FFFFFF',
              textAlign: 'left',
              transition: 'all 0.14s ease',
            }}
          >
            <img
              src="/aia-wave.webp"
              alt="Aia"
              style={{ width: 42, height: 50, objectFit: 'contain', flexShrink: 0 }}
            />
            <div>
              <div className="font-display" style={{ fontWeight: 700, fontSize: '0.98rem', color: 'var(--berry-900)' }}>
                Aia 🐾
              </div>
              <div style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--berry-500)' }}>
                Shih Tzu Pup
              </div>
            </div>
            {selectedAvatar === 'aia' && (
              <span
                style={{
                  position: 'absolute',
                  top: 6,
                  right: 6,
                  width: 20,
                  height: 20,
                  borderRadius: '50%',
                  background: 'var(--pink-500)',
                  color: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Check size={13} strokeWidth={3} />
              </span>
            )}
          </button>
        </div>

        <button className="btn-pink" style={{ width: '100%', marginTop: 2 }} onClick={onConfirm}>
          <Play size={19} fill="#FFFFFF" />
          <span>Let’s Go with {selectedAvatar === 'skylie' ? 'Skylie' : 'Aia'}!</span>
        </button>
      </div>
    </div>
  );
}
