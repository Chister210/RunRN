// Cute procedural Web Audio sound effects for RunRN (zero external audio dependencies)

class SoundEffects {
  private ctx: AudioContext | null = null;
  public enabled = true;
  public volume = 0.7;

  private ensureContext(): AudioContext | null {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    endFreq?: number,
    delay = 0,
    gainScale = 0.22
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainScale * this.volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public laneSwitch(): void {
    this.playTone(420, 0.07, 'sine', 620, 0, 0.14);
  }

  public jump(): void {
    this.playTone(340, 0.16, 'triangle', 760, 0, 0.2);
  }

  public slide(): void {
    this.playTone(520, 0.14, 'sine', 220, 0, 0.15);
  }

  public collectPill(): void {
    this.playTone(880, 0.08, 'sine', 1175, 0, 0.16);
    this.playTone(1175, 0.1, 'sine', 1480, 0.05, 0.14);
  }

  public collectShield(): void {
    this.playTone(523, 0.09, 'triangle', 659, 0, 0.18);
    this.playTone(659, 0.09, 'triangle', 784, 0.07, 0.18);
    this.playTone(1046, 0.18, 'sine', 1318, 0.14, 0.2);
  }

  public quizCorrect(): void {
    // Joyful sparkly nurse fanfare + cute happy pup chirp!
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, i) => {
      this.playTone(n, 0.18, 'triangle', n * 1.03, i * 0.06, 0.22);
    });
    // Cute upbeat chirp at the end
    this.playTone(880, 0.12, 'sine', 1396.9, 0.32, 0.18);
  }

  public quizWrong(): void {
    // Gentle sad descending "aww / womp-womp" + soft sympathetic sigh
    this.playTone(440, 0.22, 'triangle', 370, 0, 0.2);
    this.playTone(349.23, 0.26, 'triangle', 277.18, 0.18, 0.2);
    this.playTone(261.63, 0.38, 'sine', 196.0, 0.38, 0.18);
  }

  public hitObstacle(): void {
    this.playTone(240, 0.18, 'sawtooth', 110, 0, 0.16);
    this.playTone(170, 0.2, 'triangle', 85, 0.07, 0.14);
  }

  public gameOver(): void {
    const notes = [440, 392, 349.23, 293.66];
    notes.forEach((n, i) => {
      this.playTone(n, 0.22, 'sine', n * 0.96, i * 0.13, 0.18);
    });
  }
}

export const sfx = new SoundEffects();
