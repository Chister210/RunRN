import { useEffect, useRef } from 'react';
import { createStudyDashGame } from '../game/createPhaserGame';
import type { RunConfig } from '../game/StudyDashScene';

interface GameCanvasProps {
  config: RunConfig;
}

export function GameCanvas({ config }: GameCanvasProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const instance = createStudyDashGame(host, config);
    return () => {
      instance.destroy();
    };
    // Mount once per run session
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <div ref={hostRef} className="game-canvas-host" />;
}
