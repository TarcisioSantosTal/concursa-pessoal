"use client";

import React, { useMemo, useState } from "react";
import {
  RotateCw,
  Plus,
  Trash2,
  Sparkles,
  CheckCircle2,
  Layers,
  Loader2,
  Calendar,
} from "lucide-react";
import type { AIConfig, Edital, Flashcard, SM2Rating } from "@/types";
import {
  calculateSM2,
  formatIntervalLabel,
  getTodayISO,
  isDueToday,
} from "@/lib/sm2";
import { callAI, extractJsonFromText } from "@/lib/ai-client";
import { hasAnyConfiguredProvider } from "@/lib/ai-providers";

interface FlashcardsViewProps {
  flashcards: Flashcard[];
  activeEdital: Edital;
  aiConfig: AIConfig;
  onUpdateFlashcards: (cards: Flashcard[]) => void;
}

export function FlashcardsView({
  flashcards,
  activeEdital,
  aiConfig,
  onUpdateFlashcards,
}: FlashcardsViewProps) {
  const today = getTodayISO();
  const [subTab, setSubTab] = useState<"study" | "manage">("study");
  const [disciplineFilter, setDisciplineFilter] = useState("Todas");
  const [revealed, setRevealed] = useState(false);

  // Manual form
  const [front, setFront] = useState("");
  const [back, setBack] = useState("");
  const [cardDiscipline, setCardDiscipline] = useState(
    activeEdital.disciplines[0]?.name ?? "Geral"
  );
  const [cardTopic, setCardTopic] = useState("");

  // AI generator
  const [aiTopic, setAiTopic] = useState("");
  const [generating, setGenerating] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const disciplines = useMemo(() => {
    const set = new Set<string>(activeEdital.disciplines.map((d) => d.name));
    flashcards.forEach((f) => set.add(f.discipline));
    return Array.from(set);
  }, [activeEdital, flashcards]);

  const dueQueue = useMemo(
    () =>
      flashcards.filter(
        (c) =>
          isDueToday(c, today) &&
          (disciplineFilter === "Todas" || c.discipline === disciplineFilter)
      ),
    [flashcards, today, disciplineFilter]
  );

  const currentCard = dueQueue[0] ?? null;

  function handleRate(rating: SM2Rating) {
    if (!currentCard) return;
    const sm2 = calculateSM2(currentCard, rating, today);
    const updated = flashcards.map((c) =>
      c.id === currentCard.id
        ? {
            ...c,
            ...sm2,
            lastReviewedAt: new Date().toISOString(),
          }
        : c
    );
    onUpdateFlashcards(updated);
    setRevealed(false);
  }

  function handleAddCard(e: React.FormEvent) {
    e.preventDefault();
    if (!front.trim() || !back.trim()) return;
    const card: Flashcard = {
      id: `fc-${Date.now()}`,
      discipline: cardDiscipline,
      topic: cardTopic.trim() || "Revisão",
      front: front.trim(),
      back: back.trim(),
      repetitions: 0,
      interval: 1,
      easeFactor: 2.5,
      nextReviewDate: today,
      lapses: 0,
      createdAt: new Date().toISOString(),
    };
    onUpdateFlashcards([card, ...flashcards]);
    setFront("");
    setBack("");
    setCardTopic("");
  }

  function handleDeleteCard(id: string) {
    onUpdateFlashcards(flashcards.filter((c) => c.id !== id));
  }

  async function handleGenerateCardsWithAI() {
    if (!aiTopic.trim()) return;
    setGenerating(true);
    setAiError(null);
    try {
      const res = await callAI({
        aiConfig,
        messages: [
          {
            role: "system",
            content:
              "Você cria flashcards de repetição espaçada (SM-2) de alta qualidade para concursos públicos brasileiros. Responda SOMENTE em JSON válido.",
          },
          {
            role: "user",
            content: `Crie 5 flashcards objetivos (pergunta direta na frente e resposta concisa com fundamento no verso) para ${activeEdital.name} (${activeEdital.bancaLabel}).
Disciplina: ${cardDiscipline}
Assunto: ${aiTopic.trim()}
Formato JSON estrito: [{"front": "...", "back": "..."}]`,
          },
        ],
        temperature: 0.4,
        maxTokens: 1600,
        jsonMode: true,
      });

      const items = extractJsonFromText<Array<{ front: string; back: string }>>(
        res.content
      );
      if (!Array.isArray(items) || items.length === 0) {
        throw new Error("A IA não retornou flashcards válidos.");
      }

      const now = new Date().toISOString();
      const created: Flashcard[] = items.map((item, idx) => ({
        id: `fc-ai-${Date.now()}-${idx}`,
        discipline: cardDiscipline,
        topic: aiTopic.trim(),
        front: item.front,
        back: item.back,
        repetitions: 0,
        interval: 1,
        easeFactor: 2.5,
        nextReviewDate: today,
        lapses: 0,
        createdAt: now,
      }));
      onUpdateFlashcards([...created, ...flashcards]);
      setAiTopic("");
      setSubTab("study");
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "Erro ao gerar flashcards.");
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
              Repetição Espaçada • Algoritmo SuperMemo 2 (SM-2)
            </p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">
              Flashcards SM-2
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              <span className="font-mono font-bold text-amber-700">{dueQueue.length}</span>{" "}
              para revisar hoje •{" "}
              <span className="font-mono font-bold text-slate-800">{flashcards.length}</span>{" "}
              no baralho total
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={disciplineFilter}
              onChange={(e) => {
                setDisciplineFilter(e.target.value);
                setRevealed(false);
              }}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700"
            >
              <option value="Todas">Todas as disciplinas</option>
              {disciplines.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>

            <div className="flex rounded-xl bg-slate-100 p-1">
              <button
                onClick={() => setSubTab("study")}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                  subTab === "study"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600"
                }`}
              >
                Estudar ({dueQueue.length})
              </button>
              <button
                onClick={() => setSubTab("manage")}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                  subTab === "manage"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600"
                }`}
              >
                Criar & Baralho ({flashcards.length})
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Study Queue */}
      {subTab === "study" ? (
        <div className="mx-auto max-w-2xl">
          {!currentCard ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-10 text-center">
              <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
              <h2 className="mt-3 text-xl font-bold text-emerald-950">
                Revisões SM-2 do dia concluídas!
              </h2>
              <p className="mt-1 text-sm text-emerald-800">
                Você zerou a fila de revisão de hoje. Adicione novos cards ou gere flashcards com IA na aba &ldquo;Criar & Baralho&rdquo;.
              </p>
              <button
                onClick={() => setSubTab("manage")}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                <Plus className="h-4 w-4" />
                Criar novos flashcards
              </button>
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-6 py-3.5 text-xs">
                <div className="flex items-center gap-2">
                  <Layers className="h-4 w-4 text-brand-600" />
                  <span className="font-bold text-slate-800">
                    {currentCard.discipline}
                  </span>
                  <span className="text-slate-400">•</span>
                  <span className="text-slate-600">{currentCard.topic}</span>
                </div>
                <div className="flex items-center gap-3 font-mono text-[11px] text-slate-500">
                  <span>EF: {currentCard.easeFactor.toFixed(2)}</span>
                  <span>Reps: {currentCard.repetitions}</span>
                  <span>Restam: {dueQueue.length}</span>
                </div>
              </div>

              <div className="p-8">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Pergunta / Frente
                </p>
                <p className="mt-3 whitespace-pre-wrap text-lg font-semibold leading-relaxed text-slate-900">
                  {currentCard.front}
                </p>

                {revealed ? (
                  <div className="mt-6 rounded-xl border border-brand-100 bg-brand-50/50 p-5">
                    <p className="text-xs font-bold uppercase tracking-wider text-brand-700">
                      Resposta / Fundamento
                    </p>
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
                      {currentCard.back}
                    </p>
                  </div>
                ) : (
                  <div className="mt-8 flex justify-center">
                    <button
                      onClick={() => setRevealed(true)}
                      className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
                    >
                      <RotateCw className="h-4 w-4" />
                      Mostrar Resposta
                    </button>
                  </div>
                )}
              </div>

              {revealed && (
                <div className="border-t border-slate-100 bg-slate-50 px-6 py-4">
                  <p className="mb-3 text-center text-xs font-medium text-slate-500">
                    Como foi sua recordação? O algoritmo SM-2 agenda automaticamente a próxima revisão:
                  </p>
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    {(
                      [
                        { rating: 0 as SM2Rating, label: "Errei", color: "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100" },
                        { rating: 2 as SM2Rating, label: "Difícil", color: "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100" },
                        { rating: 4 as SM2Rating, label: "Bom", color: "border-brand-200 bg-brand-50 text-brand-700 hover:bg-brand-100" },
                        { rating: 5 as SM2Rating, label: "Fácil", color: "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100" },
                      ]
                    ).map((btn) => {
                      const preview = calculateSM2(currentCard, btn.rating, today);
                      return (
                        <button
                          key={btn.rating}
                          onClick={() => handleRate(btn.rating)}
                          className={`flex flex-col items-center rounded-xl border px-3 py-2.5 transition ${btn.color}`}
                        >
                          <span className="text-sm font-bold">{btn.label}</span>
                          <span className="mt-0.5 font-mono text-[11px] opacity-80">
                            {formatIntervalLabel(preview.interval)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        /* Manage & Create */
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            {/* Manual Creation */}
            <form
              onSubmit={handleAddCard}
              className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <h2 className="text-base font-bold text-slate-900">
                Novo Flashcard Manual
              </h2>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={cardDiscipline}
                  onChange={(e) => setCardDiscipline(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700"
                >
                  {disciplines.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={cardTopic}
                  onChange={(e) => setCardTopic(e.target.value)}
                  placeholder="Tópico"
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-brand-500 focus:outline-none"
                />
              </div>
              <textarea
                value={front}
                onChange={(e) => setFront(e.target.value)}
                rows={3}
                placeholder="Frente (Pergunta ou conceito-chave)..."
                className="w-full rounded-xl border border-slate-200 p-3 text-sm focus:border-brand-500 focus:outline-none"
              />
              <textarea
                value={back}
                onChange={(e) => setBack(e.target.value)}
                rows={3}
                placeholder="Verso (Resposta direta + artigo/súmula)..."
                className="w-full rounded-xl border border-slate-200 p-3 text-sm focus:border-brand-500 focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
              >
                <Plus className="h-4 w-4" />
                Adicionar ao Baralho SM-2
              </button>
            </form>

            {/* AI Bulk Generation */}
            <div className="space-y-3 rounded-2xl border border-purple-200 bg-purple-50/50 p-5">
              <h3 className="flex items-center gap-2 text-sm font-bold text-purple-950">
                <Sparkles className="h-4 w-4 text-purple-600" />
                Gerar 5 Flashcards com IA
              </h3>
              <input
                type="text"
                value={aiTopic}
                onChange={(e) => setAiTopic(e.target.value)}
                placeholder="Ex.: Lei 8.112/90 — Provimento e Vacância"
                className="w-full rounded-xl border border-purple-200 bg-white px-3 py-2 text-sm focus:border-purple-500 focus:outline-none"
              />
              <button
                onClick={handleGenerateCardsWithAI}
                disabled={
                  generating || !aiTopic.trim() || !hasAnyConfiguredProvider(aiConfig)
                }
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-purple-600 py-2 text-sm font-semibold text-white transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {generating ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                {generating ? "Gerando flashcards..." : "Gerar com IA"}
              </button>
              {aiError && <p className="text-xs text-rose-600">{aiError}</p>}
            </div>
          </div>

          {/* Deck List */}
          <div className="space-y-2.5 lg:col-span-7">
            <h2 className="text-base font-bold text-slate-900">
              Baralho Completo ({flashcards.length})
            </h2>
            <div className="max-h-[580px] space-y-2.5 overflow-y-auto pr-1">
              {flashcards.map((card) => {
                const due = isDueToday(card, today);
                return (
                  <div
                    key={card.id}
                    className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-bold text-brand-700">
                            {card.discipline}
                          </span>
                          <span className="text-slate-400">•</span>
                          <span className="text-slate-500">{card.topic}</span>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
                              due
                                ? "bg-amber-100 text-amber-800"
                                : "bg-emerald-100 text-emerald-800"
                            }`}
                          >
                            <Calendar className="h-3 w-3" />
                            {due ? "Hoje" : card.nextReviewDate}
                          </span>
                        </div>
                        <p className="mt-1.5 text-sm font-semibold text-slate-900">
                          {card.front}
                        </p>
                        <p className="mt-1 text-xs text-slate-600">{card.back}</p>
                      </div>
                      <button
                        onClick={() => handleDeleteCard(card.id)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
