import type { AvatarId } from '../types/game';

export type MascotMood = 'wave' | 'happy' | 'cry';

interface WavingMascotProps {
  avatarId?: AvatarId;
  mood?: MascotMood;
  width?: number | string;
}

export function WavingMascot({ avatarId = 'choco', mood = 'wave', width = 160 }: WavingMascotProps) {
  const isMikMik = avatarId === 'mikmik';
  const prefix = isMikMik ? 'mikmik' : 'choco';
  const name = isMikMik ? 'MikMik' : 'Choco';
  const src = `/${prefix}-${mood}.webp`;
  const alt =
    mood === 'happy'
      ? `${name} celebrating happily`
      : mood === 'cry'
        ? `${name} crying sadly`
        : `${name} waving hello`;

  const wrapClass =
    mood === 'happy'
      ? 'mascot-wave-wrap mascot-mood-happy'
      : mood === 'cry'
        ? 'mascot-wave-wrap mascot-mood-cry'
        : 'mascot-wave-wrap';

  return (
    <div className={wrapClass} style={{ width }}>
      <img src={src} alt={alt} className={mood === 'wave' ? 'mascot-wave-img' : 'mascot-react-img'} />
    </div>
  );
}
