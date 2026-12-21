import { Check, Play, X } from 'lucide-react';
import type { AvatarId } from '../types/game';
import { WavingMascot } from './WavingMascot';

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
  const selectedName = selectedAvatar === 'choco' ? 'Choco' : 'MikMik';

  return (
    <div className="modal-backdrop" style={{ zIndex: 60 }}>
      <div
        className="modal-card"
        style={{
          position: 'relative',
          maxWidth: 440,
          padding: '24px 22px',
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

        <h2 style={{ fontSize: '1.55rem', color: 'var(--ink-900)', lineHeight: 1.15 }}>
          Choose Your Runner
        </h2>

        {/* Featured Character Preview */}
        <div
          style={{
            background: 'var(--sun-50)',
            borderRadius: 20,
            border: '2px solid var(--sun-200)',
            padding: '16px 14px 12px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <WavingMascot avatarId={selectedAvatar} width={140} />
          <div className="font-display" style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--ink-900)' }}>
            {selectedName}
          </div>
        </div>

        {/* Character Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
          <button
            onClick={() => onSelectAvatar('choco')}
            style={{
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '10px 12px',
              borderRadius: 16,
              border: `2px solid ${selectedAvatar === 'choco' ? 'var(--sun-500)' : 'var(--sun-200)'}`,
              background: selectedAvatar === 'choco' ? 'var(--sun-100)' : '#FFFFFF',
              textAlign: 'left',
              transition: 'all 0.14s ease',
            }}
          >
            <img
              src="/choco-wave.webp"
              alt="Choco"
              style={{ width: 42, height: 48, objectFit: 'contain', flexShrink: 0 }}
            />
            <div>
              <div className="font-display" style={{ fontWeight: 700, fontSize: '0.98rem', color: 'var(--ink-900)' }}>
                Choco
              </div>
              <div style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--ink-500)' }}>
                Scholar
              </div>
            </div>
            {selectedAvatar === 'choco' && (
              <span
                style={{
                  position: 'absolute',
                  top: 6,
                  right: 6,
                  width: 20,
                  height: 20,
                  borderRadius: '50%',
                  background: 'var(--sun-500)',
                  color: '#FFFFFF',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Check size={12} strokeWidth={3} />
              </span>
            )}
          </button>

          <button
            onClick={() => onSelectAvatar('mikmik')}
            style={{
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '10px 12px',
              borderRadius: 16,
              border: `2px solid ${selectedAvatar === 'mikmik' ? 'var(--sun-500)' : 'var(--sun-200)'}`,
              background: selectedAvatar === 'mikmik' ? 'var(--sun-100)' : '#FFFFFF',
              textAlign: 'left',
              transition: 'all 0.14s ease',
            }}
          >
            <img
              src="/mikmik-wave.webp"
              alt="MikMik"
              style={{ width: 42, height: 48, objectFit: 'contain', flexShrink: 0 }}
            />
            <div>
              <div className="font-display" style={{ fontWeight: 700, fontSize: '0.98rem', color: 'var(--ink-900)' }}>
                MikMik
              </div>
              <div style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--ink-500)' }}>
                Reviewer
              </div>
            </div>
            {selectedAvatar === 'mikmik' && (
              <span
                style={{
                  position: 'absolute',
                  top: 6,
                  right: 6,
                  width: 20,
                  height: 20,
                  borderRadius: '50%',
                  background: 'var(--sun-500)',
                  color: '#FFFFFF',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Check size={12} strokeWidth={3} />
              </span>
            )}
          </button>
        </div>

        <button className="btn-primary" onClick={onConfirm} style={{ width: '100%', padding: '13px 20px', fontSize: '1.05rem' }}>
          <Play size={18} fill="currentColor" />
          <span>Play as {selectedName}</span>
        </button>
      </div>
    </div>
  );
}
