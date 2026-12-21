import * as THREE from 'three';
import type { AvatarId } from '../types/game';

export const LANE_X = [-2.55, 0, 2.55] as const;

export type ObstacleKind = 'low' | 'tall' | 'overhead';
export type CollectibleKind = 'star' | 'heart' | 'shield';

export interface WorldObstacle {
  id: number;
  kind: ObstacleKind;
  lane: 0 | 1 | 2;
  z: number;
  hit: boolean;
  mesh: THREE.Group;
}

export interface WorldCollectible {
  id: number;
  kind: CollectibleKind;
  lane: 0 | 1 | 2;
  y: number;
  z: number;
  collected: boolean;
  mesh: THREE.Group;
}

export interface WorldQuizGate {
  id: number;
  z: number;
  resolved: boolean;
  group: THREE.Group;
}

export interface PlayerVisualState {
  x: number;
  y: number;
  targetX: number;
  isSliding: boolean;
  isJumping: boolean;
  hasShield: boolean;
  invulnTimer: number;
  speed: number;
}

export class ThreeRunnerWorld {
  public readonly canvas: HTMLCanvasElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;

  private readonly trackSegments: THREE.Group[] = [];
  private readonly arches: THREE.Group[] = [];
  private readonly floatingStars: THREE.Mesh[] = [];
  private readonly runnerGroup: THREE.Group;
  private readonly avatarSpritePlane: THREE.Mesh;
  private readonly avatarMaterial: THREE.MeshBasicMaterial;
  private readonly runTexture: THREE.Texture;
  private readonly jumpTexture: THREE.Texture;
  private readonly slideTexture: THREE.Texture;
  private readonly happyTexture: THREE.Texture;
  private readonly cryTexture: THREE.Texture;
  private readonly groundShadow: THREE.Mesh;
  private readonly shieldBubble: THREE.Mesh;
  private readonly jumpAspectRatio: number;
  private readonly slideAspectRatio: number;
  private readonly happyAspectRatio: number;
  private readonly cryAspectRatio: number;
  private currentPose: 'run' | 'jump' | 'slide' | 'happy' | 'cry' = 'run';
  private reactionTime = 0;

  private readonly dynamicRoot = new THREE.Group();
  private runCycle = 0;
  private trackScroll = 0;
  private baseCameraZ = 8.6;
  private reactionCameraZ = 5.8;

  constructor(container: HTMLElement, avatarId: AvatarId = 'choco') {
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;

    this.canvas = this.renderer.domElement;
    this.canvas.style.position = 'absolute';
    this.canvas.style.inset = '0';
    this.canvas.style.width = '100%';
    this.canvas.style.height = '100%';
    this.canvas.style.display = 'block';
    container.appendChild(this.canvas);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#FFFBEB');
    this.scene.fog = new THREE.Fog('#FEF3C7', 32, 98);

    this.camera = new THREE.PerspectiveCamera(58, width / height, 0.1, 140);
    this.applyResponsiveCamera(width, height);
    this.camera.position.set(0, 4.9, this.baseCameraZ);
    this.camera.lookAt(0, 1.4, -14);

    this.setupLights();
    this.buildLibraryHall();
    this.scene.add(this.dynamicRoot);

    const avatarParts = this.buildExactArtAvatar(avatarId);
    this.runnerGroup = avatarParts.root;
    this.avatarSpritePlane = avatarParts.spritePlane;
    this.avatarMaterial = avatarParts.spriteMat;
    this.runTexture = avatarParts.runTex;
    this.jumpTexture = avatarParts.jumpTex;
    this.slideTexture = avatarParts.slideTex;
    this.happyTexture = avatarParts.happyTex;
    this.cryTexture = avatarParts.cryTex;
    this.groundShadow = avatarParts.groundShadow;
    this.shieldBubble = avatarParts.shieldBubble;
    this.jumpAspectRatio = avatarParts.jumpAspectRatio;
    this.slideAspectRatio = avatarParts.slideAspectRatio;
    this.happyAspectRatio = avatarParts.happyAspectRatio;
    this.cryAspectRatio = avatarParts.cryAspectRatio;
    this.scene.add(this.runnerGroup);
    this.scene.add(this.groundShadow);
  }

  private setupLights(): void {
    const hemi = new THREE.HemisphereLight('#FFFDF5', '#FDE68A', 1.35);
    this.scene.add(hemi);

    const dir = new THREE.DirectionalLight('#FFFBEB', 1.18);
    dir.position.set(8, 18, 12);
    dir.castShadow = true;
    dir.shadow.mapSize.width = 1024;
    dir.shadow.mapSize.height = 1024;
    dir.shadow.camera.near = 2;
    dir.shadow.camera.far = 60;
    dir.shadow.camera.left = -12;
    dir.shadow.camera.right = 12;
    dir.shadow.camera.top = 15;
    dir.shadow.camera.bottom = -15;
    this.scene.add(dir);

    const warmFill = new THREE.PointLight('#FEF08A', 0.95, 40);
    warmFill.position.set(0, 6, -6);
    this.scene.add(warmFill);
  }

  private createChalkboardTexture(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 160;
    c.height = 96;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#1E3A2F';
    ctx.fillRect(0, 0, 160, 96);
    ctx.strokeStyle = '#D97706';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, 154, 90);
    // Warm chalk notes
    ctx.fillStyle = '#FEF08A';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('PHIL. LIT', 42, 32);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(22, 46, 116, 4);
    ctx.fillRect(22, 58, 92, 4);
    ctx.fillRect(22, 70, 104, 4);
    return new THREE.CanvasTexture(c);
  }

  private createPosterTexture(variant: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 160;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, 128, 160);
    ctx.fillStyle = variant === 0 ? '#FEF3C7' : '#FFFBEB';
    ctx.fillRect(8, 8, 112, 144);
    // Header bar
    ctx.fillStyle = variant === 0 ? '#F59E0B' : '#D97706';
    ctx.fillRect(14, 16, 100, 18);
    // Motif: Open Book or Golden Sun
    if (variant === 0) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(30, 50, 32, 38);
      ctx.fillRect(66, 50, 32, 38);
      ctx.strokeStyle = '#B45309';
      ctx.lineWidth = 3;
      ctx.strokeRect(30, 50, 32, 38);
      ctx.strokeRect(66, 50, 32, 38);
    } else {
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.arc(64, 70, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.arc(64, 70, 11, 0, Math.PI * 2);
      ctx.fill();
    }
    // Text lines
    ctx.fillStyle = '#78350F';
    ctx.fillRect(20, 108, 88, 6);
    ctx.fillRect(20, 120, 72, 6);
    ctx.fillRect(20, 132, 80, 6);
    return new THREE.CanvasTexture(c);
  }

  private createWallClockTexture(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, 128, 128);
    ctx.fillStyle = '#FFFDF5';
    ctx.beginPath();
    ctx.arc(64, 64, 58, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#B45309';
    ctx.stroke();
    ctx.fillStyle = '#78350F';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(64 + Math.cos(a) * 44, 64 + Math.sin(a) * 44, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#3B2314';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(64, 64);
    ctx.lineTo(64, 30);
    ctx.moveTo(64, 64);
    ctx.lineTo(90, 64);
    ctx.stroke();
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.arc(64, 64, 5, 0, Math.PI * 2);
    ctx.fill();
    return new THREE.CanvasTexture(c);
  }

  private buildLibraryHall(): void {
    // Sunny cream & butter-yellow polished library floor tiles
    const tileCanvas = document.createElement('canvas');
    tileCanvas.width = 256;
    tileCanvas.height = 256;
    const ctx = tileCanvas.getContext('2d')!;
    ctx.fillStyle = '#FFFDF5';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#FEF3C7';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillRect(128, 128, 128, 128);
    ctx.strokeStyle = '#FDE68A';
    ctx.lineWidth = 3;
    ctx.strokeRect(0, 0, 256, 256);

    const floorTex = new THREE.CanvasTexture(tileCanvas);
    floorTex.wrapS = THREE.RepeatWrapping;
    floorTex.wrapT = THREE.RepeatWrapping;
    floorTex.repeat.set(6, 4);

    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.24,
      metalness: 0.05,
    });

    const laneLineMat = new THREE.MeshBasicMaterial({ color: '#F59E0B' });
    const curbMat = new THREE.MeshStandardMaterial({ color: '#FDE68A', roughness: 0.38 });
    const wallUpperMat = new THREE.MeshStandardMaterial({ color: '#FFFDF5', roughness: 0.55 });
    const wallLowerMat = new THREE.MeshStandardMaterial({ color: '#FEF3C7', roughness: 0.5 });
    const oakWoodMat = new THREE.MeshStandardMaterial({ color: '#D99B52', roughness: 0.45 });
    const darkWoodMat = new THREE.MeshStandardMaterial({ color: '#A16207', roughness: 0.5 });
    const goldAccentMat = new THREE.MeshStandardMaterial({ color: '#FBBF24', roughness: 0.32 });
    const doorWoodMat = new THREE.MeshStandardMaterial({ color: '#E5B273', roughness: 0.45 });
    const doorFrameMat = new THREE.MeshStandardMaterial({ color: '#B45309', roughness: 0.4 });
    const glassMat = new THREE.MeshStandardMaterial({
      color: '#FEF9C3',
      emissive: '#FDE047',
      emissiveIntensity: 0.28,
      roughness: 0.15,
    });
    const brassMat = new THREE.MeshStandardMaterial({ color: '#F59E0B', metalness: 0.6, roughness: 0.28 });
    const potMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.3 });
    const leafMat = new THREE.MeshStandardMaterial({ color: '#56B55A', roughness: 0.55 });
    const leafDarkMat = new THREE.MeshStandardMaterial({ color: '#3F9A49', roughness: 0.6 });
    const boardFrameMat = new THREE.MeshStandardMaterial({ color: '#78350F', roughness: 0.45 });
    const boardScreenMat = new THREE.MeshBasicMaterial({ map: this.createChalkboardTexture() });
    const posterMatA = new THREE.MeshBasicMaterial({ map: this.createPosterTexture(0) });
    const posterMatB = new THREE.MeshBasicMaterial({ map: this.createPosterTexture(1) });
    const clockMat = new THREE.MeshBasicMaterial({ map: this.createWallClockTexture(), transparent: true });
    const benchCushionMat = new THREE.MeshStandardMaterial({ color: '#FBBF24', roughness: 0.5 });
    const sconceGlowMat = new THREE.MeshBasicMaterial({ color: '#FFFBEB' });
    const sunflowerPetalMat = new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.35 });
    const sunflowerCenterMat = new THREE.MeshStandardMaterial({ color: '#5C3415', roughness: 0.5 });

    const bookColors = ['#F59E0B', '#D97706', '#2563EB', '#10B981', '#DC2626', '#92400E'];
    const bookMats = bookColors.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.45 }));

    const segmentLen = 14;
    for (let i = 0; i < 9; i++) {
      const seg = new THREE.Group();
      seg.position.z = 12 - i * segmentLen;

      // Sunlit library floor
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(9.6, segmentLen), floorMat);
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true;
      seg.add(floor);

      // Golden-amber lane dividers
      for (const dividerX of [-1.275, 1.275]) {
        const line = new THREE.Mesh(new THREE.PlaneGeometry(0.12, segmentLen), laneLineMat);
        line.rotation.x = -Math.PI / 2;
        line.position.set(dividerX, 0.015, 0);
        seg.add(line);
      }

      // Left & right library walls
      for (const side of [-1, 1]) {
        const curb = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.36, segmentLen), curbMat);
        curb.position.set(side * 4.65, 0.18, 0);
        curb.receiveShadow = true;
        seg.add(curb);

        const lowerWall = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.75, segmentLen), wallLowerMat);
        lowerWall.position.set(side * 5.2, 0.9, 0);
        seg.add(lowerWall);

        const upperWall = new THREE.Mesh(new THREE.BoxGeometry(0.6, 3.65, segmentLen), wallUpperMat);
        upperWall.position.set(side * 5.2, 3.6, 0);
        seg.add(upperWall);

        const woodTrim = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, segmentLen), oakWoodMat);
        woodTrim.position.set(side * 4.86, 1.55, 0);
        seg.add(woodTrim);

        const goldStripe = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, segmentLen), goldAccentMat);
        goldStripe.position.set(side * 4.89, 1.78, 0);
        seg.add(goldStripe);

        if ((i + (side > 0 ? 1 : 0)) % 2 === 0) {
          // Lecture room door + clock + bookshelf + study bench
          const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.15, 2.3), doorFrameMat);
          doorFrame.position.set(side * 4.88, 1.6, 0);
          const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(0.1, 3.0, 2.05), doorWoodMat);
          doorPanel.position.set(side * 4.86, 1.55, 0);
          const doorGlass = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.15, 0.52), glassMat);
          doorGlass.position.set(side * 4.83, 2.25, 0.35);
          const handle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.28), brassMat);
          handle.position.set(side * 4.78, 1.45, -0.72);
          const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.52), goldAccentMat);
          plaque.position.set(side * 4.85, 2.55, -1.55);

          const wallClock = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.68), clockMat);
          wallClock.position.set(side * 4.82, 3.85, 0);
          wallClock.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;

          // Cozy yellow library bench
          const seat = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 1.15), benchCushionMat);
          seat.position.set(side * 4.35, 0.72, -3.5);
          const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.56, 1.15), oakWoodMat);
          backrest.position.set(side * 4.6, 1.02, -3.5);
          seg.add(doorFrame, doorPanel, doorGlass, handle, plaque, wallClock, seat, backrest);
        } else {
          // Sunlit library window + warm sconces
          const winFrame = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.75, 4.4), doorFrameMat);
          winFrame.position.set(side * 4.88, 3.35, 0);
          const winGlass = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.52, 4.12), glassMat);
          winGlass.position.set(side * 4.85, 3.35, 0);
          const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.55, 0.12), doorFrameMat);
          mullion.position.set(side * 4.83, 3.35, 0);
          const sconceA = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.62, 0.14), sconceGlowMat);
          sconceA.position.set(side * 4.82, 3.35, 2.55);
          const sconceB = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.62, 0.14), sconceGlowMat);
          sconceB.position.set(side * 4.82, 3.35, -2.55);
          seg.add(winFrame, winGlass, mullion, sconceA, sconceB);

          // Low wooden bookshelf packed with colorful review books
          const shelfBox = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.35, 2.6), darkWoodMat);
          shelfBox.position.set(side * 4.55, 0.9, 0);
          seg.add(shelfBox);
          for (let b = 0; b < 6; b++) {
            const book = new THREE.Mesh(
              new THREE.BoxGeometry(0.32, 0.42, 0.28),
              bookMats[(i + b) % bookMats.length]
            );
            book.position.set(side * 4.46, 1.78, -0.95 + b * 0.38);
            seg.add(book);
          }

          // Mini Review Chalkboard
          const boardBox = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.78, 1.2), boardFrameMat);
          boardBox.position.set(side * 4.82, 2.35, -3.9);
          const boardScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 0.64), boardScreenMat);
          boardScreen.position.set(side * 4.74, 2.35, -3.9);
          boardScreen.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
          seg.add(boardBox, boardScreen);

          // Framed Philippine Literature Poster
          const posterFrame = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.28, 1.02), doorFrameMat);
          posterFrame.position.set(side * 4.85, 2.55, 3.8);
          const posterFace = new THREE.Mesh(
            new THREE.PlaneGeometry(0.92, 1.16),
            i % 2 === 0 ? posterMatA : posterMatB
          );
          posterFace.position.set(side * 4.79, 2.55, 3.8);
          posterFace.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
          seg.add(posterFrame, posterFace);
        }

        // Potted plant vs. little side table with sunny sunflower vase
        if (i % 2 === 0) {
          const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.42, 10), potMat);
          pot.position.set(side * 4.3, 0.56, 4.4);
          const bush1 = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 10), leafMat);
          bush1.position.set(side * 4.3, 0.98, 4.4);
          const bush2 = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), leafDarkMat);
          bush2.position.set(side * 4.18, 1.18, 4.32);
          seg.add(pot, bush1, bush2);
        } else {
          const stand = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.62, 0.55), oakWoodMat);
          stand.position.set(side * 4.32, 0.66, 4.8);
          const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.28, 10), potMat);
          vase.position.set(side * 4.32, 1.1, 4.8);
          const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 10), sunflowerPetalMat);
          bloom.position.set(side * 4.32, 1.34, 4.8);
          const center = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), sunflowerCenterMat);
          center.position.set(side * 4.18, 1.36, 4.8);
          seg.add(stand, vase, bloom, center);
        }
      }

      this.scene.add(seg);
      this.trackSegments.push(seg);
    }

    // High sunlit library ceiling arches with golden-amber trim
    const archMat = new THREE.MeshStandardMaterial({ color: '#FFFDF5', roughness: 0.32 });
    const archTrimMat = new THREE.MeshStandardMaterial({ color: '#FBBF24', roughness: 0.35 });
    const ledLightMat = new THREE.MeshBasicMaterial({ color: '#FFFBEB' });

    for (let i = 0; i < 6; i++) {
      const arch = new THREE.Group();
      arch.position.z = -i * 18;

      const topBar = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.52, 0.72), archMat);
      topBar.position.set(0, 6.25, 0);
      arch.add(topBar);

      const trimBar = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.12, 0.78), archTrimMat);
      trimBar.position.set(0, 5.96, 0);
      arch.add(trimBar);

      const led = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.08, 0.46), ledLightMat);
      led.position.set(0, 5.88, 0);
      arch.add(led);

      this.scene.add(arch);
      this.arches.push(arch);
    }

    // Subtle floating golden stars high near the ceiling
    const starGeo = this.createStarGeometry(0.22);
    const starMat = new THREE.MeshStandardMaterial({
      color: '#FDE047',
      emissive: '#F59E0B',
      emissiveIntensity: 0.35,
      roughness: 0.2,
    });
    for (let i = 0; i < 8; i++) {
      const s = new THREE.Mesh(starGeo, starMat);
      s.position.set(
        (Math.random() - 0.5) * 11,
        6.1 + Math.random() * 2.5,
        -8 - Math.random() * 72
      );
      this.scene.add(s);
      this.floatingStars.push(s);
    }
  }

  private createStarGeometry(outerR = 0.35): THREE.ExtrudeGeometry {
    const shape = new THREE.Shape();
    const innerR = outerR * 0.46;
    const spikes = 5;
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const angle = (i * Math.PI) / spikes - Math.PI / 2;
      const x = Math.cos(angle) * r;
      const y = Math.sin(angle) * r;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: outerR * 0.32,
      bevelEnabled: true,
      bevelThickness: outerR * 0.1,
      bevelSize: outerR * 0.08,
      bevelSegments: 2,
    });
    geo.center();
    return geo;
  }

  private createHeartGeometry(scale = 0.25): THREE.ExtrudeGeometry {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.bezierCurveTo(0, -0.3 * scale, -0.6 * scale, -0.3 * scale, -0.6 * scale, 0.1 * scale);
    shape.bezierCurveTo(-0.6 * scale, 0.55 * scale, 0, 0.75 * scale, 0, 1.05 * scale);
    shape.bezierCurveTo(0, 0.75 * scale, 0.6 * scale, 0.55 * scale, 0.6 * scale, 0.1 * scale);
    shape.bezierCurveTo(0.6 * scale, -0.3 * scale, 0, -0.3 * scale, 0, 0);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.16 * scale,
      bevelEnabled: true,
      bevelThickness: 0.06 * scale,
      bevelSize: 0.05 * scale,
      bevelSegments: 2,
    });
    geo.center();
    return geo;
  }

  private buildExactArtAvatar(avatarId: AvatarId) {
    const root = new THREE.Group();
    root.position.set(0, 0, 0);

    const isMikMik = avatarId === 'mikmik';
    const prefix = isMikMik ? 'mikmik' : 'choco';
    // Measured cropped PNG dimensions
    const runAspect = isMikMik ? 399 / 640 : 393 / 640;
    const jumpAspect = isMikMik ? 459 / 640 : 492 / 640;
    const slideAspect = isMikMik ? 405 / 640 : 541 / 533;
    const happyAspect = isMikMik ? 543 / 640 : 519 / 640;
    const cryAspect = isMikMik ? 419 / 640 : 368 / 640;
    const spriteHeight = 2.5;
    const spriteWidth = spriteHeight * runAspect;

    const loader = new THREE.TextureLoader();
    const loadTex = (url: string, fallback?: THREE.Texture) => {
      const tex = loader.load(
        url,
        undefined,
        undefined,
        () => {
          if (fallback && this.avatarMaterial.map === tex) {
            this.avatarMaterial.map = fallback;
            this.avatarMaterial.needsUpdate = true;
          }
        }
      );
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      return tex;
    };

    const runTex = loadTex(`/${prefix}-run-back.webp`);
    const jumpTex = loadTex(`/${prefix}-jump-back.webp`, runTex);
    const slideTex = loadTex(`/${prefix}-slide-back.webp`, runTex);
    const happyTex = loadTex(`/${prefix}-happy.webp`, runTex);
    const cryTex = loadTex(`/${prefix}-cry.webp`, runTex);

    const spriteMat = new THREE.MeshBasicMaterial({
      map: runTex,
      transparent: true,
      alphaTest: 0.08,
      opacity: 1,
      side: THREE.DoubleSide,
    });

    const spriteGeo = new THREE.PlaneGeometry(spriteWidth, spriteHeight);
    spriteGeo.translate(0, spriteHeight * 0.5, 0);

    const spritePlane = new THREE.Mesh(spriteGeo, spriteMat);
    spritePlane.position.set(0, 0.04, 0);
    spritePlane.renderOrder = 5;
    root.add(spritePlane);

    // Warm grounded shadow circle on the floor
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 128;
    shadowCanvas.height = 128;
    const sctx = shadowCanvas.getContext('2d')!;
    const grad = sctx.createRadialGradient(64, 64, 8, 64, 64, 58);
    grad.addColorStop(0, 'rgba(120, 53, 15, 0.34)');
    grad.addColorStop(0.65, 'rgba(120, 53, 15, 0.14)');
    grad.addColorStop(1, 'rgba(120, 53, 15, 0)');
    sctx.fillStyle = grad;
    sctx.fillRect(0, 0, 128, 128);

    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    const groundShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.85, 1.35),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
      })
    );
    groundShadow.rotation.x = -Math.PI / 2;
    groundShadow.position.set(0, 0.025, 0);
    groundShadow.renderOrder = 1;

    // Translucent golden Focus Shield bubble
    const shieldBubble = new THREE.Mesh(
      new THREE.SphereGeometry(1.42, 24, 24),
      new THREE.MeshStandardMaterial({
        color: '#FDE047',
        emissive: '#F59E0B',
        emissiveIntensity: 0.45,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
        roughness: 0.1,
      })
    );
    shieldBubble.position.y = 1.24;
    shieldBubble.renderOrder = 10;
    shieldBubble.visible = false;
    root.add(shieldBubble);

    return {
      root,
      spritePlane,
      spriteMat,
      runTex,
      jumpTex,
      slideTex,
      happyTex,
      cryTex,
      groundShadow,
      shieldBubble,
      jumpAspectRatio: jumpAspect / runAspect,
      slideAspectRatio: slideAspect / runAspect,
      happyAspectRatio: happyAspect / runAspect,
      cryAspectRatio: cryAspect / runAspect,
    };
  }

  public createObstacleMesh(kind: ObstacleKind, lane: 0 | 1 | 2, z: number): THREE.Group {
    const group = new THREE.Group();
    group.position.set(LANE_X[lane], 0, z);

    const amberMat = new THREE.MeshStandardMaterial({ color: '#F59E0B', roughness: 0.32 });
    const brightYellowMat = new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.35 });
    const oakMat = new THREE.MeshStandardMaterial({ color: '#B45309', roughness: 0.45 });
    const creamMat = new THREE.MeshStandardMaterial({ color: '#FFFBEB', roughness: 0.25 });
    const brassMat = new THREE.MeshStandardMaterial({ color: '#D97706', metalness: 0.5, roughness: 0.25 });
    const bookRedMat = new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.4 });
    const bookBlueMat = new THREE.MeshStandardMaterial({ color: '#2563EB', roughness: 0.4 });

    if (kind === 'low') {
      // Low sunny-yellow study caution barrier (JUMP OVER!)
      const bar = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.52, 0.45), amberMat);
      bar.position.y = 0.62;
      bar.castShadow = true;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.16, 0.48), creamMat);
      stripe.position.y = 0.62;
      const legL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.45, 0.38), oakMat);
      legL.position.set(-0.72, 0.22, 0);
      const legR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.45, 0.38), oakMat);
      legR.position.set(0.72, 0.22, 0);
      group.add(bar, stripe, legL, legR);
    } else if (kind === 'tall') {
      // Rolling wooden library book cart stacked with colorful review books (DODGE LEFT/RIGHT!)
      const cartBody = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.25, 2.25), oakMat);
      cartBody.position.y = 0.8;
      cartBody.castShadow = true;
      const topShelf = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.22, 2.35), brightYellowMat);
      topShelf.position.y = 1.52;
      topShelf.castShadow = true;
      // Stacks of books on top of the cart
      const stack1 = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.52, 0.85), bookRedMat);
      stack1.position.set(-0.42, 1.88, 0.2);
      const stack2 = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.68, 0.78), bookBlueMat);
      stack2.position.set(0.42, 1.96, -0.2);
      const stack3 = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.36, 0.72), amberMat);
      stack3.position.set(-0.42, 2.32, 0.2);
      const handleBar = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.12, 0.12), brassMat);
      handleBar.position.set(0, 1.95, 1.12);
      group.add(cartBody, topShelf, stack1, stack2, stack3, handleBar);
    } else {
      // Overhead hanging golden review banner (SLIDE UNDER!)
      const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 3.0, 10), brassMat);
      postL.position.set(-0.98, 1.5, 0);
      const postR = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 3.0, 10), brassMat);
      postR.position.set(0.98, 1.5, 0);
      const board = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.15, 0.35), amberMat);
      board.position.set(0, 2.25, 0);
      board.castShadow = true;
      const trim = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.18, 0.38), creamMat);
      trim.position.set(0, 1.72, 0);
      group.add(postL, postR, board, trim);
    }

    this.dynamicRoot.add(group);
    return group;
  }

  public createCollectibleMesh(kind: CollectibleKind, lane: 0 | 1 | 2, y: number, z: number): THREE.Group {
    const group = new THREE.Group();
    group.position.set(LANE_X[lane], y, z);

    if (kind === 'star') {
      const star = new THREE.Mesh(
        this.createStarGeometry(0.42),
        new THREE.MeshStandardMaterial({
          color: '#FDE047',
          emissive: '#F59E0B',
          emissiveIntensity: 0.45,
          roughness: 0.18,
          metalness: 0.3,
        })
      );
      group.add(star);
    } else if (kind === 'heart') {
      const heart = new THREE.Mesh(
        this.createHeartGeometry(0.45),
        new THREE.MeshStandardMaterial({
          color: '#EF4444',
          emissive: '#DC2626',
          emissiveIntensity: 0.35,
          roughness: 0.15,
        })
      );
      heart.rotation.z = Math.PI;
      group.add(heart);
    } else {
      // Golden Focus Shield halo badge
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.4, 0.1, 12, 24),
        new THREE.MeshStandardMaterial({
          color: '#FDE047',
          emissive: '#F59E0B',
          emissiveIntensity: 0.5,
          roughness: 0.2,
          metalness: 0.45,
        })
      );
      const core = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.24),
        new THREE.MeshStandardMaterial({ color: '#FFFBEB', emissive: '#FBBF24', emissiveIntensity: 0.5 })
      );
      group.add(ring, core);
    }

    this.dynamicRoot.add(group);
    return group;
  }

  public createQuizGateMesh(z: number): THREE.Group {
    const group = new THREE.Group();
    group.position.set(0, 0, z);

    const laneColors = ['#F59E0B', '#D97706', '#EAB308'];
    const labels = ['A', 'B', 'C'];

    for (let lane = 0; lane < 3; lane++) {
      const x = LANE_X[lane];
      const gate = new THREE.Group();
      gate.position.x = x;

      const pillarMat = new THREE.MeshStandardMaterial({
        color: '#FFFDF5',
        roughness: 0.25,
      });
      const glowMat = new THREE.MeshStandardMaterial({
        color: laneColors[lane],
        emissive: laneColors[lane],
        emissiveIntensity: 0.42,
        transparent: true,
        opacity: 0.36,
      });

      const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.3, 0.28), pillarMat);
      leftPillar.position.set(-1.08, 1.65, 0);
      const rightPillar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.3, 0.28), pillarMat);
      rightPillar.position.set(1.08, 1.65, 0);
      const topBeam = new THREE.Mesh(
        new THREE.BoxGeometry(2.38, 0.38, 0.34),
        new THREE.MeshStandardMaterial({
          color: laneColors[lane],
          emissive: laneColors[lane],
          emissiveIntensity: 0.3,
          roughness: 0.2,
        })
      );
      topBeam.position.set(0, 3.35, 0);

      const sheet = new THREE.Mesh(new THREE.PlaneGeometry(1.95, 3.1), glowMat);
      sheet.position.set(0, 1.55, 0);

      const badgeTex = this.createBadgeTexture(labels[lane], '#B45309');
      const badge = new THREE.Mesh(
        new THREE.PlaneGeometry(0.95, 0.95),
        new THREE.MeshBasicMaterial({ map: badgeTex, transparent: true })
      );
      badge.position.set(0, 2.5, 0.18);

      gate.add(leftPillar, rightPillar, topBeam, sheet, badge);
      group.add(gate);
    }

    this.dynamicRoot.add(group);
    return group;
  }

  private createBadgeTexture(letter: string, bgColor: string): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, 128, 128);
    ctx.fillStyle = '#FFFDF5';
    ctx.beginPath();
    ctx.arc(64, 64, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = bgColor;
    ctx.stroke();
    ctx.fillStyle = bgColor;
    ctx.font = 'bold 64px Fredoka, Nunito, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(letter, 64, 68);
    return new THREE.CanvasTexture(c);
  }

  public removeObject(obj: THREE.Object3D): void {
    this.dynamicRoot.remove(obj);
  }

  public clearDynamic(): void {
    while (this.dynamicRoot.children.length > 0) {
      this.dynamicRoot.remove(this.dynamicRoot.children[0]);
    }
  }

  public update(dt: number, player: PlayerVisualState, collectibles: WorldCollectible[]): void {
    const scrollDelta = player.speed * dt;
    this.trackScroll += scrollDelta;

    const segmentLen = 14;
    const totalLen = segmentLen * this.trackSegments.length;
    for (const seg of this.trackSegments) {
      seg.position.z += scrollDelta;
      if (seg.position.z > 22) {
        seg.position.z -= totalLen;
      }
    }

    const archTotal = 18 * this.arches.length;
    for (const arch of this.arches) {
      arch.position.z += scrollDelta;
      if (arch.position.z > 14) {
        arch.position.z -= archTotal;
      }
    }

    // Float background golden stars
    for (let i = 0; i < this.floatingStars.length; i++) {
      const s = this.floatingStars[i];
      s.position.z += scrollDelta * 0.45;
      s.rotation.y += dt * 1.4;
      s.position.y += Math.sin(this.trackScroll * 0.15 + i) * dt * 0.4;
      if (s.position.z > 12) {
        s.position.z = -72 - Math.random() * 14;
      }
    }

    for (const col of collectibles) {
      if (col.collected) continue;
      col.mesh.rotation.y += dt * 2.8;
      col.mesh.position.y = col.y + Math.sin(this.trackScroll * 0.35 + col.id) * 0.14;
    }

    this.reactionTime = 0;
    this.avatarMaterial.color.set('#FFFFFF');
    this.runCycle += dt * (player.speed * 0.62);
    this.runnerGroup.position.x = player.x;
    this.runnerGroup.position.y = player.y;
    this.runnerGroup.visible = true;

    this.groundShadow.position.x = player.x;
    const shadowScale = Math.max(0.42, 1 - player.y * 0.16);
    this.groundShadow.scale.set(shadowScale, shadowScale, 1);

    const dx = player.targetX - player.x;
    const bankTilt = THREE.MathUtils.clamp(-dx * 0.14, -0.26, 0.26);
    this.runnerGroup.rotation.y = THREE.MathUtils.clamp(dx * 0.1, -0.2, 0.2);

    const nextPose: 'run' | 'jump' | 'slide' = player.isSliding
      ? 'slide'
      : player.isJumping
        ? 'jump'
        : 'run';
    if (nextPose !== this.currentPose) {
      this.currentPose = nextPose;
      const targetTex =
        nextPose === 'jump' && this.jumpTexture.image
          ? this.jumpTexture
          : nextPose === 'slide' && this.slideTexture.image
            ? this.slideTexture
            : this.runTexture;
      if (this.avatarMaterial.map !== targetTex) {
        this.avatarMaterial.map = targetTex;
        this.avatarMaterial.needsUpdate = true;
      }
    }

    if (player.isSliding) {
      const slideH = 0.72;
      this.avatarSpritePlane.scale.set(this.slideAspectRatio * slideH, slideH, 1);
      this.avatarSpritePlane.rotation.z = bankTilt;
      this.runnerGroup.position.y = player.y;
    } else if (player.isJumping) {
      const jumpH = 1.04;
      this.avatarSpritePlane.scale.set(this.jumpAspectRatio * jumpH, jumpH, 1);
      this.avatarSpritePlane.rotation.z = bankTilt + Math.sin(this.runCycle * 0.7) * 0.06;
    } else {
      const stepIndex = Math.floor(this.runCycle / Math.PI);
      const strideDir = stepIndex % 2 === 0 ? 1 : -1;
      const stepPhase = Math.abs(Math.sin(this.runCycle));
      const waddle = Math.sin(this.runCycle) * 0.075;
      const squashY = 0.95 + stepPhase * 0.1;
      const squashX = 1.04 - stepPhase * 0.06;
      this.avatarSpritePlane.scale.set(strideDir * squashX, squashY, 1);
      this.avatarSpritePlane.rotation.z = bankTilt + waddle;
      this.runnerGroup.position.y = player.y + stepPhase * 0.22;
    }

    this.shieldBubble.visible = player.hasShield;
    if (player.hasShield) {
      const s = 1 + Math.sin(this.runCycle * 0.5) * 0.04;
      this.shieldBubble.scale.set(s, s, s);
    }

    if (player.invulnTimer > 0) {
      this.avatarMaterial.opacity = 0.76 + Math.sin(player.invulnTimer * 10) * 0.2;
    } else {
      this.avatarMaterial.opacity = 1;
    }

    this.camera.position.x = THREE.MathUtils.lerp(this.camera.position.x, player.x * 0.42, Math.min(1, dt * 7));
    this.camera.position.y = THREE.MathUtils.lerp(this.camera.position.y, 4.85 + player.y * 0.28, Math.min(1, dt * 6));
    this.camera.position.z = THREE.MathUtils.lerp(this.camera.position.z, this.baseCameraZ, Math.min(1, dt * 6));
    this.camera.lookAt(player.x * 0.25, 1.5 + player.y * 0.2, -14);
  }

  public updateReaction(dt: number, reaction: 'happy' | 'sad'): void {
    this.reactionTime += dt;
    this.runnerGroup.visible = true;
    this.avatarMaterial.opacity = 1;

    const targetPose = reaction === 'happy' ? 'happy' : 'cry';
    const targetTex = reaction === 'happy' ? this.happyTexture : this.cryTexture;
    const aspectRatio = reaction === 'happy' ? this.happyAspectRatio : this.cryAspectRatio;

    const turnDur = 0.22;
    const t = Math.min(1, this.reactionTime / turnDur);
    let turnScaleX = 1;
    if (t < 0.5) {
      turnScaleX = Math.max(0.22, 1 - t * 1.56);
      this.runnerGroup.rotation.y = t * 0.6;
    } else {
      if (this.currentPose !== targetPose) {
        this.currentPose = targetPose;
        this.avatarMaterial.map = targetTex;
        this.avatarMaterial.needsUpdate = true;
      }
      turnScaleX = Math.max(0.22, 0.22 + (t - 0.5) * 1.56);
      this.runnerGroup.rotation.y = (1 - t) * -0.6;
    }

    if (reaction === 'happy') {
      this.avatarMaterial.color.set('#FFFFFF');
      const hop = Math.abs(Math.sin(this.reactionTime * 7.6));
      const h = 1.0 + hop * 0.1;
      this.avatarSpritePlane.scale.set(aspectRatio * turnScaleX * (1.03 - hop * 0.04), h, 1);
      this.avatarSpritePlane.rotation.z = Math.sin(this.reactionTime * 7.6) * 0.09;
      this.runnerGroup.position.y = hop * 0.48;
    } else {
      this.avatarMaterial.color.set('#FFFFFF');
      const shiver = Math.sin(this.reactionTime * 16) * 0.025;
      const droop = Math.sin(this.reactionTime * 3.4);
      this.avatarSpritePlane.scale.set(aspectRatio * turnScaleX * 0.98, 0.93 + droop * 0.02, 1);
      this.avatarSpritePlane.rotation.z = -0.05 + shiver;
      this.runnerGroup.position.y = 0;
    }

    const px = this.runnerGroup.position.x;
    this.camera.position.x = THREE.MathUtils.lerp(this.camera.position.x, px * 0.72, Math.min(1, dt * 6));
    this.camera.position.y = THREE.MathUtils.lerp(this.camera.position.y, 3.3, Math.min(1, dt * 6));
    this.camera.position.z = THREE.MathUtils.lerp(this.camera.position.z, this.reactionCameraZ, Math.min(1, dt * 6));
    this.camera.lookAt(px * 0.85, 1.35 + this.runnerGroup.position.y * 0.3, 0);

    this.groundShadow.position.x = px;
    const shadowScale = Math.max(0.5, 1 - this.runnerGroup.position.y * 0.25);
    this.groundShadow.scale.set(shadowScale, shadowScale, 1);
  }

  public render(): void {
    this.renderer.render(this.scene, this.camera);
  }

  private applyResponsiveCamera(width: number, height: number): void {
    const aspect = width / Math.max(1, height);
    this.camera.aspect = aspect;
    if (aspect < 0.85) {
      // Portrait phone: widen vertical FOV & pull camera back so all 3 lanes (A/B/C) stay fully visible
      const t = THREE.MathUtils.clamp((0.85 - aspect) / 0.42, 0, 1);
      this.camera.fov = THREE.MathUtils.lerp(58, 78, t);
      this.baseCameraZ = THREE.MathUtils.lerp(8.6, 10.6, t);
      this.reactionCameraZ = THREE.MathUtils.lerp(5.8, 7.2, t);
    } else {
      this.camera.fov = 58;
      this.baseCameraZ = 8.6;
      this.reactionCameraZ = 5.8;
    }
    this.camera.updateProjectionMatrix();
  }

  public resize(width: number, height: number): void {
    if (width <= 0 || height <= 0) return;
    this.applyResponsiveCamera(width, height);
    this.renderer.setSize(width, height);
  }

  public destroy(): void {
    this.clearDynamic();
    this.renderer.dispose();
    if (this.canvas.parentElement) {
      this.canvas.parentElement.removeChild(this.canvas);
    }
  }
}
