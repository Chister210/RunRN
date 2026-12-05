import type { AvatarId } from '../types/game';

interface WavingSkylieProps {
  avatarId?: AvatarId;
  width?: number | string;
}

export function WavingSkylie({ avatarId = 'skylie', width = 160 }: WavingSkylieProps) {
  const isAia = avatarId === 'aia';
  const src = isAia ? '/aia-wave.webp' : '/skylie-wave.webp';
  const alt = isAia ? 'Aia waving hello' : 'Skylie waving hello';

  return (
    <div className="skylie-wave-wrap" style={{ width }}>
      <img src={src} alt={alt} className={isAia ? 'aia-wave-body' : 'skylie-wave-body'} />
      <img src={src} alt="" aria-hidden="true" className={isAia ? 'aia-wave-paw' : 'skylie-wave-paw'} />
    </div>
  );
}
