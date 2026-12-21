import Phaser from 'phaser';
import { StudyDashScene, type RunConfig } from './StudyDashScene';
import { ThreeRunnerWorld } from './ThreeRunnerWorld';

export interface StudyDashGameInstance {
  destroy: () => void;
}

/**
 * Boots the Three.js 3D Library & Review Hall world and mounts the transparent Phaser 3
 * game canvas directly above it.
 */
export function createStudyDashGame(container: HTMLElement, config: RunConfig): StudyDashGameInstance {
  const threeWorld = new ThreeRunnerWorld(container, config.settings.avatarId);

  const scene = new StudyDashScene();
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
