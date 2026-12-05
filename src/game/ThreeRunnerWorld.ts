import * as THREE from 'three';
import type { AvatarId } from '../types/game';

export const LANE_X = [-2.55, 0, 2.55] as const;

export type ObstacleKind = 'low' | 'tall' | 'overhead';
export type CollectibleKind = 'pill' | 'heart' | 'shield';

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
  private readonly floatingHearts: THREE.Mesh[] = [];
  private readonly nurseGroup: THREE.Group;
  private readonly avatarSpritePlane: THREE.Mesh;
  private readonly avatarMaterial: THREE.MeshBasicMaterial;
  private readonly runTexture: THREE.Texture;
  private readonly jumpTexture: THREE.Texture;
  private readonly slideTexture: THREE.Texture;
  private readonly frontTexture: THREE.Texture;
  private readonly groundShadow: THREE.Mesh;
  private readonly shieldBubble: THREE.Mesh;
  private readonly jumpAspectRatio: number;
  private readonly slideAspectRatio: number;
  private readonly frontAspectRatio: number;
  private currentPose: 'run' | 'jump' | 'slide' | 'front' = 'run';
  private reactionTime = 0;

  private readonly dynamicRoot = new THREE.Group();
  private runCycle = 0;
  private trackScroll = 0;

  constructor(container: HTMLElement, avatarId: AvatarId = 'skylie') {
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
    this.scene.background = new THREE.Color('#F2F7FB');
    this.scene.fog = new THREE.Fog('#F2F7FB', 32, 98);

    this.camera = new THREE.PerspectiveCamera(58, width / height, 0.1, 140);
    this.camera.position.set(0, 4.9, 8.6);
    this.camera.lookAt(0, 1.4, -14);

    this.setupLights();
    this.buildCorridor();
    this.scene.add(this.dynamicRoot);

    const avatarParts = this.buildExactArtAvatar(avatarId);
    this.nurseGroup = avatarParts.root;
    this.avatarSpritePlane = avatarParts.spritePlane;
    this.avatarMaterial = avatarParts.spriteMat;
    this.runTexture = avatarParts.runTex;
    this.jumpTexture = avatarParts.jumpTex;
    this.slideTexture = avatarParts.slideTex;
    this.frontTexture = avatarParts.frontTex;
    this.groundShadow = avatarParts.groundShadow;
    this.shieldBubble = avatarParts.shieldBubble;
    this.jumpAspectRatio = avatarParts.jumpAspectRatio;
    this.slideAspectRatio = avatarParts.slideAspectRatio;
    this.frontAspectRatio = avatarParts.frontAspectRatio;
    this.scene.add(this.nurseGroup);
    this.scene.add(this.groundShadow);
  }

  private setupLights(): void {
    const hemi = new THREE.HemisphereLight('#FFFFFF', '#D8E6F2', 1.3);
    this.scene.add(hemi);

    const dir = new THREE.DirectionalLight('#FFFDF9', 1.15);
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

    const softFill = new THREE.PointLight('#E6F4FF', 0.9, 38);
    softFill.position.set(0, 6, -6);
    this.scene.add(softFill);
  }

  private createEcgMonitorTexture(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 80;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#142634';
    ctx.fillRect(0, 0, 128, 80);
    // Subtle grid
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
    ctx.lineWidth = 1;
    for (let x = 0; x < 128; x += 16) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 80); ctx.stroke();
    }
    // Glowing green ECG heartbeat line
    ctx.strokeStyle = '#34D399';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(4, 46);
    ctx.lineTo(28, 46);
    ctx.lineTo(36, 36);
    ctx.lineTo(44, 52);
    ctx.lineTo(54, 14);
    ctx.lineTo(64, 62);
    ctx.lineTo(72, 46);
    ctx.lineTo(124, 46);
    ctx.stroke();
    // Cute HR readout
    ctx.fillStyle = '#6EE7B7';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('HR 78', 78, 22);
    return new THREE.CanvasTexture(c);
  }

  private createPosterTexture(variant: number): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 160;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, 128, 160);
    ctx.fillStyle = variant === 0 ? '#E0F2FE' : '#FCE7F3';
    ctx.fillRect(8, 8, 112, 144);
    // Header bar
    ctx.fillStyle = variant === 0 ? '#38BDF8' : '#FF70A8';
    ctx.fillRect(14, 16, 100, 18);
    // Cute graphic: medical cross or heart chart
    if (variant === 0) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(58, 52, 12, 38);
      ctx.fillRect(45, 65, 38, 12);
    } else {
      ctx.fillStyle = '#FF5C93';
      ctx.beginPath();
      ctx.arc(54, 66, 12, 0, Math.PI * 2);
      ctx.arc(74, 66, 12, 0, Math.PI * 2);
      ctx.moveTo(43, 71);
      ctx.lineTo(64, 94);
      ctx.lineTo(85, 71);
      ctx.fill();
    }
    // Bullet lines
    ctx.fillStyle = '#64748B';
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
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(64, 64, 58, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#94A3B8';
    ctx.stroke();
    // Hour marks
    ctx.fillStyle = '#475569';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(64 + Math.cos(a) * 44, 64 + Math.sin(a) * 44, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    // Clock hands
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(64, 64);
    ctx.lineTo(64, 30);
    ctx.moveTo(64, 64);
    ctx.lineTo(90, 64);
    ctx.stroke();
    ctx.fillStyle = '#FF5C93';
    ctx.beginPath();
    ctx.arc(64, 64, 5, 0, Math.PI * 2);
    ctx.fill();
    return new THREE.CanvasTexture(c);
  }

  private buildCorridor(): void {
    // Crisp glossy pearl-white & soft cool-gray hospital floor tiles
    const tileCanvas = document.createElement('canvas');
    tileCanvas.width = 256;
    tileCanvas.height = 256;
    const ctx = tileCanvas.getContext('2d')!;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#EDF3F8';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillRect(128, 128, 128, 128);
    ctx.strokeStyle = '#DCE6F0';
    ctx.lineWidth = 3;
    ctx.strokeRect(0, 0, 256, 256);

    const floorTex = new THREE.CanvasTexture(tileCanvas);
    floorTex.wrapS = THREE.RepeatWrapping;
    floorTex.wrapT = THREE.RepeatWrapping;
    floorTex.repeat.set(6, 4);

    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.22,
      metalness: 0.06,
    });

    const laneLineMat = new THREE.MeshBasicMaterial({ color: '#FF7EB3' });
    const curbMat = new THREE.MeshStandardMaterial({ color: '#D3E5F2', roughness: 0.35 });
    const wallUpperMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.55 });
    const wallLowerMat = new THREE.MeshStandardMaterial({ color: '#E3F0F7', roughness: 0.5 });
    const handrailMat = new THREE.MeshStandardMaterial({ color: '#E4C09B', roughness: 0.4 });
    const pinkAccentMat = new THREE.MeshStandardMaterial({ color: '#FF85B3', roughness: 0.35 });
    const doorWoodMat = new THREE.MeshStandardMaterial({ color: '#F3DFC8', roughness: 0.45 });
    const doorFrameMat = new THREE.MeshStandardMaterial({ color: '#CBDCE8', roughness: 0.4 });
    const glassMat = new THREE.MeshStandardMaterial({
      color: '#CFEAFA',
      emissive: '#B8E2FA',
      emissiveIntensity: 0.25,
      roughness: 0.15,
    });
    const chromeMat = new THREE.MeshStandardMaterial({ color: '#D6DFE8', metalness: 0.65, roughness: 0.25 });
    const potMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.3 });
    const leafMat = new THREE.MeshStandardMaterial({ color: '#5CC99B', roughness: 0.55 });
    const leafDarkMat = new THREE.MeshStandardMaterial({ color: '#3FA87E', roughness: 0.6 });
    const monitorFrameMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.4 });
    const monitorScreenMat = new THREE.MeshBasicMaterial({ map: this.createEcgMonitorTexture() });
    const posterMatA = new THREE.MeshBasicMaterial({ map: this.createPosterTexture(0) });
    const posterMatB = new THREE.MeshBasicMaterial({ map: this.createPosterTexture(1) });
    const clockMat = new THREE.MeshBasicMaterial({ map: this.createWallClockTexture(), transparent: true });
    const chairCushionMat = new THREE.MeshStandardMaterial({ color: '#8CC9E8', roughness: 0.5 });
    const plaqueMat = new THREE.MeshStandardMaterial({ color: '#5BA4E5', roughness: 0.35 });
    const sconceGlowMat = new THREE.MeshBasicMaterial({ color: '#FFFBEB' });
    const flowerPinkMat = new THREE.MeshStandardMaterial({ color: '#FF78AD', roughness: 0.4 });
    const flowerCenterMat = new THREE.MeshStandardMaterial({ color: '#FDE047', roughness: 0.4 });

    const segmentLen = 14;
    for (let i = 0; i < 9; i++) {
      const seg = new THREE.Group();
      seg.position.z = 12 - i * segmentLen;

      // Glossy hospital floor
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(9.6, segmentLen), floorMat);
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true;
      seg.add(floor);

      // Clean blush-pink lane dividers
      for (const dividerX of [-1.275, 1.275]) {
        const line = new THREE.Mesh(new THREE.PlaneGeometry(0.12, segmentLen), laneLineMat);
        line.rotation.x = -Math.PI / 2;
        line.position.set(dividerX, 0.015, 0);
        seg.add(line);
      }

      // Left & right hospital corridor walls with rich architectural details
      for (const side of [-1, 1]) {
        // Baseboard curb
        const curb = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.36, segmentLen), curbMat);
        curb.position.set(side * 4.65, 0.18, 0);
        curb.receiveShadow = true;
        seg.add(curb);

        // Two-tone wall: soft sky-blue lower wainscoting + crisp white upper wall
        const lowerWall = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.75, segmentLen), wallLowerMat);
        lowerWall.position.set(side * 5.2, 0.9, 0);
        seg.add(lowerWall);

        const upperWall = new THREE.Mesh(new THREE.BoxGeometry(0.6, 3.65, segmentLen), wallUpperMat);
        upperWall.position.set(side * 5.2, 3.6, 0);
        seg.add(upperWall);

        // Warm oak corridor handrail + thin pink trim stripe
        const handrail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, segmentLen), handrailMat);
        handrail.position.set(side * 4.86, 1.55, 0);
        seg.add(handrail);

        const accentStripe = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, segmentLen), pinkAccentMat);
        accentStripe.position.set(side * 4.89, 1.78, 0);
        seg.add(accentStripe);

        // Alternate rich details per segment: Patient Room Door + Plaque + Clock + Sanitizer + Chair vs. Window + ECG Monitor + Medical Poster + Flower Vase
        if ((i + (side > 0 ? 1 : 0)) % 2 === 0) {
          // Patient room door
          const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.15, 2.3), doorFrameMat);
          doorFrame.position.set(side * 4.88, 1.6, 0);
          const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(0.1, 3.0, 2.05), doorWoodMat);
          doorPanel.position.set(side * 4.86, 1.55, 0);
          const doorGlass = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.15, 0.52), glassMat);
          doorGlass.position.set(side * 4.83, 2.25, 0.35);
          const handle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.28), chromeMat);
          handle.position.set(side * 4.78, 1.45, -0.72);
          // Room number plaque beside door
          const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.48), plaqueMat);
          plaque.position.set(side * 4.85, 2.55, -1.55);
          // Wall-mounted hand sanitizer dispenser
          const sanitizer = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.38, 0.24), wallUpperMat);
          sanitizer.position.set(side * 4.82, 1.85, 1.65);
          const sanitizerCap = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 0.26), pinkAccentMat);
          sanitizerCap.position.set(side * 4.82, 2.05, 1.65);
          // Round hospital wall clock above the door
          const wallClock = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.68), clockMat);
          wallClock.position.set(side * 4.82, 3.85, 0);
          wallClock.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
          // Cute pastel waiting chair tucked neatly against the wall
          const seat = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 0.64), chairCushionMat);
          seat.position.set(side * 4.35, 0.72, -3.5);
          const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.62, 0.64), chairCushionMat);
          backrest.position.set(side * 4.6, 1.05, -3.5);
          const legA = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.4, 6), chromeMat);
          legA.position.set(side * 4.15, 0.5, -3.25);
          const legB = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.4, 6), chromeMat);
          legB.position.set(side * 4.15, 0.5, -3.75);
          seg.add(doorFrame, doorPanel, doorGlass, handle, plaque, sanitizer, sanitizerCap, wallClock, seat, backrest, legA, legB);
        } else {
          // Bright hospital observation window with crisp white frame & warm wall sconces
          const winFrame = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.75, 4.4), doorFrameMat);
          winFrame.position.set(side * 4.88, 3.2, 0);
          const winGlass = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.52, 4.12), glassMat);
          winGlass.position.set(side * 4.85, 3.2, 0);
          const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.55, 0.12), wallUpperMat);
          mullion.position.set(side * 4.83, 3.2, 0);
          const sconceA = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.62, 0.14), sconceGlowMat);
          sconceA.position.set(side * 4.82, 3.2, 2.55);
          const sconceB = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.62, 0.14), sconceGlowMat);
          sconceB.position.set(side * 4.82, 3.2, -2.55);
          seg.add(winFrame, winGlass, mullion, sconceA, sconceB);

          // Wall-mounted ECG Vital Signs Monitor
          const monBox = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.72, 1.05), monitorFrameMat);
          monBox.position.set(side * 4.82, 2.35, -3.9);
          const monScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.58), monitorScreenMat);
          monScreen.position.set(side * 4.74, 2.35, -3.9);
          monScreen.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
          seg.add(monBox, monScreen);

          // Framed Health/Nursing Poster on the opposite end of the segment
          const posterFrame = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.28, 1.02), wallUpperMat);
          posterFrame.position.set(side * 4.85, 2.55, 3.8);
          const posterFace = new THREE.Mesh(
            new THREE.PlaneGeometry(0.92, 1.16),
            i % 2 === 0 ? posterMatA : posterMatB
          );
          posterFace.position.set(side * 4.79, 2.55, 3.8);
          posterFace.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
          seg.add(posterFrame, posterFace);
        }

        // Alternate curb decor: lush potted plant vs. little white side table with pink chrysanthemum vase!
        if (i % 2 === 0) {
          const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.42, 10), potMat);
          pot.position.set(side * 4.3, 0.56, 4.4);
          const bush1 = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 10), leafMat);
          bush1.position.set(side * 4.3, 0.98, 4.4);
          const bush2 = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), leafDarkMat);
          bush2.position.set(side * 4.18, 1.18, 4.32);
          seg.add(pot, bush1, bush2);
        } else {
          const stand = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.62, 0.55), potMat);
          stand.position.set(side * 4.32, 0.66, 4.8);
          const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.28, 10), plaqueMat);
          vase.position.set(side * 4.32, 1.1, 4.8);
          const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), flowerPinkMat);
          bloom.position.set(side * 4.32, 1.32, 4.8);
          const center = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), flowerCenterMat);
          center.position.set(side * 4.2, 1.34, 4.8);
          seg.add(stand, vase, bloom, center);
        }
      }

      this.scene.add(seg);
      this.trackSegments.push(seg);
    }

    // High, open, calm hospital ceiling arches with soft LED light strips (no low hanging signs!)
    const archMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.3 });
    const archTrimMat = new THREE.MeshStandardMaterial({ color: '#8CC9E8', roughness: 0.35 });
    const ledLightMat = new THREE.MeshBasicMaterial({ color: '#FFFDF7' });

    for (let i = 0; i < 6; i++) {
      const arch = new THREE.Group();
      arch.position.z = -i * 18;

      const topBar = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.52, 0.72), archMat);
      topBar.position.set(0, 6.25, 0);
      arch.add(topBar);

      const trimBar = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.12, 0.78), archTrimMat);
      trimBar.position.set(0, 5.96, 0);
      arch.add(trimBar);

      // Soft overhead LED ceiling light troffer
      const led = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.08, 0.46), ledLightMat);
      led.position.set(0, 5.88, 0);
      arch.add(led);

      this.scene.add(arch);
      this.arches.push(arch);
    }

    // Subtle pastel floating sparkle hearts high near the ceiling
    const heartGeo = this.createHeartGeometry(0.18);
    const heartMat = new THREE.MeshStandardMaterial({
      color: '#FF8AB8',
      emissive: '#FF5C93',
      emissiveIntensity: 0.25,
      roughness: 0.2,
    });
    for (let i = 0; i < 8; i++) {
      const h = new THREE.Mesh(heartGeo, heartMat);
      h.position.set(
        (Math.random() - 0.5) * 11,
        6.1 + Math.random() * 2.5,
        -8 - Math.random() * 72
      );
      h.rotation.z = Math.PI;
      this.scene.add(h);
      this.floatingHearts.push(h);
    }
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

    const isAia = avatarId === 'aia';
    const prefix = isAia ? 'aia' : 'skylie';
    const runAspect = isAia ? 681 / 1155 : 764 / 1119;
    const jumpAspect = isAia ? 789 / 1198 : 734 / 1046;
    const slideAspect = isAia ? 823 / 1010 : 856 / 943;
    const frontAspect = isAia ? 329 / 485 : 333 / 430;
    const spriteHeight = isAia ? 2.55 : 2.45;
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
    const frontTex = loadTex(`/${prefix}-wave.webp`, runTex);

    const spriteMat = new THREE.MeshBasicMaterial({
      map: runTex,
      transparent: true,
      alphaTest: 0.08,
      opacity: 1,
      side: THREE.DoubleSide,
    });

    const spriteGeo = new THREE.PlaneGeometry(spriteWidth, spriteHeight);
    // Anchor pivot at the feet so squash/stretch, stride flip & wobble happen cleanly from the ground up
    spriteGeo.translate(0, spriteHeight * 0.5, 0);

    const spritePlane = new THREE.Mesh(spriteGeo, spriteMat);
    spritePlane.position.set(0, 0.04, 0);
    spritePlane.renderOrder = 5;
    root.add(spritePlane);

    // Soft grounded shadow circle on the floor (stays at y = 0.02 even while jumping!)
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 128;
    shadowCanvas.height = 128;
    const sctx = shadowCanvas.getContext('2d')!;
    const grad = sctx.createRadialGradient(64, 64, 8, 64, 64, 58);
    grad.addColorStop(0, 'rgba(130, 38, 82, 0.36)');
    grad.addColorStop(0.65, 'rgba(130, 38, 82, 0.14)');
    grad.addColorStop(1, 'rgba(130, 38, 82, 0)');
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

    // Translucent pink 3D PPE shield bubble (depthWrite: false + higher renderOrder prevents occluding/flickering the avatar!)
    const shieldBubble = new THREE.Mesh(
      new THREE.SphereGeometry(1.42, 24, 24),
      new THREE.MeshStandardMaterial({
        color: '#FF9DC2',
        emissive: '#FF5C93',
        emissiveIntensity: 0.4,
        transparent: true,
        opacity: 0.22,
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
      frontTex,
      groundShadow,
      shieldBubble,
      jumpAspectRatio: jumpAspect / runAspect,
      slideAspectRatio: slideAspect / runAspect,
      frontAspectRatio: frontAspect / runAspect,
    };
  }

  public createObstacleMesh(kind: ObstacleKind, lane: 0 | 1 | 2, z: number): THREE.Group {
    const group = new THREE.Group();
    group.position.set(LANE_X[lane], 0, z);

    const pinkMat = new THREE.MeshStandardMaterial({ color: '#FF4F8B', roughness: 0.3 });
    const softPinkMat = new THREE.MeshStandardMaterial({ color: '#FFB8D2', roughness: 0.35 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.25 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: '#E8DDE4', metalness: 0.5, roughness: 0.25 });

    if (kind === 'low') {
      // Low cute pink/white caution barrier (JUMP OVER!)
      const bar = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.52, 0.45), pinkMat);
      bar.position.y = 0.62;
      bar.castShadow = true;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.16, 0.48), whiteMat);
      stripe.position.y = 0.62;
      const legL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.45, 0.38), whiteMat);
      legL.position.set(-0.72, 0.22, 0);
      const legR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.45, 0.38), whiteMat);
      legR.position.set(0.72, 0.22, 0);
      group.add(bar, stripe, legL, legR);
    } else if (kind === 'tall') {
      // Cute rolling pastel hospital gurney / med cart (DODGE LEFT/RIGHT!)
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.35, 2.3), whiteMat);
      base.position.y = 0.85;
      base.castShadow = true;
      const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.32, 2.35), softPinkMat);
      mattress.position.y = 1.68;
      mattress.castShadow = true;
      const headBoard = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.95, 0.16), pinkMat);
      headBoard.position.set(0, 2.05, 1.1);
      // Little IV pole on the side
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.7, 8), chromeMat);
      pole.position.set(0.78, 1.45, 0.85);
      const bag = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.42, 0.16), softPinkMat);
      bag.position.set(0.78, 2.45, 0.85);
      group.add(base, mattress, headBoard, pole, bag);
    } else {
      // Overhead hanging pastel hospital banner (SLIDE UNDER!)
      const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 3.0, 10), chromeMat);
      postL.position.set(-0.98, 1.5, 0);
      const postR = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 3.0, 10), chromeMat);
      postR.position.set(0.98, 1.5, 0);
      const board = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.15, 0.35), pinkMat);
      board.position.set(0, 2.25, 0);
      board.castShadow = true;
      const trim = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.18, 0.38), whiteMat);
      trim.position.set(0, 1.72, 0);
      group.add(postL, postR, board, trim);
    }

    this.dynamicRoot.add(group);
    return group;
  }

  public createCollectibleMesh(kind: CollectibleKind, lane: 0 | 1 | 2, y: number, z: number): THREE.Group {
    const group = new THREE.Group();
    group.position.set(LANE_X[lane], y, z);

    if (kind === 'pill') {
      // Two-tone cute pink & white capsule
      const top = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.22, 0.22, 8, 12),
        new THREE.MeshStandardMaterial({ color: '#FF5C93', emissive: '#FF4081', emissiveIntensity: 0.25, roughness: 0.2 })
      );
      top.position.y = 0.14;
      const bottom = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.22, 0.22, 8, 12),
        new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.2 })
      );
      bottom.position.y = -0.14;
      const capsule = new THREE.Group();
      capsule.add(top, bottom);
      capsule.rotation.z = 0.45;
      group.add(capsule);
    } else if (kind === 'heart') {
      const heart = new THREE.Mesh(
        this.createHeartGeometry(0.45),
        new THREE.MeshStandardMaterial({
          color: '#FF3B7F',
          emissive: '#FF2D75',
          emissiveIntensity: 0.4,
          roughness: 0.15,
        })
      );
      heart.rotation.z = Math.PI;
      group.add(heart);
    } else {
      // Shield halo badge
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.4, 0.1, 12, 24),
        new THREE.MeshStandardMaterial({
          color: '#FFD166',
          emissive: '#FFB703',
          emissiveIntensity: 0.45,
          roughness: 0.2,
          metalness: 0.4,
        })
      );
      const core = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.24),
        new THREE.MeshStandardMaterial({ color: '#FF5C93', emissive: '#FF5C93', emissiveIntensity: 0.5 })
      );
      group.add(ring, core);
    }

    this.dynamicRoot.add(group);
    return group;
  }

  public createQuizGateMesh(z: number): THREE.Group {
    const group = new THREE.Group();
    group.position.set(0, 0, z);

    const laneColors = ['#FF6B9D', '#FF4D88', '#F472B6'];
    const labels = ['A', 'B', 'C'];

    for (let lane = 0; lane < 3; lane++) {
      const x = LANE_X[lane];
      const gate = new THREE.Group();
      gate.position.x = x;

      const pillarMat = new THREE.MeshStandardMaterial({
        color: '#FFFFFF',
        roughness: 0.25,
      });
      const glowMat = new THREE.MeshStandardMaterial({
        color: laneColors[lane],
        emissive: laneColors[lane],
        emissiveIntensity: 0.45,
        transparent: true,
        opacity: 0.38,
      });

      const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.3, 0.28), pillarMat);
      leftPillar.position.set(-1.08, 1.65, 0);
      const rightPillar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.3, 0.28), pillarMat);
      rightPillar.position.set(1.08, 1.65, 0);
      const topBeam = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.38, 0.34), new THREE.MeshStandardMaterial({
        color: laneColors[lane],
        emissive: laneColors[lane],
        emissiveIntensity: 0.3,
        roughness: 0.2,
      }));
      topBeam.position.set(0, 3.35, 0);

      // Glowing translucent portal sheet
      const sheet = new THREE.Mesh(new THREE.PlaneGeometry(1.95, 3.1), glowMat);
      sheet.position.set(0, 1.55, 0);

      // Cute letter badge (A / B / C) on a CanvasTexture
      const badgeTex = this.createBadgeTexture(labels[lane], laneColors[lane]);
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
    ctx.fillStyle = '#FFFFFF';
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
    // Scroll track segments seamlessly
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

    // Float background hearts
    for (let i = 0; i < this.floatingHearts.length; i++) {
      const h = this.floatingHearts[i];
      h.position.z += scrollDelta * 0.45;
      h.rotation.y += dt * 1.4;
      h.position.y += Math.sin(this.trackScroll * 0.15 + i) * dt * 0.4;
      if (h.position.z > 12) {
        h.position.z = -72 - Math.random() * 14;
      }
    }

    // Animate collectibles spin & bob
    for (const col of collectibles) {
      if (col.collected) continue;
      col.mesh.rotation.y += dt * 2.8;
      col.mesh.position.y = col.y + Math.sin(this.trackScroll * 0.35 + col.id) * 0.14;
    }

    // Animate 2.5D exact-art runner with real alternating stride + custom Jump/Slide poses!
    this.reactionTime = 0;
    this.avatarMaterial.color.set('#FFFFFF');
    this.runCycle += dt * (player.speed * 0.62);
    this.nurseGroup.position.x = player.x;
    this.nurseGroup.position.y = player.y;
    this.nurseGroup.visible = true;

    // Grounded floor shadow follows X and shrinks cleanly as the character jumps higher
    this.groundShadow.position.x = player.x;
    const shadowScale = Math.max(0.42, 1 - player.y * 0.16);
    this.groundShadow.scale.set(shadowScale, shadowScale, 1);

    // Banking tilt & gentle 3D yaw when darting across lanes
    const dx = player.targetX - player.x;
    const bankTilt = THREE.MathUtils.clamp(-dx * 0.14, -0.26, 0.26);
    this.nurseGroup.rotation.y = THREE.MathUtils.clamp(dx * 0.1, -0.2, 0.2);

    // Swap sprite texture for Jump / Slide / Run poses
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
      // Low crouch slide under overhead barriers, preserving exact slide artwork proportions
      const slideH = 0.72;
      this.avatarSpritePlane.scale.set(this.slideAspectRatio * slideH, slideH, 1);
      this.avatarSpritePlane.rotation.z = bankTilt;
      this.nurseGroup.position.y = player.y;
    } else if (player.isJumping) {
      // Joyful mid-air jump pose, preserving exact jump artwork proportions
      const jumpH = 1.04;
      this.avatarSpritePlane.scale.set(this.jumpAspectRatio * jumpH, jumpH, 1);
      this.avatarSpritePlane.rotation.z = bankTilt + Math.sin(this.runCycle * 0.7) * 0.06;
    } else {
      // Real alternating left-paw / right-paw running cycle without flicker!
      const stepIndex = Math.floor(this.runCycle / Math.PI);
      const strideDir = stepIndex % 2 === 0 ? 1 : -1;
      const stepPhase = Math.abs(Math.sin(this.runCycle));
      const waddle = Math.sin(this.runCycle) * 0.075;
      const squashY = 0.95 + stepPhase * 0.1;
      const squashX = 1.04 - stepPhase * 0.06;
      this.avatarSpritePlane.scale.set(strideDir * squashX, squashY, 1);
      this.avatarSpritePlane.rotation.z = bankTilt + waddle;
      this.nurseGroup.position.y = player.y + stepPhase * 0.22;
    }

    // Shield visibility & subtle pulse
    this.shieldBubble.visible = player.hasShield;
    if (player.hasShield) {
      const s = 1 + Math.sin(this.runCycle * 0.5) * 0.04;
      this.shieldBubble.scale.set(s, s, s);
    }

    // Smooth gentle opacity pulse during invulnerability (no harsh invisible flickering!)
    if (player.invulnTimer > 0) {
      this.avatarMaterial.opacity = 0.76 + Math.sin(player.invulnTimer * 10) * 0.2;
    } else {
      this.avatarMaterial.opacity = 1;
    }

    // Smooth camera follow
    this.camera.position.x = THREE.MathUtils.lerp(this.camera.position.x, player.x * 0.42, Math.min(1, dt * 7));
    this.camera.position.y = THREE.MathUtils.lerp(this.camera.position.y, 4.85 + player.y * 0.28, Math.min(1, dt * 6));
    this.camera.position.z = THREE.MathUtils.lerp(this.camera.position.z, 8.6, Math.min(1, dt * 6));
    this.camera.lookAt(player.x * 0.25, 1.5 + player.y * 0.2, -14);
  }

  /**
   * Turns the avatar around smoothly to face the camera with a happy bounce or sad droop.
   * Uses a smooth front-facing swap + subtle zoom-in so the sprite never flickers edge-on!
   */
  public updateReaction(dt: number, reaction: 'happy' | 'sad'): void {
    this.reactionTime += dt;
    this.nurseGroup.visible = true;
    this.avatarMaterial.opacity = 1;

    // Smooth 0.22s turn-around without ever going 90° edge-on
    const turnDur = 0.22;
    const t = Math.min(1, this.reactionTime / turnDur);
    let turnScaleX = 1;
    if (t < 0.5) {
      // Turning away from back view
      turnScaleX = Math.max(0.22, 1 - t * 1.56);
      this.nurseGroup.rotation.y = t * 0.6;
    } else {
      if (this.currentPose !== 'front') {
        this.currentPose = 'front';
        this.avatarMaterial.map = this.frontTexture;
        this.avatarMaterial.needsUpdate = true;
      }
      // Settling smoothly into full front view
      turnScaleX = Math.max(0.22, 0.22 + (t - 0.5) * 1.56);
      this.nurseGroup.rotation.y = (1 - t) * -0.6;
    }

    if (reaction === 'happy') {
      this.avatarMaterial.color.set('#FFFFFF');
      const hop = Math.abs(Math.sin(this.reactionTime * 7.2));
      const h = 1.0 + hop * 0.08;
      this.avatarSpritePlane.scale.set(this.frontAspectRatio * turnScaleX * (1.03 - hop * 0.04), h, 1);
      this.avatarSpritePlane.rotation.z = Math.sin(this.reactionTime * 7.2) * 0.08;
      this.nurseGroup.position.y = hop * 0.42;
    } else {
      // Soft cool/sad tint + gentle droopy sway
      this.avatarMaterial.color.set('#DCE6F5');
      const droop = Math.sin(this.reactionTime * 3.4);
      this.avatarSpritePlane.scale.set(this.frontAspectRatio * turnScaleX * 0.98, 0.92 + droop * 0.02, 1);
      this.avatarSpritePlane.rotation.z = -0.1 + droop * 0.04;
      this.nurseGroup.position.y = 0;
    }

    // Gently zoom camera slightly closer to clearly see Skylie / Aia's reaction!
    const px = this.nurseGroup.position.x;
    this.camera.position.x = THREE.MathUtils.lerp(this.camera.position.x, px * 0.72, Math.min(1, dt * 6));
    this.camera.position.y = THREE.MathUtils.lerp(this.camera.position.y, 3.3, Math.min(1, dt * 6));
    this.camera.position.z = THREE.MathUtils.lerp(this.camera.position.z, 5.8, Math.min(1, dt * 6));
    this.camera.lookAt(px * 0.85, 1.35 + this.nurseGroup.position.y * 0.3, 0);

    this.groundShadow.position.x = px;
    const shadowScale = Math.max(0.5, 1 - this.nurseGroup.position.y * 0.25);
    this.groundShadow.scale.set(shadowScale, shadowScale, 1);
  }

  public render(): void {
    this.renderer.render(this.scene, this.camera);
  }

  public resize(width: number, height: number): void {
    if (width <= 0 || height <= 0) return;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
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
