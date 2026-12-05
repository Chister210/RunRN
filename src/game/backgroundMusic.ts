// Cute procedural Web Audio background music sequencer for RunRN
// Zero external audio assets — works offline and in Capacitor mobile builds.

export type BgmMode = 'menu' | 'run';

// Note frequencies (Hz) in C major / A minor pentatonic pastel palette
const N: Record<string, number> = {
  C3: 130.81,
  D3: 146.83,
  E3: 164.81,
  F3: 174.61,
  G3: 196.0,
  A3: 220.0,
  B3: 246.94,
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  G5: 783.99,
  A5: 880.0,
};

// 32-step (2-bar, 16th-note) bubbly runner melody
const RUN_MELODY: Array<string | null> = [
  'E5', null, 'G5', null, 'A5', null, 'G5', 'E5',
  'D5', null, 'E5', 'G5', null, 'E5', 'D5', null,
  'C5', null, 'E5', null, 'G5', null, 'A5', 'G5',
  'E5', null, 'D5', null, 'C5', null, 'D5', null,
];

const RUN_BASS: Array<string | null> = [
  'C3', null, null, null, 'G3', null, null, null,
  'F3', null, null, null, 'G3', null, null, null,
  'A3', null, null, null, 'E3', null, null, null,
  'F3', null, 'G3', null, 'C3', null, 'G3', null,
];

const RUN_CHORDS: Array<string[] | null> = [
  ['C4', 'E4', 'G4'], null, null, null, null, null, null, null,
  ['F4', 'A4', 'C5'], null, null, null, null, null, null, null,
  ['A3', 'C4', 'E4'], null, null, null, null, null, null, null,
  ['F4', 'A4', 'C5'], null, null, null, ['G3', 'B3', 'D4'], null, null, null,
];

// Gentle dreamy menu music-box arpeggio (16 steps)
const MENU_ARP: Array<string | null> = [
  'C5', null, 'E5', null, 'G5', null, 'E5', null,
  'A4', null, 'C5', null, 'E5', null, 'G5', null,
  'F4', null, 'A4', null, 'C5', null, 'E5', null,
  'G4', null, 'B4', null, 'D5', null, 'G5', null,
];

class BackgroundMusic {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private timerId: number | null = null;
  private step = 0;

  private mode: BgmMode = 'menu';
  private enabled = true;
  private volume = 0.7;
  private ducked = false;
  private unlocked = false;

  private ensureContext(): AudioContext | null {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.computeGain();
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private computeGain(): number {
    if (!this.enabled) return 0.0001;
    const base = this.mode === 'run' ? 0.24 : 0.16;
    const duckFactor = this.ducked ? 0.42 : 1;
    return Math.max(0.0001, base * this.volume * duckFactor);
  }

  private updateMasterGain(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(this.computeGain(), now, 0.08);
  }

  public unlockAndStart(): void {
    this.unlocked = true;
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (this.timerId === null) {
      this.startLoop();
    }
    this.updateMasterGain();
  }

  public setMode(mode: BgmMode): void {
    if (this.mode === mode) return;
    this.mode = mode;
    this.step = 0;
    if (this.timerId !== null) {
      this.stopLoop();
      if (this.enabled && this.unlocked) {
        this.startLoop();
      }
    }
    this.updateMasterGain();
  }

  public setDucked(ducked: boolean): void {
    if (this.ducked === ducked) return;
    this.ducked = ducked;
    this.updateMasterGain();
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.stopLoop();
      this.updateMasterGain();
    } else if (this.unlocked) {
      this.ensureContext();
      if (this.timerId === null) {
        this.startLoop();
      }
      this.updateMasterGain();
    }
  }

  public setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
    this.updateMasterGain();
  }

  private startLoop(): void {
    this.stopLoop();
    const bpm = this.mode === 'run' ? 132 : 102;
    const stepMs = (60 / bpm / 4) * 1000; // 16th-note grid

    this.tick();
    this.timerId = window.setInterval(() => {
      this.tick();
    }, stepMs);
  }

  private stopLoop(): void {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  private tick(): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    if (this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime + 0.02;

    if (this.mode === 'run') {
      const idx = this.step % RUN_MELODY.length;

      // Bubbly lead bell/synth
      const leadNote = RUN_MELODY[idx];
      if (leadNote) {
        this.playVoice(N[leadNote], now, 0.16, 'triangle', 0.42);
      }

      // Warm bass
      const bassNote = RUN_BASS[idx];
      if (bassNote) {
        this.playVoice(N[bassNote], now, 0.24, 'sine', 0.45);
      }

      // Soft pastel chord pad on bar accents
      const chord = RUN_CHORDS[idx];
      if (chord) {
        for (const note of chord) {
          this.playVoice(N[note], now, 0.65, 'sine', 0.11);
        }
      }

      // Cute light percussion (soft kick on beats, tiny sparkle hat on off-beats)
      if (idx % 4 === 0) {
        this.playKick(now);
      } else if (idx % 4 === 2) {
        this.playHiHat(now);
      }
    } else {
      const idx = this.step % MENU_ARP.length;
      const arpNote = MENU_ARP[idx];
      if (arpNote) {
        this.playVoice(N[arpNote], now, 0.34, 'sine', 0.32);
      }
      if (idx % 8 === 0) {
        const root = idx < 8 ? 'C3' : idx < 16 ? 'A3' : idx < 24 ? 'F3' : 'G3';
        this.playVoice(N[root], now, 0.9, 'sine', 0.22);
      }
    }

    this.step += 1;
  }

  private playVoice(
    freq: number,
    startTime: number,
    duration: number,
    type: OscillatorType,
    peakGain: number
  ): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  private playKick(startTime: number): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, startTime);
    osc.frequency.exponentialRampToValueAtTime(48, startTime + 0.09);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(0.35, startTime + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.11);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(startTime);
    osc.stop(startTime + 0.13);
  }

  private playHiHat(startTime: number): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(4200, startTime);
    osc.frequency.exponentialRampToValueAtTime(1800, startTime + 0.035);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(0.09, startTime + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.04);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(startTime);
    osc.stop(startTime + 0.05);
  }
}

export const bgm = new BackgroundMusic();
