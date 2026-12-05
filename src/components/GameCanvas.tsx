import { useEffect, useRef } from 'react';
import { createRunRNGame } from '../game/createPhaserGame';
import type { RunConfig } from '../game/RunRNScene';

interface GameCanvasProps {
  config: RunConfig;
}

export function GameCanvas({ config }: GameCanvasProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const instance = createRunRNGame(host, config);
    return () => {
      instance.destroy();
    };
    // Mount once per run session
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <div ref={hostRef} className="game-canvas-host" />;
}
