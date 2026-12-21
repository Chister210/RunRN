export type StudyCategory =
  | 'All Topics'
  | 'Pre-Colonial & Folk Lit'
  | 'Spanish Era & Propaganda'
  | 'American & Commonwealth'
  | 'Japanese & Post-War Era'
  | 'Contemporary & 21st Century'
  | 'Pen Names & Firsts'
  | 'National Artists & Works'
  | 'Literary Devices & Excerpts';

export type SpecificCategory = Exclude<StudyCategory, 'All Topics'>;

export type DifficultyMode = 'relaxed' | 'standard' | 'blitz';

export type AvatarId = 'choco' | 'mikmik';

export type AppScreen = 'menu' | 'playing' | 'review-drill' | 'results' | 'dashboard' | 'settings' | 'admin';

export interface AdminUserRecord {
  email: string;
  displayName: string;
  firstSeenAt: string;
  lastSeenAt: string;
  loginCount: number;
}

export type DrillDeckFilter = 'all' | 'weakest' | 'unseen';
export type DrillRoundLength = 10 | 20 | 'endless';

export interface DrillSessionSummary {
  category: StudyCategory;
  questionsAnswered: number;
  questionsCorrect: number;
  bestStreak: number;
  xpEarned: number;
  answeredQuestions: AnsweredQuestionRecord[];
}

export interface StudyQuestion {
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
  question: StudyQuestion;
  chosenLane: 0 | 1 | 2;
  isCorrect: boolean;
  timestamp: number;
}

export interface RunSummary {
  id: string;
  score: number;
  distance: number;
  category: StudyCategory;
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
  playerName: string;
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
  question: StudyQuestion;
  /** 0 to 1 progress as the quiz gate approaches the player */
  progress: number;
  playerLane: 0 | 1 | 2;
}

export interface QuizReviewState {
  question: StudyQuestion;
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
