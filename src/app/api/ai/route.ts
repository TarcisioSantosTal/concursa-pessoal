import { NextResponse } from "next/server";
import type { AIConfig, AIProvider } from "@/types";

interface ChatMessageInput {
  role: "system" | "user" | "assistant";
  content: string;
}

interface AIRequestPayload {
  aiConfig: AIConfig;
  messages: ChatMessageInput[];
  temperature?: number;
  maxTokens?: number;
  jsonMode?: boolean;
  providerOverride?: AIProvider;
}

async function callGemini(
  apiKey: string,
  model: string,
  messages: ChatMessageInput[],
  temperature: number,
  maxTokens: number,
  jsonMode: boolean
): Promise<string> {
  const systemMessage = messages
    .filter((m) => m.role === "system")
    .map((m) => m.content)
    .join("\n\n");

  const contents = messages
    .filter((m) => m.role !== "system")
    .map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    }));

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const body: Record<string, unknown> = {
    contents: contents.length > 0 ? contents : [{ role: "user", parts: [{ text: "Olá" }] }],
    generationConfig: {
      temperature,
      maxOutputTokens: maxTokens,
      ...(jsonMode ? { responseMimeType: "application/json" } : {}),
    },
  };

  if (systemMessage) {
    body.systemInstruction = { parts: [{ text: systemMessage }] };
  }

  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errMsg = data?.error?.message || `Gemini HTTP ${res.status}`;
    throw new Error(errMsg);
  }

  const text =
    data?.candidates?.[0]?.content?.parts
      ?.map((p: { text?: string }) => p.text ?? "")
      .join("")
      .trim() ?? "";

  if (!text) {
    throw new Error("Gemini retornou resposta vazia.");
  }
  return text;
}

async function callOpenAICompatible(
  url: string,
  apiKey: string,
  model: string,
  messages: ChatMessageInput[],
  temperature: number,
  maxTokens: number,
  extraHeaders: Record<string, string> = {}
): Promise<string> {
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
      ...extraHeaders,
    },
    body: JSON.stringify({
      model,
      messages,
      temperature,
      max_tokens: maxTokens,
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errMsg = data?.error?.message || data?.message || `HTTP ${res.status}`;
    throw new Error(errMsg);
  }

  const content = data?.choices?.[0]?.message?.content?.trim() ?? "";
  if (!content) {
    throw new Error("O provedor retornou resposta vazia.");
  }
  return content;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as AIRequestPayload;
    const {
      aiConfig,
      messages,
      temperature = 0.4,
      maxTokens = 2048,
      jsonMode = false,
      providerOverride,
    } = body;

    if (!aiConfig || !Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json(
        { error: "Payload inválido: informe aiConfig e messages." },
        { status: 400 }
      );
    }

    const allProviders: AIProvider[] = ["gemini", "groq", "openrouter"];
    const primary = providerOverride ?? aiConfig.activeProvider;
    const candidateOrder: AIProvider[] =
      providerOverride || !aiConfig.autoFallback
        ? [primary]
        : [primary, ...allProviders.filter((p) => p !== primary)];

    const configuredOrder = candidateOrder.filter((p) =>
      Boolean(aiConfig[p]?.apiKey?.trim())
    );

    if (configuredOrder.length === 0) {
      return NextResponse.json(
        {
          error:
            "Nenhuma chave de API configurada. Vá em Configurações e informe uma chave gratuita do Gemini, Groq ou OpenRouter :free.",
        },
        { status: 400 }
      );
    }

    const errors: string[] = [];

    for (const provider of configuredOrder) {
      const creds = aiConfig[provider];
      const apiKey = creds.apiKey.trim();
      const model = creds.model.trim();

      try {
        let content = "";
        if (provider === "gemini") {
          content = await callGemini(apiKey, model, messages, temperature, maxTokens, jsonMode);
        } else if (provider === "groq") {
          content = await callOpenAICompatible(
            "https://api.groq.com/openai/v1/chat/completions",
            apiKey,
            model,
            messages,
            temperature,
            maxTokens
          );
        } else if (provider === "openrouter") {
          content = await callOpenAICompatible(
            "https://openrouter.ai/api/v1/chat/completions",
            apiKey,
            model,
            messages,
            temperature,
            maxTokens,
            {
              "HTTP-Referer": "https://concursa-pessoal.vercel.app",
              "X-Title": "Concursa Pessoal",
            }
          );
        }

        return NextResponse.json({
          content,
          provider,
          model,
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Erro desconhecido";
        errors.push(`${provider}: ${msg}`);
      }
    }

    return NextResponse.json(
      {
        error: `Falha ao consultar a IA. Detalhes: ${errors.join(" | ")}`,
      },
      { status: 502 }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erro interno no proxy de IA";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
