import Phaser from 'phaser';
import { RunRNScene, type RunConfig } from './RunRNScene';
import { ThreeRunnerWorld } from './ThreeRunnerWorld';

export interface RunRNGameInstance {
  destroy: () => void;
}

/**
 * Boots the Three.js 3D runner world and mounts the transparent Phaser 3 game canvas
 * directly above it. Phaser 3 drives the game loop, input, collisions, and 2D VFX while
 * Three.js renders the 3D Subway Surfers hospital corridor.
 */
export function createRunRNGame(container: HTMLElement, config: RunConfig): RunRNGameInstance {
  // 1. Mount Three.js WebGL 3D world canvas inside container
  const threeWorld = new ThreeRunnerWorld(container, config.settings.avatarId);

  // 2. Create Phaser 3 Scene and attach Three.js world
  const scene = new RunRNScene();
  scene.attachWorld(threeWorld, config);

  const phaserHost = document.createElement('div');
  phaserHost.style.position = 'absolute';
  phaserHost.style.inset = '0';
  phaserHost.style.width = '100%';
  phaserHost.style.height = '100%';
  container.appendChild(phaserHost);

  const phaserGame = new Phaser.Game({
    type: Phaser.CANVAS,
    parent: phaserHost,
    width: container.clientWidth || window.innerWidth,
    height: container.clientHeight || window.innerHeight,
    transparent: true,
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    scene: [scene],
  });

  const onResize = () => {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    threeWorld.resize(w, h);
    phaserGame.scale.resize(w, h);
  };
  window.addEventListener('resize', onResize);

  return {
    destroy: () => {
      window.removeEventListener('resize', onResize);
      phaserGame.destroy(true);
      threeWorld.destroy();
      if (phaserHost.parentElement) {
        phaserHost.parentElement.removeChild(phaserHost);
      }
    },
  };
}
