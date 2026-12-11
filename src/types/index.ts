export type TabId =
  | "hoje"
  | "aula"
  | "biblioteca"
  | "edital"
  | "resumos"
  | "flashcards"
  | "simulados"
  | "tutor"
  | "desempenho"
  | "configuracoes";

export interface LibraryFileItem {
  relativePath: string;
  name: string;
  extension: string;
  kind: "pdf" | "video" | "text" | "other";
  sizeBytes: number;
  collection: string;
  discipline: string;
}

export type TutorMode = "didatico" | "socratico" | "banca_oral" | "mnemonico";

export interface InteractiveLessonMnemonic {
  acronym: string;
  title: string;
  letters: Array<{ letter: string; meaning: string }>;
}

export interface InteractiveLessonQuiz {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface InteractiveLessonCloze {
  prompt: string;
  sentenceBefore: string;
  sentenceAfter: string;
  answer: string;
  wordBank: string[];
  explanation: string;
}

export interface InteractiveLesson {
  id: string;
  discipline: string;
  topic: string;
  bancaTip: string;
  durationMinutes: number;
  summaryBlocks: Array<{ heading: string; body: string }>;
  mnemonic?: InteractiveLessonMnemonic;
  traps: Array<{ myth: string; truth: string }>;
  quiz: InteractiveLessonQuiz[];
  cloze: InteractiveLessonCloze;
  source: "preset" | "ai";
}

export type AIProvider = "gemini" | "groq" | "openrouter";

export interface ProviderCredentials {
  apiKey: string;
  model: string;
}

export interface AIConfig {
  activeProvider: AIProvider;
  autoFallback: boolean;
  gemini: ProviderCredentials;
  groq: ProviderCredentials;
  openrouter: ProviderCredentials;
}

export interface PomodoroConfig {
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  cyclesBeforeLongBreak: number;
  soundEnabled: boolean;
}

export interface StudySession {
  id: string;
  date: string; // YYYY-MM-DD
  completedAt: string; // ISO
  minutes: number;
  discipline: string;
  topic?: string;
  type: "pomodoro" | "manual";
}

export interface DailyGoal {
  id: string;
  title: string;
  discipline: string;
  done: boolean;
  date: string; // YYYY-MM-DD
}

export interface EditalTopic {
  id: string;
  title: string;
  teoria: boolean;
  revisao1: boolean;
  revisao2: boolean;
  questoes: boolean;
  questionsSolved: number;
  priority: "alta" | "media" | "baixa";
}

export interface EditalDiscipline {
  id: string;
  name: string;
  weight: number;
  topics: EditalTopic[];
}

export type ExamBanca = "cebraspe" | "fgv";

export interface Edital {
  id: string;
  name: string;
  organ: string;
  role: string;
  banca: ExamBanca;
  bancaLabel: string;
  year: string;
  source: "preset" | "pdf" | "custom";
  disciplines: EditalDiscipline[];
  createdAt: string;
}

export interface SummaryNote {
  id: string;
  title: string;
  discipline: string;
  topic: string;
  content: string;
  tags: string[];
  updatedAt: string;
  createdAt: string;
}

export type SM2Rating = 0 | 2 | 4 | 5; // 0=Errei, 2=Difícil, 4=Bom, 5=Fácil

export interface Flashcard {
  id: string;
  discipline: string;
  topic: string;
  front: string;
  back: string;
  // SM-2 state
  repetitions: number;
  interval: number; // days
  easeFactor: number;
  nextReviewDate: string; // YYYY-MM-DD
  lastReviewedAt?: string;
  lapses: number;
  createdAt: string;
}

export interface ExamQuestion {
  id: string;
  banca: ExamBanca;
  discipline: string;
  topic: string;
  year: string;
  examRef: string;
  statement: string;
  // Cebraspe: ["Certo", "Errado"]; FGV: 5 alternatives A..E
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface SimuladoAnswerRecord {
  questionId: string;
  discipline: string;
  selectedIndex: number | null; // null = em branco
  correctIndex: number;
  isCorrect: boolean;
}

export interface SimuladoAttempt {
  id: string;
  date: string; // YYYY-MM-DD
  completedAt: string;
  banca: ExamBanca;
  title: string;
  cebraspePenalty: boolean; // 1 errada anula 1 certa
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  blankCount: number;
  netScore: number; // Cebraspe liquid or FGV raw
  percentage: number;
  durationSeconds: number;
  answers: SimuladoAnswerRecord[];
}

export interface TutorMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  provider?: AIProvider;
  model?: string;
}

export interface AppState {
  version: number;
  userName: string;
  dailyTargetMinutes: number;
  activeEditalId: string;
  editais: Edital[];
  dailyGoals: DailyGoal[];
  studySessions: StudySession[];
  summaries: SummaryNote[];
  flashcards: Flashcard[];
  customQuestions: ExamQuestion[];
  simuladoHistory: SimuladoAttempt[];
  tutorMessages: TutorMessage[];
  pomodoro: PomodoroConfig;
  aiConfig: AIConfig;
  xp: number;
  completedLessonIds: string[];
  customLessons: InteractiveLesson[];
  dailyChallengeDoneDate?: string;
  libraryPath: string;
  studiedLibraryFiles: string[];
}
