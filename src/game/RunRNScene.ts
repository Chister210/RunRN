import Phaser from 'phaser';
import { getQuestionsByCategory } from '../data/questions';
import type {
  AnsweredQuestionRecord,
  DifficultyMode,
  GameHudState,
  GameSettings,
  NursingCategory,
  NursingQuestion,
  QuizReviewState,
  RunSummary,
} from '../types/game';
import { gameEvents, type MobileAction } from './eventBus';
import { sfx } from './soundEffects';
import {
  LANE_X,
  ThreeRunnerWorld,
  type CollectibleKind,
  type ObstacleKind,
  type WorldCollectible,
  type WorldObstacle,
  type WorldQuizGate,
} from './ThreeRunnerWorld';

export interface RunConfig {
  category: NursingCategory;
  difficulty: DifficultyMode;
  previousHighScore: number;
  settings: GameSettings;
}

const DIFFICULTY_TUNING: Record<
  DifficultyMode,
  { baseSpeed: number; maxSpeed: number; speedRamp: number; quizInterval: number; quizGateSpeedFactor: number }
> = {
  relaxed: {
    baseSpeed: 15,
    maxSpeed: 24,
    speedRamp: 0.14,
    quizInterval: 10.5,
    quizGateSpeedFactor: 0.72,
  },
  standard: {
    baseSpeed: 18.5,
    maxSpeed: 30,
    speedRamp: 0.22,
    quizInterval: 10,
    quizGateSpeedFactor: 0.8,
  },
  'code-blue': {
    baseSpeed: 23,
    maxSpeed: 36,
    speedRamp: 0.3,
    quizInterval: 9.2,
    quizGateSpeedFactor: 0.88,
  },
};

export class RunRNScene extends Phaser.Scene {
  private threeWorld!: ThreeRunnerWorld;
  private config!: RunConfig;

  // Player state
  private lane: 0 | 1 | 2 = 1;
  private playerX = 0;
  private playerY = 0;
  private vy = 0;
  private isJumping = false;
  private isSliding = false;
  private slideTimer = 0;
  private invulnTimer = 0;

  // Run state
  private speed = 18.5;
  private distance = 0;
  private score = 0;
  private hearts = 3;
  private readonly maxHearts = 3;
  private streak = 0;
  private bestStreak = 0;
  private hasShield = false;
  private isPaused = false;
  private isGameOver = false;
  private pendingReview: QuizReviewState | null = null;
  private queuedReview: QuizReviewState | null = null;
  private reactionShowcase: { mood: 'happy' | 'sad'; timer: number; source: 'quiz' | 'obstacle' } | null = null;
  private pendingGameOver = false;
  private feedbackCounter = 0;
  private lastFeedback: GameHudState['lastFeedback'] = null;

  // Entities
  private nextEntityId = 1;
  private obstacles: WorldObstacle[] = [];
  private collectibles: WorldCollectible[] = [];
  private activeGate: {
    gate: WorldQuizGate;
    question: NursingQuestion;
    startZ: number;
  } | null = null;

  // Timers
  private obstacleTimer = 1.6;
  private collectibleTimer = 0.9;
  private quizTimer = 5.2;
  private hudEmitTimer = 0;

  // Question deck
  private questionPool: NursingQuestion[] = [];
  private questionCursor = 0;
  private answeredQuestions: AnsweredQuestionRecord[] = [];

  // Swipe tracking
  private pointerStartX = 0;
  private pointerStartY = 0;
  private pointerActive = false;

  // Phaser 2D VFX
  private heartEmitter!: Phaser.GameObjects.Particles.ParticleEmitter;
  private sparkleEmitter!: Phaser.GameObjects.Particles.ParticleEmitter;
  private flashRect!: Phaser.GameObjects.Rectangle;

  // Event cleanup
  private unsubscribers: Array<() => void> = [];

  constructor() {
    super({ key: 'RunRNScene' });
  }

  public attachWorld(world: ThreeRunnerWorld, config: RunConfig): void {
    this.threeWorld = world;
    this.config = config;
  }

  public create(): void {
    this.createParticleTextures();

    // Screen flash overlay in Phaser 2D canvas
    this.flashRect = this.add
      .rectangle(this.scale.width / 2, this.scale.height / 2, this.scale.width, this.scale.height, 0xff5c93, 0)
      .setDepth(50);

    // Phaser particle emitters for cute hearts & sparkles
    this.heartEmitter = this.add.particles(0, 0, 'cute-heart', {
      speed: { min: 90, max: 260 },
      angle: { min: 210, max: 330 },
      scale: { start: 0.9, end: 0 },
      alpha: { start: 1, end: 0 },
      lifespan: 750,
      gravityY: 240,
      emitting: false,
    });
    this.heartEmitter.setDepth(40);

    this.sparkleEmitter = this.add.particles(0, 0, 'cute-sparkle', {
      speed: { min: 80, max: 220 },
      scale: { start: 0.85, end: 0 },
      alpha: { start: 1, end: 0 },
      lifespan: 600,
      emitting: false,
    });
    this.sparkleEmitter.setDepth(40);

    this.setupInputs();
    this.setupEventListeners();

    this.scale.on('resize', (gameSize: Phaser.Structs.Size) => {
      this.flashRect.setPosition(gameSize.width / 2, gameSize.height / 2);
      this.flashRect.setSize(gameSize.width, gameSize.height);
      this.threeWorld?.resize(gameSize.width, gameSize.height);
    });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.unsubscribers.forEach((fn) => fn());
      this.unsubscribers = [];
    });

    this.resetRun();
  }

  private createParticleTextures(): void {
    if (!this.textures.exists('cute-heart')) {
      const g = this.make.graphics({ x: 0, y: 0 }, false);
      g.fillStyle(0xff4f8b, 1);
      g.fillCircle(9, 9, 7);
      g.fillCircle(19, 9, 7);
      g.fillTriangle(2, 11, 26, 11, 14, 25);
      g.generateTexture('cute-heart', 28, 28);
      g.destroy();
    }

    if (!this.textures.exists('cute-sparkle')) {
      const g = this.make.graphics({ x: 0, y: 0 }, false);
      g.fillStyle(0xffffff, 1);
      g.fillTriangle(12, 0, 15, 12, 9, 12);
      g.fillTriangle(12, 24, 15, 12, 9, 12);
      g.fillTriangle(0, 12, 12, 9, 12, 15);
      g.fillTriangle(24, 12, 12, 9, 12, 15);
      g.generateTexture('cute-sparkle', 24, 24);
      g.destroy();
    }
  }

  private setupInputs(): void {
    if (this.input.keyboard) {
      this.input.keyboard.on('keydown-LEFT', () => this.moveLane(-1));
      this.input.keyboard.on('keydown-A', () => this.moveLane(-1));
      this.input.keyboard.on('keydown-RIGHT', () => this.moveLane(1));
      this.input.keyboard.on('keydown-D', () => this.moveLane(1));
      this.input.keyboard.on('keydown-UP', () => this.triggerJump());
      this.input.keyboard.on('keydown-W', () => this.triggerJump());
      this.input.keyboard.on('keydown-SPACE', () => this.triggerJump());
      this.input.keyboard.on('keydown-DOWN', () => this.triggerSlide());
      this.input.keyboard.on('keydown-S', () => this.triggerSlide());
      this.input.keyboard.on('keydown-P', () => this.togglePause());
      this.input.keyboard.on('keydown-ESC', () => this.togglePause());
    }

    // Touch / Mouse swipe controls directly on the Phaser canvas
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.pointerStartX = pointer.x;
      this.pointerStartY = pointer.y;
      this.pointerActive = true;
    });

    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      if (!this.pointerActive) return;
      this.pointerActive = false;
      const dx = pointer.x - this.pointerStartX;
      const dy = pointer.y - this.pointerStartY;
      const threshold = 28;
      if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) return;

      if (Math.abs(dx) > Math.abs(dy)) {
        this.moveLane(dx > 0 ? 1 : -1);
      } else {
        if (dy < 0) this.triggerJump();
        else this.triggerSlide();
      }
    });
  }

  private setupEventListeners(): void {
    this.unsubscribers.push(
      gameEvents.on('toggle-pause', () => this.togglePause()),
      gameEvents.on('set-paused', (paused) => {
        if (this.pendingReview) return;
        this.isPaused = paused;
        this.emitHud();
      }),
      gameEvents.on('continue-from-review', () => this.continueFromReview()),
      gameEvents.on('restart-run', () => this.resetRun()),
      gameEvents.on('mobile-action', (action: MobileAction) => {
        if (action === 'left') this.moveLane(-1);
        else if (action === 'right') this.moveLane(1);
        else if (action === 'jump') this.triggerJump();
        else if (action === 'slide') this.triggerSlide();
      }),
      gameEvents.on('settings-updated', (settings) => {
        this.config.settings = settings;
        sfx.enabled = settings.soundEnabled;
        sfx.volume = settings.musicVolume;
      })
    );
  }

  private resetRun(): void {
    const tuning = DIFFICULTY_TUNING[this.config.difficulty];
    sfx.enabled = this.config.settings.soundEnabled;
    sfx.volume = this.config.settings.musicVolume;

    this.threeWorld.clearDynamic();
    this.obstacles = [];
    this.collectibles = [];
    this.activeGate = null;

    this.lane = 1;
    this.playerX = LANE_X[1];
    this.playerY = 0;
    this.vy = 0;
    this.isJumping = false;
    this.isSliding = false;
    this.slideTimer = 0;
    this.invulnTimer = 0;

    this.speed = tuning.baseSpeed;
    this.distance = 0;
    this.score = 0;
    this.hearts = this.maxHearts;
    this.streak = 0;
    this.bestStreak = 0;
    this.hasShield = false;
    this.isPaused = false;
    this.isGameOver = false;
    this.pendingReview = null;
    this.queuedReview = null;
    this.reactionShowcase = null;
    this.pendingGameOver = false;
    this.lastFeedback = null;
    this.answeredQuestions = [];

    this.obstacleTimer = 1.6;
    this.collectibleTimer = 0.85;
    this.quizTimer = 4.8;

    // Shuffle nursing questions for this run
    const pool = getQuestionsByCategory(this.config.category);
    this.questionPool = Phaser.Utils.Array.Shuffle([...pool]);
    this.questionCursor = 0;

    this.emitHud();
  }

  private nextQuestion(): NursingQuestion {
    if (this.questionCursor >= this.questionPool.length) {
      this.questionPool = Phaser.Utils.Array.Shuffle([...this.questionPool]);
      this.questionCursor = 0;
    }
    return this.questionPool[this.questionCursor++];
  }

  private togglePause(): void {
    if (this.isGameOver || this.pendingReview || this.reactionShowcase) return;
    this.isPaused = !this.isPaused;
    this.emitHud();
  }

  private continueFromReview(): void {
    if (!this.pendingReview) return;
    this.pendingReview = null;
    if (this.pendingGameOver) {
      this.pendingGameOver = false;
      this.endRun();
      return;
    }
    // Brief grace window when resuming so the player can get their bearings
    this.invulnTimer = Math.max(this.invulnTimer, 1.2);
    this.obstacleTimer = Math.max(this.obstacleTimer, 1.4);
    this.emitHud();
  }

  private moveLane(delta: -1 | 1): void {
    if (this.isPaused || this.isGameOver || this.pendingReview || this.reactionShowcase) return;
    const next = Phaser.Math.Clamp(this.lane + delta, 0, 2) as 0 | 1 | 2;
    if (next !== this.lane) {
      this.lane = next;
      sfx.laneSwitch();
    }
  }

  private triggerJump(): void {
    if (this.isPaused || this.isGameOver || this.pendingReview || this.reactionShowcase) return;
    if (!this.isJumping) {
      this.isJumping = true;
      this.isSliding = false;
      this.slideTimer = 0;
      this.vy = 13.8;
      sfx.jump();
    }
  }

  private triggerSlide(): void {
    if (this.isPaused || this.isGameOver || this.pendingReview || this.reactionShowcase) return;
    if (this.isJumping) {
      // Fast-fall slam into slide!
      this.vy = -20;
    }
    this.isSliding = true;
    this.slideTimer = 0.68;
    sfx.slide();
  }

  public update(_time: number, deltaMs: number): void {
    if (!this.threeWorld) return;
    const dt = Math.min(deltaMs / 1000, 0.05);

    // Showcase the avatar turning around (happy or sad) for ~1.2s BEFORE opening review or resuming!
    if (this.reactionShowcase) {
      this.reactionShowcase.timer -= dt;
      this.threeWorld.updateReaction(dt, this.reactionShowcase.mood);
      this.threeWorld.render();

      if (this.reactionShowcase.timer <= 0) {
        const finished = this.reactionShowcase;
        this.reactionShowcase = null;

        if (finished.source === 'quiz' && this.queuedReview) {
          this.pendingReview = this.queuedReview;
          this.queuedReview = null;
          this.emitHud();
        } else if (this.pendingGameOver) {
          this.pendingGameOver = false;
          this.endRun();
        } else {
          // Resuming after an obstacle bump — clear any nearby obstacles so it feels fair
          this.invulnTimer = Math.max(this.invulnTimer, 1.3);
          this.obstacleTimer = Math.max(this.obstacleTimer, 1.2);
          this.emitHud();
        }
      }
      return;
    }

    if (this.pendingReview) {
      this.threeWorld.updateReaction(dt, this.pendingReview.isCorrect ? 'happy' : 'sad');
      this.threeWorld.render();
      return;
    }

    if (this.isPaused || this.isGameOver) {
      this.threeWorld.render();
      return;
    }

    const tuning = DIFFICULTY_TUNING[this.config.difficulty];
    // Slightly ease speed while a nursing question is active so reading feels great
    const effectiveSpeed = this.activeGate ? this.speed * tuning.quizGateSpeedFactor : this.speed;

    this.speed = Math.min(tuning.maxSpeed, this.speed + tuning.speedRamp * dt);
    this.distance += effectiveSpeed * dt;
    this.score += effectiveSpeed * dt * 1.4;

    // Horizontal smooth lane interpolation
    const targetX = LANE_X[this.lane];
    this.playerX = Phaser.Math.Linear(this.playerX, targetX, Math.min(1, dt * 16));

    // Jump physics
    if (this.isJumping) {
      this.playerY += this.vy * dt;
      this.vy -= 36 * dt;
      if (this.playerY <= 0) {
        this.playerY = 0;
        this.vy = 0;
        this.isJumping = false;
      }
    }

    // Slide timer
    if (this.isSliding) {
      this.slideTimer -= dt;
      if (this.slideTimer <= 0) {
        this.isSliding = false;
      }
    }

    if (this.invulnTimer > 0) {
      this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    }

    // Spawners
    this.updateSpawners(dt, tuning.quizInterval);

    // Move & collide obstacles
    this.updateObstacles(dt, effectiveSpeed);

    // Move & collect items
    this.updateCollectibles(dt, effectiveSpeed);

    // Move & evaluate active nursing quiz gate
    this.updateQuizGate(dt, effectiveSpeed);

    // Sync & render Three.js world
    this.threeWorld.update(
      dt,
      {
        x: this.playerX,
        y: this.playerY,
        targetX,
        isSliding: this.isSliding,
        isJumping: this.isJumping,
        hasShield: this.hasShield,
        invulnTimer: this.invulnTimer,
        speed: effectiveSpeed,
      },
      this.collectibles
    );
    this.threeWorld.render();

    // Emit HUD snapshot ~15 times/sec
    this.hudEmitTimer -= dt;
    if (this.hudEmitTimer <= 0) {
      this.hudEmitTimer = 0.065;
      this.emitHud();
    }
  }

  private updateSpawners(dt: number, quizInterval: number): void {
    // Quiz gate spawner
    if (!this.activeGate) {
      this.quizTimer -= dt;
      if (this.quizTimer <= 0) {
        this.spawnQuizGate();
        this.quizTimer = quizInterval;
      }
    }

    // Pause obstacle spawning while a nursing quiz gate is approaching so player can focus
    if (!this.activeGate) {
      this.obstacleTimer -= dt;
      if (this.obstacleTimer <= 0) {
        this.spawnObstacleWave();
        const minGap = Math.max(0.75, 1.55 - (this.speed - 15) * 0.032);
        this.obstacleTimer = Phaser.Math.FloatBetween(minGap, minGap + 0.55);
      }
    }

    // Collectibles
    this.collectibleTimer -= dt;
    if (this.collectibleTimer <= 0) {
      this.spawnCollectibleRow();
      this.collectibleTimer = Phaser.Math.FloatBetween(1.15, 2.0);
    }
  }

  private spawnObstacleWave(): void {
    const kinds: ObstacleKind[] = ['low', 'tall', 'overhead'];
    const lanes: Array<0 | 1 | 2> = [0, 1, 2];
    Phaser.Utils.Array.Shuffle(lanes);

    // Spawn 1 or 2 obstacles, always leaving at least 1 lane clear!
    const count = Math.random() < 0.48 ? 2 : 1;
    const spawnZ = -86;

    for (let i = 0; i < count; i++) {
      const lane = lanes[i];
      const kind = kinds[Math.floor(Math.random() * kinds.length)];
      const mesh = this.threeWorld.createObstacleMesh(kind, lane, spawnZ);
      this.obstacles.push({
        id: this.nextEntityId++,
        kind,
        lane,
        z: spawnZ,
        hit: false,
        mesh,
      });
    }
  }

  private spawnCollectibleRow(): void {
    const lane = Phaser.Math.Between(0, 2) as 0 | 1 | 2;
    const roll = Math.random();

    if (roll < 0.14 && !this.hasShield) {
      const z = -82;
      const mesh = this.threeWorld.createCollectibleMesh('shield', lane, 1.35, z);
      this.collectibles.push({
        id: this.nextEntityId++,
        kind: 'shield',
        lane,
        y: 1.35,
        z,
        collected: false,
        mesh,
      });
      return;
    }

    const kind: CollectibleKind = roll < 0.3 && this.hearts < this.maxHearts ? 'heart' : 'pill';
    const count = kind === 'heart' ? 1 : 3;
    for (let i = 0; i < count; i++) {
      const z = -80 - i * 3.1;
      const mesh = this.threeWorld.createCollectibleMesh(kind, lane, 1.15, z);
      this.collectibles.push({
        id: this.nextEntityId++,
        kind,
        lane,
        y: 1.15,
        z,
        collected: false,
        mesh,
      });
    }
  }

  private spawnQuizGate(): void {
    const startZ = -88;
    const question = this.nextQuestion();
    const group = this.threeWorld.createQuizGateMesh(startZ);
    this.activeGate = {
      gate: {
        id: this.nextEntityId++,
        z: startZ,
        resolved: false,
        group,
      },
      question,
      startZ,
    };
    this.emitHud();
  }

  private updateObstacles(dt: number, speed: number): void {
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const obs = this.obstacles[i];
      obs.z += speed * dt;
      obs.mesh.position.z = obs.z;

      // Collision window around player z = 0
      const zHitRange = obs.kind === 'tall' ? 1.35 : 0.8;
      if (!obs.hit && Math.abs(obs.z) < zHitRange && Math.abs(this.playerX - LANE_X[obs.lane]) < 0.95) {
        let collided = true;
        if (obs.kind === 'low' && this.playerY > 0.85) {
          collided = false;
        } else if (obs.kind === 'overhead' && this.isSliding) {
          collided = false;
        }

        if (collided) {
          obs.hit = true;
          this.handleDamage('Watch out for the med cart!');
        }
      }

      if (obs.z > 12) {
        this.threeWorld.removeObject(obs.mesh);
        this.obstacles.splice(i, 1);
      }
    }
  }

  private updateCollectibles(dt: number, speed: number): void {
    for (let i = this.collectibles.length - 1; i >= 0; i--) {
      const col = this.collectibles[i];
      col.z += speed * dt;
      col.mesh.position.z = col.z;

      if (
        !col.collected &&
        Math.abs(col.z) < 1.1 &&
        Math.abs(this.playerX - LANE_X[col.lane]) < 1.05 &&
        Math.abs(this.playerY + 1.0 - col.y) < 1.45
      ) {
        col.collected = true;
        this.threeWorld.removeObject(col.mesh);
        this.handleCollectible(col.kind);
        this.collectibles.splice(i, 1);
        continue;
      }

      if (col.z > 10) {
        this.threeWorld.removeObject(col.mesh);
        this.collectibles.splice(i, 1);
      }
    }
  }

  private updateQuizGate(dt: number, speed: number): void {
    if (!this.activeGate) return;
    const { gate, question } = this.activeGate;
    gate.z += speed * dt;
    gate.group.position.z = gate.z;

    if (!gate.resolved && gate.z >= -0.35) {
      gate.resolved = true;
      const chosenLane = this.lane;
      const isCorrect = chosenLane === question.correctLane;

      this.answeredQuestions.push({
        question,
        chosenLane,
        isCorrect,
        timestamp: Date.now(),
      });

      let bonus = 0;
      let willEndRun = false;

      if (isCorrect) {
        this.streak += 1;
        this.bestStreak = Math.max(this.bestStreak, this.streak);
        bonus = 250 + this.streak * 40;
        this.score += bonus;
        sfx.quizCorrect();
        this.triggerFlash(0xff5c93, 0.2);
        this.burstParticles(true);
        this.spawnFloatingText(`NCLEX +${bonus}!`, '#FF2E7E', 0.42);
        if (this.streak >= 2) {
          this.spawnFloatingText(`STREAK x${this.streak} 💖`, '#D91B68', 0.34);
        }
      } else {
        this.streak = 0;
        const correctLabel = question.options[question.correctLane];
        this.handleDamage(`Missed: ${correctLabel}`, true, true);
        if (this.hearts <= 0) {
          willEndRun = true;
          this.pendingGameOver = true;
        }
      }

      // Clear the passed gate and let the pup turn around & react for 1.2s BEFORE opening the Review Modal!
      this.threeWorld.removeObject(gate.group);
      this.activeGate = null;

      this.queuedReview = {
        question,
        chosenLane,
        isCorrect,
        bonusPoints: bonus,
        streakAfter: this.streak,
        willEndRun,
      };
      this.reactionShowcase = {
        mood: isCorrect ? 'happy' : 'sad',
        timer: 1.25,
        source: 'quiz',
      };
      this.emitHud();
      return;
    }

    if (gate.z > 12) {
      this.threeWorld.removeObject(gate.group);
      this.activeGate = null;
      this.emitHud();
    }
  }

  private handleCollectible(kind: CollectibleKind): void {
    if (kind === 'pill') {
      this.score += 30;
      sfx.collectPill();
      this.burstParticles(false);
      this.spawnFloatingText('+30 💊', '#FF5C93', 0.56);
    } else if (kind === 'heart') {
      sfx.collectPill();
      this.burstParticles(true);
      if (this.hearts < this.maxHearts) {
        this.hearts += 1;
        this.spawnFloatingText('+1 HEART 💖', '#FF2D75', 0.48);
        this.setFeedback('heal', 'Vital Boost! +1 Heart');
      } else {
        this.score += 75;
        this.spawnFloatingText('+75 💖', '#FF2D75', 0.52);
      }
    } else {
      this.hasShield = true;
      this.score += 50;
      sfx.collectShield();
      this.burstParticles(false);
      this.spawnFloatingText('PPE SHIELD! ✨', '#D97706', 0.48);
      this.setFeedback('shield', 'PPE Shield Active!');
    }
    this.emitHud();
  }

  private handleDamage(reason: string, fromQuiz = false, deferGameOver = false): void {
    if (!fromQuiz && this.invulnTimer > 0) return;

    if (this.hasShield && !fromQuiz) {
      this.hasShield = false;
      this.invulnTimer = 1.4;
      sfx.slide();
      this.spawnFloatingText('SHIELD SAVED! 🛡️', '#D97706', 0.48);
      this.setFeedback('shield', 'PPE Shield Absorbed Hit!');
      this.emitHud();
      return;
    }

    this.hearts = Math.max(0, this.hearts - 1);
    this.streak = 0;
    this.invulnTimer = 1.5;
    if (fromQuiz) {
      sfx.quizWrong();
    } else {
      sfx.hitObstacle();
    }
    this.triggerFlash(0xe11d48, 0.28);
    this.cameras.main.shake(180, 0.008);
    this.spawnFloatingText('OUCH! -1 ❤️', '#E11D48', 0.5);

    if (!fromQuiz) {
      this.setFeedback('wrong', reason);
      // Turn the pup around looking sad for 1.15s when bumping an obstacle!
      sfx.quizWrong();
      this.reactionShowcase = {
        mood: 'sad',
        timer: 1.15,
        source: 'obstacle',
      };
      if (this.hearts <= 0) {
        this.pendingGameOver = true;
      }
      this.emitHud();
      return;
    }

    this.emitHud();

    if (this.hearts <= 0 && !deferGameOver) {
      this.endRun();
    }
  }

  private endRun(): void {
    this.isGameOver = true;
    sfx.gameOver();

    const finalScore = Math.round(this.score);
    const questionsAnswered = this.answeredQuestions.length;
    const questionsCorrect = this.answeredQuestions.filter((a) => a.isCorrect).length;
    const xpEarned = Math.round(finalScore * 0.15 + questionsCorrect * 45);

    const summary: RunSummary = {
      id: `run-${Date.now()}`,
      score: finalScore,
      distance: Math.round(this.distance),
      category: this.config.category,
      difficulty: this.config.difficulty,
      questionsAnswered,
      questionsCorrect,
      bestStreak: this.bestStreak,
      xpEarned,
      heartsRemaining: this.hearts,
      isNewBest: finalScore > this.config.previousHighScore,
      answeredQuestions: [...this.answeredQuestions],
      createdAt: new Date().toISOString(),
    };

    this.emitHud();
    this.time.delayedCall(450, () => {
      gameEvents.emit('run-ended', summary);
    });
  }

  private setFeedback(
    type: 'correct' | 'wrong' | 'shield' | 'heal',
    title: string,
    detail?: string
  ): void {
    this.feedbackCounter += 1;
    this.lastFeedback = {
      type,
      title,
      detail,
      id: this.feedbackCounter,
    };
  }

  private triggerFlash(color: number, alpha: number): void {
    this.flashRect.setFillStyle(color, alpha);
    this.tweens.killTweensOf(this.flashRect);
    this.flashRect.setAlpha(alpha);
    this.tweens.add({
      targets: this.flashRect,
      alpha: 0,
      duration: 360,
      ease: 'Cubic.easeOut',
    });
  }

  private burstParticles(hearts: boolean): void {
    const cx = this.scale.width * 0.5 + (this.lane - 1) * (this.scale.width * 0.14);
    const cy = this.scale.height * 0.62;
    if (hearts) {
      this.heartEmitter.explode(14, cx, cy);
    }
    this.sparkleEmitter.explode(12, cx, cy);
  }

  private spawnFloatingText(text: string, color: string, yRatio: number): void {
    const x = this.scale.width * 0.5 + (this.lane - 1) * (this.scale.width * 0.12);
    const y = this.scale.height * yRatio;
    const label = this.add
      .text(x, y, text, {
        fontFamily: 'Fredoka, Nunito, sans-serif',
        fontSize: '28px',
        fontStyle: 'bold',
        color,
        stroke: '#FFFFFF',
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setDepth(60);

    this.tweens.add({
      targets: label,
      y: y - 72,
      alpha: 0,
      scale: 1.15,
      duration: 850,
      ease: 'Back.easeOut',
      onComplete: () => label.destroy(),
    });
  }

  private emitHud(): void {
    const tuning = DIFFICULTY_TUNING[this.config.difficulty];
    const activeQuiz = this.activeGate && !this.activeGate.gate.resolved
      ? {
          question: this.activeGate.question,
          progress: Phaser.Math.Clamp(
            (this.activeGate.gate.z - this.activeGate.startZ) / (0 - this.activeGate.startZ),
            0,
            1
          ),
          playerLane: this.lane,
        }
      : null;

    gameEvents.emit('hud-update', {
      score: Math.round(this.score),
      distance: Math.round(this.distance),
      hearts: this.hearts,
      maxHearts: this.maxHearts,
      streak: this.streak,
      bestStreak: this.bestStreak,
      hasShield: this.hasShield,
      speedMultiplier: Number((this.speed / tuning.baseSpeed).toFixed(1)),
      activeQuiz,
      pendingReview: this.pendingReview,
      lastFeedback: this.lastFeedback,
      isPaused: this.isPaused,
    });
  }
}
