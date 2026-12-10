import type { AIConfig, AIProvider } from "@/types";

export interface AIMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface AIResponse {
  content: string;
  provider: AIProvider;
  model: string;
}

export async function callAI(params: {
  aiConfig: AIConfig;
  messages: AIMessage[];
  temperature?: number;
  maxTokens?: number;
  jsonMode?: boolean;
  providerOverride?: AIProvider;
}): Promise<AIResponse> {
  const res = await fetch("/api/ai", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || `Erro HTTP ${res.status} ao chamar a IA.`);
  }
  return data as AIResponse;
}

export function extractJsonFromText<T>(text: string): T {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  try {
    return JSON.parse(candidate) as T;
  } catch {
    const firstBracket = candidate.indexOf("[");
    const firstBrace = candidate.indexOf("{");
    const start =
      firstBracket !== -1 && (firstBrace === -1 || firstBracket < firstBrace)
        ? firstBracket
        : firstBrace;
    if (start !== -1) {
      const end =
        candidate[start] === "[" ? candidate.lastIndexOf("]") : candidate.lastIndexOf("}");
      if (end > start) {
        return JSON.parse(candidate.slice(start, end + 1)) as T;
      }
    }
    throw new Error("A IA não retornou um JSON válido.");
  }
}
