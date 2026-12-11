"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Play,
  Sparkles,
  CheckCircle2,
  XCircle,
  MinusCircle,
  Clock,
  Award,
  Loader2,
  RotateCcw,
  ShieldAlert,
  Layers,
} from "lucide-react";
import type {
  AIConfig,
  Edital,
  ExamBanca,
  ExamQuestion,
  Flashcard,
  SimuladoAnswerRecord,
  SimuladoAttempt,
} from "@/types";
import { BUILTIN_QUESTIONS } from "@/data/questions";
import { getTodayISO } from "@/lib/sm2";
import { callAI, extractJsonFromText } from "@/lib/ai-client";
import { hasAnyConfiguredProvider } from "@/lib/ai-providers";

interface SimuladosViewProps {
  activeEdital: Edital;
  customQuestions: ExamQuestion[];
  simuladoHistory: SimuladoAttempt[];
  aiConfig: AIConfig;
  onAddCustomQuestions: (questions: ExamQuestion[]) => void;
  onSaveAttempt: (attempt: SimuladoAttempt) => void;
  onCreateFlashcard: (card: Flashcard) => void;
}

export function SimuladosView({
  activeEdital,
  customQuestions,
  simuladoHistory,
  aiConfig,
  onAddCustomQuestions,
  onSaveAttempt,
  onCreateFlashcard,
}: SimuladosViewProps) {
  const allQuestions = useMemo(
    () => [...customQuestions, ...BUILTIN_QUESTIONS],
    [customQuestions]
  );

  // Setup state
  const [banca, setBanca] = useState<ExamBanca>(activeEdital.banca);
  const [disciplineFilter, setDisciplineFilter] = useState("Todas");
  const [cebraspePenalty, setCebraspePenalty] = useState(true);
  const [aiDiscipline, setAiDiscipline] = useState(
    activeEdital.disciplines[0]?.name ?? "Direito Administrativo"
  );
  const [aiTopic, setAiTopic] = useState("");
  const [aiCount, setAiCount] = useState(5);
  const [generating, setGenerating] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  // Active exam state
  const [examQuestions, setExamQuestions] = useState<ExamQuestion[] | null>(null);
  const [examTitle, setExamTitle] = useState("");
  const [answers, setAnswers] = useState<Record<string, number | null>>({});
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [finishedAttempt, setFinishedAttempt] = useState<SimuladoAttempt | null>(null);
  const [savedFlashcardIds, setSavedFlashcardIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!examQuestions || finishedAttempt) return;
    const timer = setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [examQuestions, finishedAttempt]);

  const availableForBanca = useMemo(() => {
    return allQuestions.filter(
      (q) =>
        q.banca === banca &&
        (disciplineFilter === "Todas" || q.discipline === disciplineFilter)
    );
  }, [allQuestions, banca, disciplineFilter]);

  const disciplinesForBanca = useMemo(() => {
    const set = new Set<string>();
    allQuestions
      .filter((q) => q.banca === banca)
      .forEach((q) => set.add(q.discipline));
    return Array.from(set);
  }, [allQuestions, banca]);

  function startSimulado(questions: ExamQuestion[], title: string) {
    if (questions.length === 0) return;
    setExamQuestions(questions);
    setExamTitle(title);
    setAnswers({});
    setElapsedSeconds(0);
    setFinishedAttempt(null);
  }

  function handleSelectAnswer(questionId: string, optionIdx: number | null) {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: prev[questionId] === optionIdx ? null : optionIdx,
    }));
  }

  function handleFinishExam() {
    if (!examQuestions) return;
    let correctCount = 0;
    let wrongCount = 0;
    let blankCount = 0;

    const records: SimuladoAnswerRecord[] = examQuestions.map((q) => {
      const sel = answers[q.id] ?? null;
      if (sel === null || sel === undefined) {
        blankCount += 1;
        return {
          questionId: q.id,
          discipline: q.discipline,
          selectedIndex: null,
          correctIndex: q.correctIndex,
          isCorrect: false,
        };
      }
      const isCorrect = sel === q.correctIndex;
      if (isCorrect) correctCount += 1;
      else wrongCount += 1;
      return {
        questionId: q.id,
        discipline: q.discipline,
        selectedIndex: sel,
        correctIndex: q.correctIndex,
        isCorrect,
      };
    });

    const usePenalty = banca === "cebraspe" && cebraspePenalty;
    const netScore = usePenalty ? correctCount - wrongCount : correctCount;
    const percentage = Math.max(
      0,
      Math.round((netScore / Math.max(1, examQuestions.length)) * 100)
    );

    const attempt: SimuladoAttempt = {
      id: `sim-${Date.now()}`,
      date: getTodayISO(),
      completedAt: new Date().toISOString(),
      banca,
      title: examTitle,
      cebraspePenalty: usePenalty,
      totalQuestions: examQuestions.length,
      correctCount,
      wrongCount,
      blankCount,
      netScore,
      percentage,
      durationSeconds: elapsedSeconds,
      answers: records,
    };

    onSaveAttempt(attempt);
    setFinishedAttempt(attempt);
  }

  async function handleGenerateSimuladoAI() {
    setGenerating(true);
    setAiError(null);
    try {
      const bancaRules =
        banca === "cebraspe"
          ? `Estilo CEBRASPE (CESPE): itens objetivos de julgamento "Certo" ou "Errado" (options deve ser exatamente ["Certo", "Errado"], correctIndex 0 para Certo ou 1 para Errado). Inclua pegadinhas típicas do Cebraspe (exceções legais, inversão de conceitos, palavras restritivas).`
          : `Estilo FGV: questões contextualizadas / casos práticos com 5 alternativas ("A) ...", "B) ...", "C) ...", "D) ...", "E) ...") e correctIndex de 0 a 4. Nível exigente típico da FGV.`;

      const res = await callAI({
        aiConfig,
        messages: [
          {
            role: "system",
            content:
              "Você é uma banca examinadora brasileira (Cebraspe e FGV). Gere questões inéditas de alta qualidade com gabarito comentado rigoroso. Responda SOMENTE em JSON válido.",
          },
          {
            role: "user",
            content: `Gere exatamente ${aiCount} questões para o concurso ${activeEdital.name}.
Disciplina: ${aiDiscipline}
Tópico: ${aiTopic.trim() || "Tópicos mais cobrados em prova"}
${bancaRules}

Formato JSON estrito:
[{"statement": "Enunciado completo", "options": ["..."], "correctIndex": 0, "explanation": "Comentário detalhado do gabarito com base legal/doutrinária"}]`,
          },
        ],
        temperature: 0.5,
        maxTokens: 2800,
        jsonMode: true,
      });

      const rawList = extractJsonFromText<
        Array<{
          statement: string;
          options: string[];
          correctIndex: number;
          explanation: string;
        }>
      >(res.content);

      if (!Array.isArray(rawList) || rawList.length === 0) {
        throw new Error("A IA não retornou questões válidas.");
      }

      const created: ExamQuestion[] = rawList.map((item, idx) => ({
        id: `q-ai-${Date.now()}-${idx}`,
        banca,
        discipline: aiDiscipline,
        topic: aiTopic.trim() || "Simulado IA",
        year: String(new Date().getFullYear()),
        examRef: `${banca.toUpperCase()} — Gerada por IA (${res.provider})`,
        statement: item.statement,
        options:
          banca === "cebraspe"
            ? ["Certo", "Errado"]
            : Array.isArray(item.options) && item.options.length >= 4
            ? item.options
            : ["A) —", "B) —", "C) —", "D) —", "E) —"],
        correctIndex:
          typeof item.correctIndex === "number" ? item.correctIndex : 0,
        explanation: item.explanation || "Gabarito comentado pela IA.",
      }));

      onAddCustomQuestions(created);
      startSimulado(
        created,
        `Simulado IA ${banca.toUpperCase()} — ${aiDiscipline}`
      );
    } catch (err) {
      setAiError(
        err instanceof Error ? err.message : "Erro ao gerar simulado com IA."
      );
    } finally {
      setGenerating(false);
    }
  }

  const formatTimer = (secs: number) => {
    const m = String(Math.floor(secs / 60)).padStart(2, "0");
    const s = String(secs % 60).padStart(2, "0");
    return `${m}:${s}`;
  };

  // ===================== EXAM IN PROGRESS OR RESULTS =====================
  if (examQuestions) {
    return (
      <div className="space-y-6">
        {/* Exam Sticky Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div>
            <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-bold uppercase text-brand-700">
              {banca === "cebraspe"
                ? cebraspePenalty
                  ? "Cebraspe • 1 errada anula 1 certa"
                  : "Cebraspe • Sem fator de correção"
                : "FGV • Múltipla Escolha A-E"}
            </span>
            <h1 className="mt-1 text-xl font-bold text-slate-900">{examTitle}</h1>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 rounded-xl bg-slate-100 px-3.5 py-2 font-mono text-sm font-bold text-slate-800">
              <Clock className="h-4 w-4 text-brand-600" />
              {formatTimer(elapsedSeconds)}
            </div>
            {!finishedAttempt ? (
              <button
                onClick={handleFinishExam}
                className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
              >
                Finalizar & Corrigir
              </button>
            ) : (
              <button
                onClick={() => {
                  setExamQuestions(null);
                  setFinishedAttempt(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
              >
                <RotateCcw className="h-4 w-4" />
                Novo Simulado
              </button>
            )}
          </div>
        </div>

        {/* Result Summary Banner */}
        {finishedAttempt && (
          <div className="grid grid-cols-2 gap-4 rounded-2xl border border-brand-200 bg-brand-50/60 p-5 sm:grid-cols-5">
            <div>
              <p className="text-xs font-semibold text-slate-500">Nota Líquida</p>
              <p className="mt-1 font-mono text-2xl font-bold text-brand-700">
                {finishedAttempt.netScore}/{finishedAttempt.totalQuestions}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500">Aproveitamento</p>
              <p className="mt-1 font-mono text-2xl font-bold text-slate-900">
                {finishedAttempt.percentage}%
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-emerald-700">Acertos</p>
              <p className="mt-1 font-mono text-2xl font-bold text-emerald-700">
                {finishedAttempt.correctCount}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-rose-700">Erros</p>
              <p className="mt-1 font-mono text-2xl font-bold text-rose-700">
                {finishedAttempt.wrongCount}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500">Em Branco</p>
              <p className="mt-1 font-mono text-2xl font-bold text-slate-700">
                {finishedAttempt.blankCount}
              </p>
            </div>
          </div>
        )}

        {/* Questions List */}
        <div className="space-y-4">
          {examQuestions.map((q, idx) => {
            const selected = answers[q.id] ?? null;
            return (
              <div
                key={q.id}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-brand-700">
                    Questão {idx + 1} • {q.discipline}
                  </span>
                  <span className="text-slate-500">
                    {q.examRef} ({q.year})
                  </span>
                </div>

                <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-900">
                  {q.statement}
                </p>

                <div className="mt-4 space-y-2">
                  {q.options.map((opt, oIdx) => {
                    const isSelected = selected === oIdx;
                    const isCorrectOpt = oIdx === q.correctIndex;

                    let style =
                      "border-slate-200 bg-white text-slate-800 hover:border-brand-300 hover:bg-brand-50/40";
                    if (finishedAttempt) {
                      if (isCorrectOpt) {
                        style =
                          "border-emerald-400 bg-emerald-50 text-emerald-950 font-semibold";
                      } else if (isSelected && !isCorrectOpt) {
                        style = "border-rose-400 bg-rose-50 text-rose-900";
                      } else {
                        style = "border-slate-100 bg-slate-50/60 text-slate-500";
                      }
                    } else if (isSelected) {
                      style =
                        "border-brand-600 bg-brand-50 text-brand-900 ring-1 ring-brand-600 font-semibold";
                    }

                    return (
                      <button
                        key={oIdx}
                        disabled={Boolean(finishedAttempt)}
                        onClick={() => handleSelectAnswer(q.id, oIdx)}
                        className={`flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left text-sm transition ${style}`}
                      >
                        <span>{opt}</span>
                        {finishedAttempt && isCorrectOpt && (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                        )}
                        {finishedAttempt && isSelected && !isCorrectOpt && (
                          <XCircle className="h-4 w-4 shrink-0 text-rose-600" />
                        )}
                      </button>
                    );
                  })}

                  {banca === "cebraspe" && !finishedAttempt && (
                    <button
                      onClick={() => handleSelectAnswer(q.id, null)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                        selected === null
                          ? "bg-slate-200 text-slate-800"
                          : "text-slate-500 hover:bg-slate-100"
                      }`}
                    >
                      <MinusCircle className="h-3.5 w-3.5" />
                      Deixar em branco (evita anulação)
                    </button>
                  )}
                </div>

                {finishedAttempt && (
                  <div className="mt-4 space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-700">
                    <p className="font-bold text-slate-900">
                      Gabarito Comentado: {q.options[q.correctIndex]}
                    </p>
                    <p>{q.explanation}</p>
                    <button
                      disabled={Boolean(savedFlashcardIds[q.id])}
                      onClick={() => {
                        onCreateFlashcard({
                          id: `fc-sim-${Date.now()}-${q.id}`,
                          discipline: q.discipline,
                          topic: q.topic || "Simulado",
                          front: `[${q.banca.toUpperCase()}] ${q.statement}`,
                          back: `Gabarito: ${q.options[q.correctIndex]}\n\n${q.explanation}`,
                          repetitions: 0,
                          interval: 1,
                          easeFactor: 2.5,
                          nextReviewDate: getTodayISO(),
                          lapses: 0,
                          createdAt: new Date().toISOString(),
                        });
                        setSavedFlashcardIds((prev) => ({ ...prev, [q.id]: true }));
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 transition hover:bg-amber-100 disabled:opacity-60"
                    >
                      <Layers className="h-3.5 w-3.5" />
                      {savedFlashcardIds[q.id]
                        ? "Salvo nos Flashcards SM-2!"
                        : "Transformar em Flashcard SM-2 (+10 XP)"}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // ===================== SETUP SCREEN =====================
  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
          Simulados por Banca Examinadora
        </p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">
          Treino Cebraspe & FGV
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Pratique com as regras reais de correção da banca ou gere simulados inéditos sob demanda com IA gratuita.
        </p>

        {/* Banca Cards */}
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          <button
            onClick={() => {
              setBanca("cebraspe");
              setDisciplineFilter("Todas");
            }}
            className={`rounded-2xl border p-5 text-left transition ${
              banca === "cebraspe"
                ? "border-brand-600 bg-brand-50/70 ring-1 ring-brand-600"
                : "border-slate-200 bg-slate-50/50 hover:border-slate-300"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-lg font-bold text-slate-900">
                Banca CEBRASPE (CESPE)
              </span>
              <span className="rounded-full bg-brand-100 px-2.5 py-0.5 text-xs font-bold text-brand-800">
                Certo / Errado
              </span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Itens de julgamento objetivo com suporte ao fator de correção clássico (1 errada anula 1 certa) e opção de deixar em branco.
            </p>
          </button>

          <button
            onClick={() => {
              setBanca("fgv");
              setDisciplineFilter("Todas");
            }}
            className={`rounded-2xl border p-5 text-left transition ${
              banca === "fgv"
                ? "border-brand-600 bg-brand-50/70 ring-1 ring-brand-600"
                : "border-slate-200 bg-slate-50/50 hover:border-slate-300"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-lg font-bold text-slate-900">
                Banca FGV
              </span>
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                Múltipla Escolha A-E
              </span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Questões contextualizadas, casos práticos e interpretação rigorosa com 5 alternativas e gabarito comentado.
            </p>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Local Curated Bank */}
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-6">
          <h2 className="text-lg font-bold text-slate-900">
            Banco de Questões ({banca.toUpperCase()})
          </h2>

          <div>
            <label className="text-xs font-semibold text-slate-600">
              Filtrar por disciplina
            </label>
            <select
              value={disciplineFilter}
              onChange={(e) => setDisciplineFilter(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-800"
            >
              <option value="Todas">
                Todas ({allQuestions.filter((q) => q.banca === banca).length} questões)
              </option>
              {disciplinesForBanca.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          {banca === "cebraspe" && (
            <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs">
              <input
                type="checkbox"
                checked={cebraspePenalty}
                onChange={(e) => setCebraspePenalty(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-brand-600"
              />
              <div>
                <p className="flex items-center gap-1 font-bold text-amber-950">
                  <ShieldAlert className="h-3.5 w-3.5 text-amber-700" />
                  Ativar regra Cebraspe (1 errada anula 1 certa)
                </p>
                <p className="text-amber-800">
                  Calcula a pontuação líquida descontando cada resposta incorreta.
                </p>
              </div>
            </label>
          )}

          <button
            onClick={() =>
              startSimulado(
                availableForBanca,
                `Simulado ${banca.toUpperCase()} — ${disciplineFilter}`
              )
            }
            disabled={availableForBanca.length === 0}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 py-3 text-sm font-semibold text-white shadow-sm hover:bg-brand-700 disabled:opacity-50"
          >
            <Play className="h-4 w-4" />
            Iniciar Simulado ({availableForBanca.length} questões)
          </button>
        </div>

        {/* AI Question Generator */}
        <div className="space-y-4 rounded-2xl border border-purple-200 bg-purple-50/40 p-6 lg:col-span-6">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-purple-600" />
            <h2 className="text-lg font-bold text-purple-950">
              Gerar Simulado Inédito com IA ({banca.toUpperCase()})
            </h2>
          </div>
          <p className="text-xs text-purple-900/80">
            Cria questões inéditas no estilo exato da banca selecionada usando sua API gratuita (Gemini, Groq ou OpenRouter :free) e já inicia a prova.
          </p>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-slate-700">Disciplina</label>
              <select
                value={aiDiscipline}
                onChange={(e) => setAiDiscipline(e.target.value)}
                className="mt-1 w-full rounded-xl border border-purple-200 bg-white px-3 py-2 text-sm"
              >
                {activeEdital.disciplines.map((d) => (
                  <option key={d.id} value={d.name}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">Quantidade</label>
              <select
                value={aiCount}
                onChange={(e) => setAiCount(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-purple-200 bg-white px-3 py-2 text-sm"
              >
                <option value={3}>3 questões</option>
                <option value={5}>5 questões</option>
                <option value={10}>10 questões</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700">
              Tópico específico (opcional)
            </label>
            <input
              type="text"
              value={aiTopic}
              onChange={(e) => setAiTopic(e.target.value)}
              placeholder="Ex.: Lei 14.133/2021, Crase, Inquérito Policial..."
              className="mt-1 w-full rounded-xl border border-purple-200 bg-white px-3 py-2 text-sm focus:border-purple-500 focus:outline-none"
            />
          </div>

          <button
            onClick={handleGenerateSimuladoAI}
            disabled={generating || !hasAnyConfiguredProvider(aiConfig)}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-purple-600 py-3 text-sm font-semibold text-white transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {generating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            {generating
              ? `Gerando ${aiCount} questões ${banca.toUpperCase()}...`
              : `Gerar ${aiCount} Questões ${banca.toUpperCase()} com IA`}
          </button>
          {aiError && <p className="text-xs font-medium text-rose-600">{aiError}</p>}
        </div>
      </div>

      {/* Recent Attempts */}
      {simuladoHistory.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-brand-600" />
            <h2 className="text-lg font-bold text-slate-900">
              Últimos Simulados Realizados
            </h2>
          </div>
          <div className="mt-4 divide-y divide-slate-100">
            {simuladoHistory.slice(0, 6).map((att) => (
              <div
                key={att.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
              >
                <div>
                  <p className="font-semibold text-slate-900">{att.title}</p>
                  <p className="text-xs text-slate-500">
                    {att.date} • {att.banca.toUpperCase()} • {att.correctCount} acertos,{" "}
                    {att.wrongCount} erros, {att.blankCount} em branco
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-sm font-bold text-brand-700">
                    Líquida: {att.netScore}/{att.totalQuestions}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-mono text-xs font-bold ${
                      att.percentage >= 70
                        ? "bg-emerald-100 text-emerald-800"
                        : att.percentage >= 50
                        ? "bg-amber-100 text-amber-800"
                        : "bg-rose-100 text-rose-800"
                    }`}
                  >
                    {att.percentage}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
