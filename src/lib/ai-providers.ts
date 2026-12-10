import type { AIConfig, AIProvider } from "@/types";

export interface ProviderPreset {
  id: AIProvider;
  label: string;
  badge: string;
  description: string;
  docsUrl: string;
  keyPlaceholder: string;
  models: Array<{ id: string; label: string }>;
}

export const AI_PROVIDER_PRESETS: Record<AIProvider, ProviderPreset> = {
  gemini: {
    id: "gemini",
    label: "Google Gemini",
    badge: "Gratuito (Google AI Studio)",
    description:
      "Cota gratuita generosa no Google AI Studio com excelente desempenho em português jurídico e raciocínio.",
    docsUrl: "https://aistudio.google.com/apikey",
    keyPlaceholder: "AIzaSy...",
    models: [
      { id: "gemini-2.5-flash", label: "gemini-2.5-flash (Recomendado)" },
      { id: "gemini-2.0-flash", label: "gemini-2.0-flash (Rápido)" },
      { id: "gemini-2.0-flash-lite", label: "gemini-2.0-flash-lite (Ultra leve)" },
    ],
  },
  groq: {
    id: "groq",
    label: "Groq Cloud",
    badge: "Gratuito (Ultra-rápido)",
    description:
      "Inferência em altíssima velocidade com modelos Llama 3.3 70B e Qwen gratuitos via Groq Console.",
    docsUrl: "https://console.groq.com/keys",
    keyPlaceholder: "gsk_...",
    models: [
      { id: "llama-3.3-70b-versatile", label: "llama-3.3-70b-versatile (Recomendado)" },
      { id: "llama-3.1-8b-instant", label: "llama-3.1-8b-instant (Instantâneo)" },
      { id: "qwen/qwen3-32b", label: "qwen/qwen3-32b" },
    ],
  },
  openrouter: {
    id: "openrouter",
    label: "OpenRouter :free",
    badge: "Modelos :free gratuitos",
    description:
      "Acesso unificado a diversos modelos com sufixo :free sem custo por token no OpenRouter.",
    docsUrl: "https://openrouter.ai/keys",
    keyPlaceholder: "sk-or-v1-...",
    models: [
      {
        id: "meta-llama/llama-3.3-70b-instruct:free",
        label: "meta-llama/llama-3.3-70b-instruct:free (Recomendado)",
      },
      {
        id: "google/gemini-2.0-flash-exp:free",
        label: "google/gemini-2.0-flash-exp:free",
      },
      {
        id: "deepseek/deepseek-r1:free",
        label: "deepseek/deepseek-r1:free",
      },
      {
        id: "qwen/qwen3-32b:free",
        label: "qwen/qwen3-32b:free",
      },
    ],
  },
};

export function hasAnyConfiguredProvider(aiConfig: AIConfig): boolean {
  return Boolean(
    aiConfig.gemini.apiKey.trim() ||
      aiConfig.groq.apiKey.trim() ||
      aiConfig.openrouter.apiKey.trim()
  );
}

export function getActiveProviderLabel(aiConfig: AIConfig): string {
  const preset = AI_PROVIDER_PRESETS[aiConfig.activeProvider];
  const creds = aiConfig[aiConfig.activeProvider];
  if (!creds.apiKey.trim()) return "IA não configurada";
  return `${preset.label} (${creds.model})`;
}
