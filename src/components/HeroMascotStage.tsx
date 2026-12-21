interface HeroMascotStageProps {
  compact?: boolean;
}

export function HeroMascotStage({ compact = false }: HeroMascotStageProps) {
  const mascotHeight = compact ? 116 : 150;

  return (
    <div className={`hero-duo-stage ${compact ? 'is-compact' : ''}`}>
      {/* Soft sunlit radial glow & subtle rotating sunbeams */}
      <div className="hero-duo-sunburst" aria-hidden="true" />
      <div className="hero-duo-halo" aria-hidden="true" />

      {/* Curved warm golden podium */}
      <div className="hero-duo-podium" aria-hidden="true" />

      {/* Choco & MikMik standing together */}
      <div className="hero-duo-characters">
        <img
          src="/choco-wave.webp"
          alt="Choco"
          className="hero-mascot-left"
          style={{ height: mascotHeight }}
        />
        <img
          src="/mikmik-happy.webp"
          alt="MikMik"
          className="hero-mascot-right"
          style={{ height: mascotHeight }}
        />
      </div>
    </div>
  );
}
