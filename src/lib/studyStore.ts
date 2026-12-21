import { supabase, isSupabaseConfigured } from './supabase';
import type {
  DrillSessionSummary,
  GameSettings,
  QuestionMasteryRecord,
  RunSummary,
  StudyProfile,
} from '../types/game';

export const ADMIN_EMAIL = 'chestergreg14@gmail.com';

const ACTIVE_EMAIL_KEY = 'studydash_active_email_v1';

const BASE_KEYS = {
  profile: 'studydash_profile_v1',
  runs: 'studydash_runs_v1',
  mastery: 'studydash_mastery_v1',
  settings: 'studydash_settings_v1',
};

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function deriveReviewerNameFromEmail(rawEmail: string): string {
  const email = normalizeEmail(rawEmail);
  const localPart = email.split('@')[0] ?? '';
  const firstSegment = localPart.split(/[._\-+\s]+/).find((seg) => /[a-zA-Z]/.test(seg)) ?? localPart;
  const lettersOnly = firstSegment.replace(/^[^a-zA-Z]+|[^a-zA-Z]+$/g, '').replace(/\d+$/g, '');
  const clean = lettersOnly || firstSegment.replace(/[^a-zA-Z]/g, '');
  if (!clean) return 'Reviewer';
  return clean.charAt(0).toUpperCase() + clean.slice(1).toLowerCase();
}

export function getActiveEmail(): string | null {
  const raw = localStorage.getItem(ACTIVE_EMAIL_KEY);
  if (!raw) return null;
  const cleaned = normalizeEmail(raw);
  return cleaned || null;
}

function scopedKey(base: string, emailOverride?: string | null): string {
  const email = emailOverride !== undefined ? emailOverride : getActiveEmail();
  return email ? `${base}:${email}` : base;
}

export function signInWithEmailLocal(rawEmail: string): string {
  const email = normalizeEmail(rawEmail);
  localStorage.setItem(ACTIVE_EMAIL_KEY, email);

  const derivedName = deriveReviewerNameFromEmail(email);
  const prof = loadProfile();
  const isGenericDefault = !prof.displayName || prof.displayName === 'Reviewer';
  const nextName = isGenericDefault ? derivedName : prof.displayName;
  if (prof.email !== email || prof.displayName !== nextName) {
    saveProfile({ ...prof, email, displayName: nextName });
  }

  const currentSettings = loadSettings();
  const isGenericSetting = !currentSettings.playerName || currentSettings.playerName === 'Reviewer';
  if (isGenericSetting && currentSettings.playerName !== nextName) {
    localStorage.setItem(
      scopedKey(BASE_KEYS.settings, email),
      JSON.stringify({ ...currentSettings, playerName: nextName })
    );
  }

  return email;
}

export function signOutLocal(): void {
  localStorage.removeItem(ACTIVE_EMAIL_KEY);
}

export const DEFAULT_SETTINGS: GameSettings = {
  soundEnabled: true,
  musicEnabled: true,
  musicVolume: 0.7,
  difficulty: 'standard',
  avatarId: 'choco',
  showRationaleToast: true,
  showTouchControls: false,
  playerName: 'Reviewer',
};

export const DEFAULT_PROFILE: StudyProfile = {
  displayName: 'Reviewer',
  highScore: 0,
  totalXp: 0,
  studyStreak: 1,
  totalRuns: 0,
  lastPlayedDate: null,
};

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function loadSettings(): GameSettings {
  const activeEmail = getActiveEmail();
  const fallbackName = activeEmail ? deriveReviewerNameFromEmail(activeEmail) : DEFAULT_SETTINGS.playerName;
  const merged = {
    ...DEFAULT_SETTINGS,
    playerName: fallbackName,
    ...safeParse<Partial<GameSettings>>(localStorage.getItem(scopedKey(BASE_KEYS.settings)), {}),
  };
  if (merged.avatarId !== 'choco' && merged.avatarId !== 'mikmik') {
    merged.avatarId = 'choco';
  }
  if (!merged.playerName) {
    merged.playerName = fallbackName;
  }
  return merged;
}

export function saveSettings(settings: GameSettings): void {
  localStorage.setItem(scopedKey(BASE_KEYS.settings), JSON.stringify(settings));
  const profile = loadProfile();
  if (settings.playerName && settings.playerName !== profile.displayName) {
    saveProfile({ ...profile, displayName: settings.playerName });
  }
}

export function loadProfile(): StudyProfile {
  const activeEmail = getActiveEmail() ?? undefined;
  const fallbackName = activeEmail ? deriveReviewerNameFromEmail(activeEmail) : DEFAULT_PROFILE.displayName;
  const merged = {
    ...DEFAULT_PROFILE,
    displayName: fallbackName,
    ...safeParse<Partial<StudyProfile>>(localStorage.getItem(scopedKey(BASE_KEYS.profile)), {}),
  };
  if (!merged.displayName) {
    merged.displayName = fallbackName;
  }
  if (activeEmail && !merged.email) {
    merged.email = activeEmail;
  }
  return merged;
}

export function saveProfile(profile: StudyProfile): void {
  localStorage.setItem(scopedKey(BASE_KEYS.profile), JSON.stringify(profile));
}

export function loadRunHistory(): RunSummary[] {
  return safeParse<RunSummary[]>(localStorage.getItem(scopedKey(BASE_KEYS.runs)), []);
}

export function loadMasteryMap(): Record<string, QuestionMasteryRecord> {
  return safeParse<Record<string, QuestionMasteryRecord>>(
    localStorage.getItem(scopedKey(BASE_KEYS.mastery)),
    {}
  );
}

export async function recordCompletedRun(run: RunSummary): Promise<{
  profile: StudyProfile;
  runs: RunSummary[];
  mastery: Record<string, QuestionMasteryRecord>;
}> {
  const prevProfile = loadProfile();
  const today = new Date().toISOString().slice(0, 10);
  let nextStreak = prevProfile.studyStreak || 1;

  if (prevProfile.lastPlayedDate) {
    const prevDate = new Date(prevProfile.lastPlayedDate);
    const currDate = new Date(today);
    const diffDays = Math.round((currDate.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays === 1) {
      nextStreak += 1;
    } else if (diffDays > 1) {
      nextStreak = 1;
    }
  }

  const nextProfile: StudyProfile = {
    ...prevProfile,
    highScore: Math.max(prevProfile.highScore, run.score),
    totalXp: prevProfile.totalXp + run.xpEarned,
    studyStreak: nextStreak,
    totalRuns: prevProfile.totalRuns + 1,
    lastPlayedDate: today,
  };
  saveProfile(nextProfile);

  const prevRuns = loadRunHistory();
  const nextRuns = [run, ...prevRuns].slice(0, 30);
  localStorage.setItem(scopedKey(BASE_KEYS.runs), JSON.stringify(nextRuns));

  const mastery = loadMasteryMap();
  const nowIso = new Date().toISOString();
  for (const ans of run.answeredQuestions) {
    const existing = mastery[ans.question.id];
    mastery[ans.question.id] = {
      questionId: ans.question.id,
      category: ans.question.category,
      timesSeen: (existing?.timesSeen ?? 0) + 1,
      timesCorrect: (existing?.timesCorrect ?? 0) + (ans.isCorrect ? 1 : 0),
      lastAnsweredAt: nowIso,
    };
  }
  localStorage.setItem(scopedKey(BASE_KEYS.mastery), JSON.stringify(mastery));

  if (isSupabaseConfigured && supabase) {
    try {
      const { data: userData } = await supabase.auth.getUser();
      const userId = userData.user?.id;
      if (userId) {
        await supabase.from('profiles').upsert({
          id: userId,
          display_name: nextProfile.displayName,
          high_score: nextProfile.highScore,
          total_xp: nextProfile.totalXp,
          study_streak: nextProfile.studyStreak,
          last_played_at: nowIso,
        });

        await supabase.from('study_runs').insert({
          user_id: userId,
          score: run.score,
          distance: run.distance,
          category: run.category,
          difficulty: run.difficulty,
          questions_answered: run.questionsAnswered,
          questions_correct: run.questionsCorrect,
          best_streak: run.bestStreak,
          xp_earned: run.xpEarned,
        });

        if (run.answeredQuestions.length > 0) {
          const rows = run.answeredQuestions.map((ans) => {
            const m = mastery[ans.question.id];
            return {
              user_id: userId,
              question_id: ans.question.id,
              category: ans.question.category,
              times_seen: m.timesSeen,
              times_correct: m.timesCorrect,
              last_answered_at: nowIso,
            };
          });
          await supabase.from('question_mastery').upsert(rows);
        }
      }
    } catch (err) {
      console.warn('[StudyDash] Supabase sync skipped:', err);
    }
  }

  return { profile: nextProfile, runs: nextRuns, mastery };
}

export async function recordDrillSession(session: DrillSessionSummary): Promise<{
  profile: StudyProfile;
  mastery: Record<string, QuestionMasteryRecord>;
}> {
  const prevProfile = loadProfile();
  const today = new Date().toISOString().slice(0, 10);
  let nextStreak = prevProfile.studyStreak || 1;

  if (prevProfile.lastPlayedDate) {
    const prevDate = new Date(prevProfile.lastPlayedDate);
    const currDate = new Date(today);
    const diffDays = Math.round((currDate.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays === 1) {
      nextStreak += 1;
    } else if (diffDays > 1) {
      nextStreak = 1;
    }
  }

  const nextProfile: StudyProfile = {
    ...prevProfile,
    totalXp: prevProfile.totalXp + session.xpEarned,
    studyStreak: nextStreak,
    lastPlayedDate: today,
  };
  saveProfile(nextProfile);

  const mastery = loadMasteryMap();
  const nowIso = new Date().toISOString();
  for (const ans of session.answeredQuestions) {
    const existing = mastery[ans.question.id];
    mastery[ans.question.id] = {
      questionId: ans.question.id,
      category: ans.question.category,
      timesSeen: (existing?.timesSeen ?? 0) + 1,
      timesCorrect: (existing?.timesCorrect ?? 0) + (ans.isCorrect ? 1 : 0),
      lastAnsweredAt: nowIso,
    };
  }
  localStorage.setItem(scopedKey(BASE_KEYS.mastery), JSON.stringify(mastery));

  if (isSupabaseConfigured && supabase) {
    try {
      const { data: userData } = await supabase.auth.getUser();
      const userId = userData.user?.id;
      if (userId) {
        await supabase.from('profiles').upsert({
          id: userId,
          display_name: nextProfile.displayName,
          high_score: nextProfile.highScore,
          total_xp: nextProfile.totalXp,
          study_streak: nextProfile.studyStreak,
          last_played_at: nowIso,
        });

        if (session.answeredQuestions.length > 0) {
          const rows = session.answeredQuestions.map((ans) => {
            const m = mastery[ans.question.id];
            return {
              user_id: userId,
              question_id: ans.question.id,
              category: ans.question.category,
              times_seen: m.timesSeen,
              times_correct: m.timesCorrect,
              last_answered_at: nowIso,
            };
          });
          await supabase.from('question_mastery').upsert(rows);
        }
      }
    } catch (err) {
      console.warn('[StudyDash] Supabase drill sync skipped:', err);
    }
  }

  return { profile: nextProfile, mastery };
}

export async function resetLocalProgress(): Promise<void> {
  localStorage.removeItem(scopedKey(BASE_KEYS.profile));
  localStorage.removeItem(scopedKey(BASE_KEYS.runs));
  localStorage.removeItem(scopedKey(BASE_KEYS.mastery));
}
