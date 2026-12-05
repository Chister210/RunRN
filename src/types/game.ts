export type NursingCategory =
  | 'All Topics'
  | 'Emergency & Disaster'
  | 'Critical Care & ABG'
  | 'Neurologic Nursing'
  | 'Communicable Diseases'
  | 'Community Health (CHN)'
  | 'Med-Surg, OB & Psych';

export type SpecificCategory = Exclude<NursingCategory, 'All Topics'>;

export type DifficultyMode = 'relaxed' | 'standard' | 'code-blue';

export type AvatarId = 'skylie' | 'aia';

export type AppScreen = 'menu' | 'playing' | 'ward-rounds' | 'results' | 'dashboard' | 'settings' | 'admin';

export interface AdminUserRecord {
  email: string;
  displayName: string;
  firstSeenAt: string;
  lastSeenAt: string;
  loginCount: number;
}

export type WardDeckFilter = 'all' | 'weakest' | 'unseen';
export type WardRoundLength = 10 | 20 | 'endless';

export interface WardSessionSummary {
  category: NursingCategory;
  questionsAnswered: number;
  questionsCorrect: number;
  bestStreak: number;
  xpEarned: number;
  answeredQuestions: AnsweredQuestionRecord[];
}

export interface NursingQuestion {
  id: string;
  category: SpecificCategory;
  difficulty: 'easy' | 'medium' | 'hard';
  prompt: string;
  /** Exactly 3 options corresponding to Left (0), Center (1), Right (2) runner lanes */
  options: [string, string, string];
  correctLane: 0 | 1 | 2;
  rationale: string;
  mnemonic?: string;
}

export interface AnsweredQuestionRecord {
  question: NursingQuestion;
  chosenLane: 0 | 1 | 2;
  isCorrect: boolean;
  timestamp: number;
}

export interface RunSummary {
  id: string;
  score: number;
  distance: number;
  category: NursingCategory;
  difficulty: DifficultyMode;
  questionsAnswered: number;
  questionsCorrect: number;
  bestStreak: number;
  xpEarned: number;
  heartsRemaining: number;
  isNewBest: boolean;
  answeredQuestions: AnsweredQuestionRecord[];
  createdAt: string;
}

export interface QuestionMasteryRecord {
  questionId: string;
  category: SpecificCategory;
  timesSeen: number;
  timesCorrect: number;
  lastAnsweredAt: string;
}

export interface GameSettings {
  soundEnabled: boolean;
  musicEnabled: boolean;
  musicVolume: number;
  difficulty: DifficultyMode;
  avatarId: AvatarId;
  showRationaleToast: boolean;
  showTouchControls: boolean;
  nurseName: string;
}

export interface StudyProfile {
  displayName: string;
  email?: string;
  highScore: number;
  totalXp: number;
  studyStreak: number;
  totalRuns: number;
  lastPlayedDate: string | null;
}

export interface ActiveQuizState {
  question: NursingQuestion;
  /** 0 to 1 progress as the quiz gate approaches the player */
  progress: number;
  playerLane: 0 | 1 | 2;
}

export interface QuizReviewState {
  question: NursingQuestion;
  chosenLane: 0 | 1 | 2;
  isCorrect: boolean;
  bonusPoints: number;
  streakAfter: number;
  willEndRun: boolean;
}

export interface GameHudState {
  score: number;
  distance: number;
  hearts: number;
  maxHearts: number;
  streak: number;
  bestStreak: number;
  hasShield: boolean;
  speedMultiplier: number;
  activeQuiz: ActiveQuizState | null;
  pendingReview: QuizReviewState | null;
  lastFeedback: {
    type: 'correct' | 'wrong' | 'shield' | 'heal';
    title: string;
    detail?: string;
    id: number;
  } | null;
  isPaused: boolean;
}
