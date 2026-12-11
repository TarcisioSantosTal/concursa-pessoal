import type { AppState } from "@/types";
import { PRESET_EDITAIS } from "@/data/editais";
import { createStarterFlashcards, createStarterSummaries } from "@/data/questions";
import { getTodayISO } from "@/lib/sm2";

export const STORAGE_KEY = "concursa_pessoal_state_v1";
export const APP_STATE_VERSION = 1;

export function createDefaultState(): AppState {
  const today = getTodayISO();
  return {
    version: APP_STATE_VERSION,
    userName: "Concurseiro(a)",
    dailyTargetMinutes: 180,
    activeEditalId: PRESET_EDITAIS[0].id,
    editais: PRESET_EDITAIS,
    dailyGoals: [
      {
        id: "goal-1",
        title: "Completar 2 ciclos Pomodoro de teoria + revisão",
        discipline: "Língua Portuguesa",
        done: false,
        date: today,
      },
      {
        id: "goal-2",
        title: "Revisar flashcards pendentes do dia (SM-2)",
        discipline: "Revisão Geral",
        done: false,
        date: today,
      },
      {
        id: "goal-3",
        title: "Resolver 1 simulado rápido Cebraspe ou FGV",
        discipline: "Direito Administrativo",
        done: false,
        date: today,
      },
    ],
    studySessions: [],
    summaries: createStarterSummaries(),
    flashcards: createStarterFlashcards(),
    customQuestions: [],
    simuladoHistory: [],
    tutorMessages: [
      {
        id: "tutor-welcome",
        role: "assistant",
        content:
          "Olá! Sou seu **Tutor IA 24h** do Concursa Pessoal. Posso explicar qualquer tópico do seu edital, criar mnemônicos, comentar questões no estilo **Cebraspe** ou **FGV** e montar planos de revisão.\n\nConfigure uma chave gratuita (**Gemini**, **Groq** ou **OpenRouter :free**) na aba **Configurações** para respostas com IA em tempo real.",
        timestamp: new Date().toISOString(),
      },
    ],
    pomodoro: {
      focusMinutes: 25,
      shortBreakMinutes: 5,
      longBreakMinutes: 15,
      cyclesBeforeLongBreak: 4,
      soundEnabled: true,
    },
    aiConfig: {
      activeProvider: "gemini",
      autoFallback: true,
      gemini: {
        apiKey: "",
        model: "gemini-2.5-flash",
      },
      groq: {
        apiKey: "",
        model: "llama-3.3-70b-versatile",
      },
      openrouter: {
        apiKey: "",
        model: "meta-llama/llama-3.3-70b-instruct:free",
      },
    },
    xp: 0,
    completedLessonIds: [],
    customLessons: [],
    dailyChallengeDoneDate: undefined,
    libraryPath: "D:\\Concurseiro",
    studiedLibraryFiles: [],
  };
}

export function loadAppState(): AppState {
  if (typeof window === "undefined") {
    return createDefaultState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const defaults = createDefaultState();

    // Ensure all 6 preset editais exist if user hasn't deleted them, and merge missing fields safely
    const merged: AppState = {
      ...defaults,
      ...parsed,
      pomodoro: {
        ...defaults.pomodoro,
        ...(parsed.pomodoro ?? {}),
      },
      aiConfig: {
        ...defaults.aiConfig,
        ...(parsed.aiConfig ?? {}),
        gemini: {
          ...defaults.aiConfig.gemini,
          ...(parsed.aiConfig?.gemini ?? {}),
        },
        groq: {
          ...defaults.aiConfig.groq,
          ...(parsed.aiConfig?.groq ?? {}),
        },
        openrouter: {
          ...defaults.aiConfig.openrouter,
          ...(parsed.aiConfig?.openrouter ?? {}),
        },
      },
      editais:
        Array.isArray(parsed.editais) && parsed.editais.length > 0
          ? parsed.editais
          : defaults.editais,
      dailyGoals: Array.isArray(parsed.dailyGoals) ? parsed.dailyGoals : defaults.dailyGoals,
      studySessions: Array.isArray(parsed.studySessions) ? parsed.studySessions : [],
      summaries: Array.isArray(parsed.summaries) ? parsed.summaries : defaults.summaries,
      flashcards: Array.isArray(parsed.flashcards) ? parsed.flashcards : defaults.flashcards,
      customQuestions: Array.isArray(parsed.customQuestions) ? parsed.customQuestions : [],
      simuladoHistory: Array.isArray(parsed.simuladoHistory) ? parsed.simuladoHistory : [],
      tutorMessages:
        Array.isArray(parsed.tutorMessages) && parsed.tutorMessages.length > 0
          ? parsed.tutorMessages
          : defaults.tutorMessages,
      xp: typeof parsed.xp === "number" ? parsed.xp : 0,
      completedLessonIds: Array.isArray(parsed.completedLessonIds)
        ? parsed.completedLessonIds
        : [],
      customLessons: Array.isArray(parsed.customLessons)
        ? parsed.customLessons
        : [],
      dailyChallengeDoneDate: parsed.dailyChallengeDoneDate,
      libraryPath:
        typeof parsed.libraryPath === "string" && parsed.libraryPath.trim()
          ? parsed.libraryPath
          : "D:\\Concurseiro",
      studiedLibraryFiles: Array.isArray(parsed.studiedLibraryFiles)
        ? parsed.studiedLibraryFiles
        : [],
    };

    if (!merged.editais.some((e) => e.id === merged.activeEditalId)) {
      merged.activeEditalId = merged.editais[0].id;
    }

    return merged;
  } catch {
    return createDefaultState();
  }
}

export function saveAppState(state: AppState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function validateBackupJson(raw: unknown): { ok: true; state: AppState } | { ok: false; error: string } {
  if (!raw || typeof raw !== "object") {
    return { ok: false, error: "Arquivo JSON inválido." };
  }
  const obj = raw as Partial<AppState>;
  if (!Array.isArray(obj.editais) || obj.editais.length === 0) {
    return { ok: false, error: "Backup não contém uma lista válida de editais." };
  }
  const defaults = createDefaultState();
  const state: AppState = {
    ...defaults,
    ...obj,
    version: APP_STATE_VERSION,
    pomodoro: { ...defaults.pomodoro, ...(obj.pomodoro ?? {}) },
    aiConfig: {
      ...defaults.aiConfig,
      ...(obj.aiConfig ?? {}),
      gemini: { ...defaults.aiConfig.gemini, ...(obj.aiConfig?.gemini ?? {}) },
      groq: { ...defaults.aiConfig.groq, ...(obj.aiConfig?.groq ?? {}) },
      openrouter: { ...defaults.aiConfig.openrouter, ...(obj.aiConfig?.openrouter ?? {}) },
    },
  };
  return { ok: true, state };
}
