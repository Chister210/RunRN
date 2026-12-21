import type { GameHudState, GameSettings, RunSummary } from '../types/game';

export type MobileAction = 'left' | 'right' | 'jump' | 'slide';

interface GameEventMap {
  'hud-update': GameHudState;
  'run-ended': RunSummary;
  'toggle-pause': void;
  'set-paused': boolean;
  'continue-from-review': void;
  'restart-run': void;
  'mobile-action': MobileAction;
  'select-lane': 0 | 1 | 2;
  'settings-updated': GameSettings;
}

type Listener<T> = (payload: T) => void;

class TypedEventBus {
  private listeners = new Map<keyof GameEventMap, Set<Listener<unknown>>>();

  public on<K extends keyof GameEventMap>(event: K, fn: Listener<GameEventMap[K]>): () => void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    const set = this.listeners.get(event)!;
    set.add(fn as Listener<unknown>);
    return () => {
      set.delete(fn as Listener<unknown>);
    };
  }

  public emit<K extends keyof GameEventMap>(event: K, payload: GameEventMap[K]): void {
    const set = this.listeners.get(event);
    if (!set) return;
    set.forEach((fn) => fn(payload));
  }
}

export const gameEvents = new TypedEventBus();
