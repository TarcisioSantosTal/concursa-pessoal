"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Sparkles,
  Play,
  CheckCircle2,
  XCircle,
  ArrowRight,
  ArrowLeft,
  AlertTriangle,
  Lightbulb,
  Layers,
  Trophy,
  Loader2,
  BookOpen,
  RotateCcw,
} from "lucide-react";
import type {
  AIConfig,
  Edital,
  Flashcard,
  InteractiveLesson,
} from "@/types";
import { PRESET_INTERACTIVE_LESSONS } from "@/data/lessons";
import { callAI, extractJsonFromText } from "@/lib/ai-client";
import { hasAnyConfiguredProvider } from "@/lib/ai-providers";
import { getTodayISO } from "@/lib/sm2";

interface AulaInterativaViewProps {
  activeEdital: Edital;
  aiConfig: AIConfig;
  customLessons: InteractiveLesson[];
  completedLessonIds: string[];
  prefillTopic?: { discipline: string; topic: string } | null;
  onClearPrefill?: () => void;
  onAddCustomLesson: (lesson: InteractiveLesson) => void;
  onCompleteLesson: (lessonId: string, xpReward: number) => void;
  onCreateFlashcard: (card: Flashcard) => void;
}

type LessonStep = 1 | 2 | 3 | 4 | 5; // 5 = conclusão

export function AulaInterativaView({
  activeEdital,
  aiConfig,
  customLessons,
  completedLessonIds,
  prefillTopic,
  onClearPrefill,
  onAddCustomLesson,
  onCompleteLesson,
  onCreateFlashcard,
}: AulaInterativaViewProps) {
  const allLessons = useMemo(
    () => [...customLessons, ...PRESET_INTERACTIVE_LESSONS],
    [customLessons]
  );

  const [activeLesson, setActiveLesson] = useState<InteractiveLesson | null>(null);
  const [step, setStep] = useState<LessonStep>(1);

  // Interactive states inside the 4-step lesson
  const [revealedLetters, setRevealedLetters] = useState<Record<number, boolean>>({});
  const [revealedTraps, setRevealedTraps] = useState<Record<number, boolean>>({});
  const [quizSelections, setQuizSelections] = useState<Record<number, number>>({});
  const [savedCardKeys, setSavedCardKeys] = useState<Record<string, boolean>>({});
  const [clozeSelected, setClozeSelected] = useState<string | null>(null);
  const [clozeChecked, setClozeChecked] = useState(false);

  // AI Lesson generator
  const [genDiscipline, setGenDiscipline] = useState(
    activeEdital.disciplines[0]?.name ?? "Direito Administrativo"
  );
  const [genTopic, setGenTopic] = useState("");
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  useEffect(() => {
    if (prefillTopic) {
      setGenDiscipline(prefillTopic.discipline);
      setGenTopic(prefillTopic.topic);
      // If there's a matching preset lesson, highlight or open it; otherwise keep ready to generate
      const match = allLessons.find(
        (l) =>
          l.topic.toLowerCase().includes(prefillTopic.topic.toLowerCase().slice(0, 14)) ||
          prefillTopic.topic.toLowerCase().includes(l.topic.toLowerCase().slice(0, 14))
      );
      if (match) {
        startLesson(match);
      }
      onClearPrefill?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefillTopic]);

  function startLesson(lesson: InteractiveLesson) {
    setActiveLesson(lesson);
    setStep(1);
    setRevealedLetters({});
    setRevealedTraps({});
    setQuizSelections({});
    setSavedCardKeys({});
    setClozeSelected(null);
    setClozeChecked(false);
  }

  function handleSaveQuizAsFlashcard(
    lesson: InteractiveLesson,
    qIdx: number,
    front: string,
    back: string
  ) {
    const key = `${lesson.id}-q-${qIdx}`;
    if (savedCardKeys[key]) return;
    onCreateFlashcard({
      id: `fc-lesson-${Date.now()}-${qIdx}`,
      discipline: lesson.discipline,
      topic: lesson.topic,
      front,
      back,
      repetitions: 0,
      interval: 1,
      easeFactor: 2.5,
      nextReviewDate: getTodayISO(),
      lapses: 0,
      createdAt: new Date().toISOString(),
    });
    setSavedCardKeys((prev) => ({ ...prev, [key]: true }));
  }

  function handleFinishLesson() {
    if (!activeLesson) return;
    const alreadyDone = completedLessonIds.includes(activeLesson.id);
    onCompleteLesson(activeLesson.id, alreadyDone ? 15 : 60);
    setStep(5);
  }

  async function handleGenerateInteractiveLesson(e: React.FormEvent) {
    e.preventDefault();
    if (!genTopic.trim()) return;
    setGenerating(true);
    setGenError(null);
    try {
      const res = await callAI({
        aiConfig,
        messages: [
          {
            role: "system",
            content:
              "Você é um designer instrucional especialista em concursos públicos brasileiros (Cebraspe e FGV). Crie aulas interativas curtas, didáticas e rigorosas em JSON estrito.",
          },
          {
            role: "user",
            content: `Crie uma aula interativa completa para o concurso ${activeEdital.name} (${activeEdital.bancaLabel}) sobre:
Disciplina: ${genDiscipline}
Tópico: ${genTopic.trim()}

Retorne SOMENTE um objeto JSON válido com este formato exato:
{
  "bancaTip": "Dica prática de como Cebraspe/FGV cobram este assunto",
  "summaryBlocks": [
    {"heading": "1. Conceito essencial", "body": "Explicação clara e direta"},
    {"heading": "2. Regras e exceções", "body": "Pontos mais cobrados"}
  ],
  "mnemonic": {
    "acronym": "SIGLA",
    "title": "Mnemônico para fixar",
    "letters": [{"letter": "S", "meaning": "Significado"}]
  },
  "traps": [
    {"myth": "Afirmação falsa típica de pegadinha", "truth": "Explicação curta de por que é falsa"},
    {"myth": "Outra pegadinha comum", "truth": "Correção objetiva"}
  ],
  "quiz": [
    {"question": "(Estilo Cebraspe) Item Certo/Errado", "options": ["Certo", "Errado"], "correctIndex": 0, "explanation": "Explicação do gabarito"},
    {"question": "(Estilo FGV) Questão contextualizada", "options": ["A) ...", "B) ...", "C) ...", "D) ..."], "correctIndex": 1, "explanation": "Explicação do gabarito"}
  ],
  "cloze": {
    "prompt": "Complete a regra-chave:",
    "sentenceBefore": "Parte inicial da frase ",
    "sentenceAfter": " parte final da frase.",
    "answer": "palavra-chave",
    "wordBank": ["palavra-chave", "distrator 1", "distrator 2", "distrator 3"],
    "explanation": "Por que essa é a resposta correta."
  }
}`,
          },
        ],
        temperature: 0.4,
        maxTokens: 2800,
        jsonMode: true,
      });

      const parsed = extractJsonFromText<Omit<InteractiveLesson, "id" | "discipline" | "topic" | "durationMinutes" | "source">>(
        res.content
      );

      if (!parsed || !Array.isArray(parsed.summaryBlocks) || !Array.isArray(parsed.quiz)) {
        throw new Error("A IA retornou um formato inesperado para a aula.");
      }

      const created: InteractiveLesson = {
        id: `lesson-ai-${Date.now()}`,
        discipline: genDiscipline,
        topic: genTopic.trim(),
        bancaTip: parsed.bancaTip || "Foco nas exceções e jurisprudência cobradas pela banca.",
        durationMinutes: 6,
        summaryBlocks: parsed.summaryBlocks,
        mnemonic: parsed.mnemonic,
        traps: Array.isArray(parsed.traps) ? parsed.traps : [],
        quiz: parsed.quiz,
        cloze: parsed.cloze || {
          prompt: "Fixação ativa:",
          sentenceBefore: "O domínio de ",
          sentenceAfter: " exige revisão periódica e resolução de questões.",
          answer: genTopic.trim(),
          wordBank: [genTopic.trim(), "leitura passiva", "improviso"],
          explanation: "Estudo ativo acelera a retenção de longo prazo.",
        },
        source: "ai",
      };

      onAddCustomLesson(created);
      setGenTopic("");
      startLesson(created);
    } catch (err) {
      setGenError(err instanceof Error ? err.message : "Erro ao criar aula com IA.");
    } finally {
      setGenerating(false);
    }
  }

  // ===================== ACTIVE 4-STEP INTERACTIVE LESSON =====================
  if (activeLesson) {
    const progressPct = step === 5 ? 100 : Math.round((step / 4) * 100);
    const quizAnsweredCount = Object.keys(quizSelections).length;
    const quizCorrectCount = activeLesson.quiz.filter(
      (q, i) => quizSelections[i] === q.correctIndex
    ).length;

    return (
      <div className="mx-auto max-w-3xl space-y-6">
        {/* Top Progress Header */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              onClick={() => setActiveLesson(null)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900"
            >
              <ArrowLeft className="h-4 w-4" />
              Voltar para Trilhas
            </button>
            <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700">
              {activeLesson.discipline}
            </span>
          </div>

          <h1 className="mt-2 text-xl font-bold text-slate-900">
            {activeLesson.topic}
          </h1>

          {/* 4-Step Progress Bar */}
          <div className="mt-4">
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
              <span>
                {step === 5
                  ? "Aula Concluída!"
                  : `Etapa ${step} de 4 — ${
                      step === 1
                        ? "Conceito & Mnemônico"
                        : step === 2
                        ? "Radar de Pegadinhas"
                        : step === 3
                        ? "Prática Guiada"
                        : "Fixação Ativa (Lacuna)"
                    }`}
              </span>
              <span className="font-mono text-brand-700">{progressPct}%</span>
            </div>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-brand-600 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* STEP 1: Concepts & Interactive Mnemonic */}
        {step === 1 && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-sm text-amber-950">
              <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-800">
                <Lightbulb className="h-4 w-4" />
                Radar da Banca
              </p>
              <p className="mt-1 leading-relaxed">{activeLesson.bancaTip}</p>
            </div>

            <div className="space-y-3">
              {activeLesson.summaryBlocks.map((block, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <h2 className="text-base font-bold text-slate-900">
                    {block.heading}
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                    {block.body}
                  </p>
                </div>
              ))}
            </div>

            {activeLesson.mnemonic && activeLesson.mnemonic.letters.length > 0 && (
              <div className="rounded-2xl border border-brand-200 bg-brand-50/50 p-5">
                <p className="text-xs font-bold uppercase tracking-wider text-brand-700">
                  Mnemônico Interativo — {activeLesson.mnemonic.acronym}
                </p>
                <p className="mt-0.5 text-sm font-semibold text-slate-800">
                  {activeLesson.mnemonic.title}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {activeLesson.mnemonic.letters.map((item, idx) => {
                    const open = Boolean(revealedLetters[idx]);
                    return (
                      <button
                        key={idx}
                        onClick={() =>
                          setRevealedLetters((prev) => ({
                            ...prev,
                            [idx]: !prev[idx],
                          }))
                        }
                        className={`rounded-xl border px-4 py-2.5 text-left transition ${
                          open
                            ? "border-brand-600 bg-white text-slate-900 shadow-sm"
                            : "border-brand-300 bg-brand-600 text-white hover:bg-brand-700"
                        }`}
                      >
                        <span className="font-mono text-base font-extrabold">
                          {item.letter}
                        </span>
                        {open ? (
                          <span className="ml-2 text-xs font-medium text-slate-700">
                            {item.meaning}
                          </span>
                        ) : (
                          <span className="ml-2 text-[11px] opacity-85">
                            clique p/ revelar
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex justify-end">
              <button
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-brand-700"
              >
                Ir para Pegadinhas de Banca
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: Interactive Exam Traps (Flip Cards) */}
        {step === 2 && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-2 text-rose-600">
                <AlertTriangle className="h-5 w-5" />
                <h2 className="text-lg font-bold text-slate-900">
                  Desmascare as Pegadinhas da Banca
                </h2>
              </div>
              <p className="mt-1 text-sm text-slate-600">
                Leia cada afirmação abaixo, pense por 3 segundos por que ela está errada e clique no cartão para conferir a verdade de prova.
              </p>

              <div className="mt-4 space-y-3">
                {activeLesson.traps.map((trap, idx) => {
                  const open = Boolean(revealedTraps[idx]);
                  return (
                    <button
                      key={idx}
                      onClick={() =>
                        setRevealedTraps((prev) => ({
                          ...prev,
                          [idx]: !prev[idx],
                        }))
                      }
                      className={`w-full rounded-xl border p-4 text-left transition ${
                        open
                          ? "border-emerald-300 bg-emerald-50/70"
                          : "border-rose-200 bg-rose-50/50 hover:border-rose-300"
                      }`}
                    >
                      <p className="text-[11px] font-bold uppercase tracking-wider text-rose-700">
                        Pegadinha #{idx + 1} (clique para revelar)
                      </p>
                      <p className="mt-1 text-sm font-semibold text-slate-900">
                        &ldquo;{trap.myth}&rdquo;
                      </p>
                      {open && (
                        <div className="mt-3 rounded-lg bg-white p-3 text-xs font-medium leading-relaxed text-emerald-900 shadow-sm">
                          {trap.truth}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between">
              <button
                onClick={() => setStep(1)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                <ArrowLeft className="h-4 w-4" />
                Voltar
              </button>
              <button
                onClick={() => setStep(3)}
                className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-brand-700"
              >
                Praticar com Micro-Quiz
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: Guided Micro-Quiz with 1-click Flashcard Save */}
        {step === 3 && (
          <div className="space-y-4">
            {activeLesson.quiz.map((q, qIdx) => {
              const selected = quizSelections[qIdx];
              const answered = selected !== undefined;
              const isCorrect = selected === q.correctIndex;
              const cardKey = `${activeLesson.id}-q-${qIdx}`;

              return (
                <div
                  key={qIdx}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                >
                  <p className="text-xs font-bold uppercase tracking-wider text-brand-700">
                    Prática Guiada • Questão {qIdx + 1} de {activeLesson.quiz.length}
                  </p>
                  <p className="mt-2 text-sm font-semibold leading-relaxed text-slate-900">
                    {q.question}
                  </p>

                  <div className="mt-4 space-y-2">
                    {q.options.map((opt, oIdx) => {
                      let cls =
                        "border-slate-200 bg-white text-slate-800 hover:border-brand-300 hover:bg-brand-50/40";
                      if (answered) {
                        if (oIdx === q.correctIndex) {
                          cls =
                            "border-emerald-400 bg-emerald-50 font-semibold text-emerald-950";
                        } else if (oIdx === selected) {
                          cls = "border-rose-400 bg-rose-50 text-rose-900";
                        } else {
                          cls = "border-slate-100 bg-slate-50 text-slate-400";
                        }
                      }
                      return (
                        <button
                          key={oIdx}
                          disabled={answered}
                          onClick={() =>
                            setQuizSelections((prev) => ({
                              ...prev,
                              [qIdx]: oIdx,
                            }))
                          }
                          className={`flex w-full items-center justify-between gap-2 rounded-xl border px-4 py-3 text-left text-sm transition ${cls}`}
                        >
                          <span>{opt}</span>
                          {answered && oIdx === q.correctIndex && (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                          )}
                          {answered &&
                            oIdx === selected &&
                            oIdx !== q.correctIndex && (
                              <XCircle className="h-4 w-4 shrink-0 text-rose-600" />
                            )}
                        </button>
                      );
                    })}
                  </div>

                  {answered && (
                    <div className="mt-4 space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
                      <p
                        className={`font-bold ${
                          isCorrect ? "text-emerald-700" : "text-rose-700"
                        }`}
                      >
                        {isCorrect
                          ? "Acertou! Excelente reflexo de prova."
                          : "Quase! Veja o fundamento para nunca mais errar:"}
                      </p>
                      <p className="leading-relaxed text-slate-700">
                        {q.explanation}
                      </p>
                      <button
                        onClick={() =>
                          handleSaveQuizAsFlashcard(
                            activeLesson,
                            qIdx,
                            q.question,
                            `Gabarito: ${q.options[q.correctIndex]}\n\n${q.explanation}`
                          )
                        }
                        disabled={Boolean(savedCardKeys[cardKey])}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 transition hover:bg-amber-100 disabled:opacity-60"
                      >
                        <Layers className="h-3.5 w-3.5" />
                        {savedCardKeys[cardKey]
                          ? "Salvo nos Flashcards SM-2!"
                          : "Transformar em Flashcard SM-2"}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}

            <div className="flex items-center justify-between">
              <button
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                <ArrowLeft className="h-4 w-4" />
                Voltar
              </button>
              <button
                onClick={() => setStep(4)}
                className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-brand-700"
              >
                Etapa Final: Fixação Ativa ({quizCorrectCount}/{activeLesson.quiz.length})
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: Active Recall Fill-in-the-Blank */}
        {step === 4 && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <p className="text-xs font-bold uppercase tracking-wider text-brand-700">
                Etapa 4 • Fixação Ativa (Complete a Lacuna)
              </p>
              <h2 className="mt-1 text-base font-bold text-slate-900">
                {activeLesson.cloze.prompt}
              </h2>

              <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-5 text-base leading-relaxed text-slate-800">
                {activeLesson.cloze.sentenceBefore}
                <span
                  className={`mx-1 inline-block min-w-[110px] rounded-lg border-2 px-3 py-0.5 text-center font-mono text-sm font-bold ${
                    !clozeSelected
                      ? "border-dashed border-brand-400 bg-white text-brand-500"
                      : !clozeChecked
                      ? "border-brand-600 bg-brand-50 text-brand-900"
                      : clozeSelected === activeLesson.cloze.answer
                      ? "border-emerald-500 bg-emerald-100 text-emerald-900"
                      : "border-rose-500 bg-rose-100 text-rose-900"
                  }`}
                >
                  {clozeSelected ?? "________"}
                </span>
                {activeLesson.cloze.sentenceAfter}
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {activeLesson.cloze.wordBank.map((word) => (
                  <button
                    key={word}
                    disabled={clozeChecked}
                    onClick={() => setClozeSelected(word)}
                    className={`rounded-xl border px-4 py-2 text-sm font-semibold transition ${
                      clozeSelected === word
                        ? "border-brand-600 bg-brand-600 text-white"
                        : "border-slate-200 bg-white text-slate-700 hover:border-brand-300"
                    }`}
                  >
                    {word}
                  </button>
                ))}
              </div>

              {clozeChecked && (
                <div
                  className={`mt-4 rounded-xl p-4 text-xs leading-relaxed ${
                    clozeSelected === activeLesson.cloze.answer
                      ? "border border-emerald-200 bg-emerald-50 text-emerald-900"
                      : "border border-amber-200 bg-amber-50 text-amber-950"
                  }`}
                >
                  <p className="font-bold">
                    {clozeSelected === activeLesson.cloze.answer
                      ? "Perfeito! Conceito fixado com precisão."
                      : `A resposta exata é "${activeLesson.cloze.answer}".`}
                  </p>
                  <p className="mt-1">{activeLesson.cloze.explanation}</p>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between">
              <button
                onClick={() => setStep(3)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                <ArrowLeft className="h-4 w-4" />
                Voltar
              </button>
              {!clozeChecked ? (
                <button
                  onClick={() => setClozeChecked(true)}
                  disabled={!clozeSelected}
                  className="rounded-xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  Verificar Resposta
                </button>
              ) : (
                <button
                  onClick={handleFinishLesson}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
                >
                  <Trophy className="h-4 w-4" />
                  Concluir Aula (+60 XP)
                </button>
              )}
            </div>
          </div>
        )}

        {/* STEP 5: Completion Screen */}
        {step === 5 && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-8 text-center">
            <Trophy className="mx-auto h-12 w-12 text-emerald-600" />
            <h2 className="mt-3 text-2xl font-bold text-emerald-950">
              Aula Interativa Concluída!
            </h2>
            <p className="mt-1 text-sm text-emerald-800">
              Você concluiu todas as 4 etapas de{" "}
              <strong>{activeLesson.topic}</strong> ({quizAnsweredCount} questões praticadas,{" "}
              {quizCorrectCount} acertos) e ganhou XP na sua jornada!
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                onClick={() => startLesson(activeLesson)}
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-300 bg-white px-4 py-2.5 text-sm font-semibold text-emerald-800 hover:bg-emerald-100"
              >
                <RotateCcw className="h-4 w-4" />
                Refazer Aula
              </button>
              <button
                onClick={() => setActiveLesson(null)}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                Escolher Próxima Aula
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ===================== CATALOG & AI LESSON GENERATOR =====================
  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
          Dinâmica de Ensino Ativo • 4 Etapas Guiadas
        </p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">
          Aulas Interativas
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Aprenda de forma ativa: <strong>1) Conceito + Mnemônico clicável</strong> →{" "}
          <strong>2) Pegadinhas da banca</strong> → <strong>3) Micro-Quiz comentado</strong> →{" "}
          <strong>4) Fixação por lacuna</strong>. Ganhe <strong>+60 XP</strong> por aula concluída!
        </p>

        {/* AI Interactive Lesson Generator */}
        <form
          onSubmit={handleGenerateInteractiveLesson}
          className="mt-5 flex flex-col gap-2 rounded-xl border border-purple-200 bg-purple-50/50 p-4 md:flex-row"
        >
          <select
            value={genDiscipline}
            onChange={(e) => setGenDiscipline(e.target.value)}
            className="rounded-xl border border-purple-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700"
          >
            {activeEdital.disciplines.map((d) => (
              <option key={d.id} value={d.name}>
                {d.name}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={genTopic}
            onChange={(e) => setGenTopic(e.target.value)}
            placeholder="Qual tópico do edital você quer transformar em Aula Interativa com IA?"
            className="flex-1 rounded-xl border border-purple-200 bg-white px-3.5 py-2.5 text-sm focus:border-purple-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={generating || !genTopic.trim() || !hasAnyConfiguredProvider(aiConfig)}
            title={
              hasAnyConfiguredProvider(aiConfig)
                ? "Criar aula interativa completa com IA"
                : "Configure uma API gratuita em Configurações para gerar aulas ilimitadas"
            }
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-purple-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {generating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            {generating ? "Montando aula..." : "Criar Aula com IA"}
          </button>
        </form>
        {genError && <p className="mt-2 text-xs font-medium text-rose-600">{genError}</p>}
      </div>

      {/* Lessons Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {allLessons.map((lesson) => {
          const done = completedLessonIds.includes(lesson.id);
          return (
            <div
              key={lesson.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-brand-300"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-bold text-brand-700">
                    {lesson.discipline}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {lesson.source === "ai" && (
                      <span className="rounded-full bg-purple-100 px-2 py-0.5 text-[10px] font-bold uppercase text-purple-700">
                        IA
                      </span>
                    )}
                    {done && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                        <CheckCircle2 className="h-3 w-3" />
                        Concluída
                      </span>
                    )}
                  </div>
                </div>

                <h2 className="mt-2.5 text-base font-bold text-slate-900">
                  {lesson.topic}
                </h2>
                <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600">
                  {lesson.bancaTip}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                  <BookOpen className="h-3.5 w-3.5" />~{lesson.durationMinutes} min • 4 etapas
                </span>
                <button
                  onClick={() => startLesson(lesson)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-600"
                >
                  <Play className="h-3.5 w-3.5" />
                  {done ? "Revisar Aula" : "Iniciar Aula"}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
