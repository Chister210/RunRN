interface HeroMascotStageProps {
  compact?: boolean;
}

export function HeroMascotStage({ compact = false }: HeroMascotStageProps) {
  return (
    <div className={`hero-duo-stage ${compact ? 'is-compact' : ''}`}>
      <div className="hero-duo-sunburst" aria-hidden="true" />
      <div className="hero-duo-halo" aria-hidden="true" />
      <div className="hero-duo-podium" aria-hidden="true" />

      <div className="hero-duo-characters">
        <img
          src="/choco-wave.webp"
          alt="Choco"
          className="hero-mascot-left"
        />
        <img
          src="/mikmik-happy.webp"
          alt="MikMik"
          className="hero-mascot-right"
        />
      </div>
    </div>
  );
}
