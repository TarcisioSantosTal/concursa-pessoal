"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Send,
  Bot,
  User,
  Trash2,
  Sparkles,
  Loader2,
  Settings,
} from "lucide-react";
import type { AIConfig, Edital, TabId, TutorMessage, TutorMode } from "@/types";
import { callAI } from "@/lib/ai-client";
import { getActiveProviderLabel, hasAnyConfiguredProvider } from "@/lib/ai-providers";

interface TutorViewProps {
  messages: TutorMessage[];
  activeEdital: Edital;
  aiConfig: AIConfig;
  prefillPrompt?: string | null;
  onClearPrefill?: () => void;
  onUpdateMessages: (messages: TutorMessage[]) => void;
  onNavigate: (tab: TabId) => void;
}

const TUTOR_MODES: Array<{
  id: TutorMode;
  label: string;
  desc: string;
  instruction: string;
}> = [
  {
    id: "didatico",
    label: "Professor Didático",
    desc: "Explica passo a passo com exemplos práticos",
    instruction:
      "Atue como professor didático: explique com clareza, exemplos práticos de prova e destaque exceções cobradas por Cebraspe e FGV.",
  },
  {
    id: "socratico",
    label: "Método Socrático",
    desc: "Guia você com perguntas para raciocinar",
    instruction:
      "Atue no MODO SOCRÁTICO INTERATIVO: não entregue apenas um textão pronto. Explique o ponto central em 2-3 linhas e faça 1 pergunta guiada curta para o aluno responder e construir o raciocínio ativamente.",
  },
  {
    id: "banca_oral",
    label: "Banca Oral / Arguição",
    desc: "Testa você como um examinador exigente",
    instruction:
      "Atue como examinador de PROVA ORAL de concurso: avalie a resposta do aluno com nota de 0 a 10, aponte o que faltou citar (lei/súmula) e já lance a próxima pergunta desafiadora.",
  },
  {
    id: "mnemonico",
    label: "Mnemônicos & Mapas",
    desc: "Cria macetes, siglas e quadros comparativos",
    instruction:
      "Transforme o conteúdo em mnemônicos criativos, quadros comparativos curtos e resumos visuais fáceis de memorizar para revisão de véspera.",
  },
];

const QUICK_PROMPTS = [
  "Monte um ciclo semanal de estudos focado no meu edital ativo",
  "Explique as principais pegadinhas do Cebraspe em Direito Administrativo",
  "Crie um mnemônico para lembrar os requisitos e atributos do ato administrativo",
  "Como melhorar minha interpretação de textos na banca FGV?",
];

export function TutorView({
  messages,
  activeEdital,
  aiConfig,
  prefillPrompt,
  onClearPrefill,
  onUpdateMessages,
  onNavigate,
}: TutorViewProps) {
  const [input, setInput] = useState("");
  const [mode, setMode] = useState<TutorMode>("didatico");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (prefillPrompt) {
      setInput(prefillPrompt);
      onClearPrefill?.();
    }
  }, [prefillPrompt, onClearPrefill]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const configured = hasAnyConfiguredProvider(aiConfig);

  async function sendPrompt(text: string) {
    const clean = text.trim();
    if (!clean || loading) return;

    setError(null);
    const userMsg: TutorMessage = {
      id: `msg-u-${Date.now()}`,
      role: "user",
      content: clean,
      timestamp: new Date().toISOString(),
    };

    const nextHistory = [...messages, userMsg];
    onUpdateMessages(nextHistory);
    setInput("");
    setLoading(true);

    try {
      const editalContext = `Edital ativo do aluno: ${activeEdital.name} (${activeEdital.organ}, banca ${activeEdital.bancaLabel}). Disciplinas: ${activeEdital.disciplines
        .map((d) => d.name)
        .join(", ")}.`;

      const activeModeObj = TUTOR_MODES.find((m) => m.id === mode) ?? TUTOR_MODES[0];
      const apiMessages = [
        {
          role: "system" as const,
          content: `Você é o Tutor IA 24h do Concursa Pessoal, mentor especialista em concursos públicos brasileiros (Cebraspe, FGV, área policial, fiscal, tribunais e administrativa).
${activeModeObj.instruction}
${editalContext}`,
        },
        ...nextHistory.slice(-12).map((m) => ({
          role: m.role,
          content: m.content,
        })),
      ];

      const res = await callAI({
        aiConfig,
        messages: apiMessages,
        temperature: 0.5,
        maxTokens: 2048,
      });

      const assistantMsg: TutorMessage = {
        id: `msg-a-${Date.now()}`,
        role: "assistant",
        content: res.content,
        timestamp: new Date().toISOString(),
        provider: res.provider,
        model: res.model,
      };
      onUpdateMessages([...nextHistory, assistantMsg]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao consultar o Tutor IA.");
    } finally {
      setLoading(false);
    }
  }

  function handleClearChat() {
    onUpdateMessages([
      {
        id: `tutor-reset-${Date.now()}`,
        role: "assistant",
        content: `Conversa reiniciada! Estou pronto para ajudar nos seus estudos para **${activeEdital.name}**. Qual é sua dúvida agora?`,
        timestamp: new Date().toISOString(),
      },
    ]);
    setError(null);
  }

  return (
    <div className="flex h-[calc(100vh-8.5rem)] min-h-[540px] flex-col rounded-2xl border border-slate-200 bg-white shadow-sm">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white">
            <Bot className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900">Tutor IA 24h</h1>
            <p className="text-xs text-slate-500">
              Contexto: <span className="font-semibold text-slate-700">{activeEdital.name}</span> •{" "}
              <span className={configured ? "text-emerald-700 font-semibold" : "text-amber-700 font-semibold"}>
                {getActiveProviderLabel(aiConfig)}
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!configured && (
            <button
              onClick={() => onNavigate("configuracoes")}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-100 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-200"
            >
              <Settings className="h-3.5 w-3.5" />
              Configurar API Gratuita
            </button>
          )}
          <button
            onClick={handleClearChat}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Limpar
          </button>
        </div>
      </div>

      {/* Pedagogical Teaching Mode Switcher */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-100 bg-slate-50/80 px-6 py-2.5">
        <span className="mr-1 text-[11px] font-bold uppercase tracking-wider text-slate-500">
          Dinâmica de Ensino:
        </span>
        {TUTOR_MODES.map((m) => (
          <button
            key={m.id}
            onClick={() => setMode(m.id)}
            title={m.desc}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
              mode === m.id
                ? "bg-brand-600 text-white shadow-sm"
                : "border border-slate-200 bg-white text-slate-600 hover:border-brand-300 hover:text-brand-700"
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {/* Messages Area */}
      <div className="flex-1 space-y-4 overflow-y-auto p-6">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex gap-3 ${
              msg.role === "user" ? "justify-end" : "justify-start"
            }`}
          >
            {msg.role === "assistant" && (
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                <Sparkles className="h-4 w-4" />
              </div>
            )}
            <div
              className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                msg.role === "user"
                  ? "bg-brand-600 text-white"
                  : "border border-slate-200 bg-slate-50 text-slate-800"
              }`}
            >
              <div className="whitespace-pre-wrap">{msg.content}</div>
              {msg.provider && (
                <p className="mt-2 font-mono text-[10px] text-slate-400">
                  via {msg.provider} • {msg.model}
                </p>
              )}
            </div>
            {msg.role === "user" && (
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-200 text-slate-700">
                <User className="h-4 w-4" />
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
              <Loader2 className="h-4 w-4 animate-spin" />
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs font-medium text-slate-500">
              Elaborando resposta com base no seu edital...
            </div>
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Quick Prompts + Input */}
      <div className="border-t border-slate-200 bg-slate-50/70 p-4">
        <div className="mb-3 flex flex-wrap gap-1.5">
          {QUICK_PROMPTS.map((q) => (
            <button
              key={q}
              onClick={() => sendPrompt(q)}
              disabled={loading}
              className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600 transition hover:border-brand-300 hover:text-brand-700 disabled:opacity-50"
            >
              {q}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendPrompt(input);
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Pergunte qualquer coisa sobre matérias, legislação, questões Cebraspe/FGV..."
            className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm focus:border-brand-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            Enviar
          </button>
        </form>
      </div>
    </div>
  );
}
