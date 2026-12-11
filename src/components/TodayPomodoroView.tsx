"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  Circle,
  Plus,
  Trash2,
  Flame,
  Layers,
  BookOpen,
  Clock,
  Volume2,
  VolumeX,
  ArrowRight,
  Check,
  Zap,
  Trophy,
  Sparkles,
} from "lucide-react";
import type { AppState, DailyGoal, Edital, StudySession, TabId } from "@/types";
import { getTodayISO, isDueToday } from "@/lib/sm2";
import { BUILTIN_QUESTIONS } from "@/data/questions";
import { getLevelInfo } from "@/data/lessons";

interface TodayPomodoroViewProps {
  state: AppState;
  activeEdital: Edital;
  onAddSession: (session: StudySession) => void;
  onUpdateGoals: (goals: DailyGoal[]) => void;
  onToggleSound: () => void;
  onNavigate: (tab: TabId) => void;
  onCompleteDailyChallenge: (xpReward: number) => void;
}

type TimerMode = "focus" | "short" | "long";

function playBeep() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.5);
  } catch {
    // Ignore audio errors
  }
}

export function TodayPomodoroView({
  state,
  activeEdital,
  onAddSession,
  onUpdateGoals,
  onToggleSound,
  onNavigate,
  onCompleteDailyChallenge,
}: TodayPomodoroViewProps) {
  const today = getTodayISO();
  const levelInfo = getLevelInfo(state.xp);
  const dailyQuestion = useMemo(() => {
    const daySeed = Number(today.replace(/-/g, "")) || 1;
    return BUILTIN_QUESTIONS[daySeed % BUILTIN_QUESTIONS.length];
  }, [today]);
  const [challengePick, setChallengePick] = useState<number | null>(null);
  const challengeAlreadyDone = state.dailyChallengeDoneDate === today;
  const [mode, setMode] = useState<TimerMode>("focus");
  const [selectedDiscipline, setSelectedDiscipline] = useState<string>(
    activeEdital.disciplines[0]?.name ?? "Geral"
  );
  const [secondsLeft, setSecondsLeft] = useState(state.pomodoro.focusMinutes * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [completedCycles, setCompletedCycles] = useState(0);

  const [newGoalTitle, setNewGoalTitle] = useState("");
  const [newGoalDiscipline, setNewGoalDiscipline] = useState(
    activeEdital.disciplines[0]?.name ?? "Geral"
  );
  const [sessionToast, setSessionToast] = useState<string | null>(null);

  const totalModeSeconds = useMemo(() => {
    if (mode === "focus") return state.pomodoro.focusMinutes * 60;
    if (mode === "short") return state.pomodoro.shortBreakMinutes * 60;
    return state.pomodoro.longBreakMinutes * 60;
  }, [mode, state.pomodoro]);

  // Keep selected discipline synced when active edital changes
  useEffect(() => {
    const names = activeEdital.disciplines.map((d) => d.name);
    if (names.length > 0 && !names.includes(selectedDiscipline)) {
      setSelectedDiscipline(names[0]);
      setNewGoalDiscipline(names[0]);
    }
  }, [activeEdital, selectedDiscipline]);

  // Reset timer when mode or pomodoro config changes while stopped
  useEffect(() => {
    if (!isRunning) {
      setSecondsLeft(totalModeSeconds);
    }
  }, [totalModeSeconds, isRunning]);

  const finishRef = useRef<() => void>(() => {});
  finishRef.current = () => {
    if (state.pomodoro.soundEnabled) {
      playBeep();
    }
    if (mode === "focus") {
      const nextCycles = completedCycles + 1;
      setCompletedCycles(nextCycles);
      onAddSession({
        id: `sess-${Date.now()}`,
        date: today,
        completedAt: new Date().toISOString(),
        minutes: state.pomodoro.focusMinutes,
        discipline: selectedDiscipline,
        type: "pomodoro",
      });
      setSessionToast(
        `+${state.pomodoro.focusMinutes} min registrados em ${selectedDiscipline}!`
      );
      setTimeout(() => setSessionToast(null), 4000);

      const isLong = nextCycles % state.pomodoro.cyclesBeforeLongBreak === 0;
      const nextMode: TimerMode = isLong ? "long" : "short";
      setMode(nextMode);
      setSecondsLeft(
        (isLong ? state.pomodoro.longBreakMinutes : state.pomodoro.shortBreakMinutes) * 60
      );
    } else {
      setMode("focus");
      setSecondsLeft(state.pomodoro.focusMinutes * 60);
    }
    setIsRunning(false);
  };

  useEffect(() => {
    if (!isRunning) return;
    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setTimeout(() => finishRef.current(), 0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isRunning]);

  const todayMinutes = useMemo(
    () =>
      state.studySessions
        .filter((s) => s.date === today)
        .reduce((acc, s) => acc + s.minutes, 0),
    [state.studySessions, today]
  );

  const dueFlashcards = useMemo(
    () => state.flashcards.filter((c) => isDueToday(c, today)),
    [state.flashcards, today]
  );

  const nextPendingTopics = useMemo(() => {
    const items: Array<{ discipline: string; title: string; priority: string }> = [];
    for (const d of activeEdital.disciplines) {
      for (const t of d.topics) {
        if (!t.teoria || !t.questoes) {
          items.push({ discipline: d.name, title: t.title, priority: t.priority });
        }
      }
    }
    return items.slice(0, 4);
  }, [activeEdital]);

  const todayGoals = state.dailyGoals.filter((g) => g.date === today || !g.done);
  const targetPct = Math.min(
    100,
    Math.round((todayMinutes / Math.max(1, state.dailyTargetMinutes)) * 100)
  );

  const minsDisplay = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secsDisplay = String(secondsLeft % 60).padStart(2, "0");
  const progressRatio = totalModeSeconds > 0 ? 1 - secondsLeft / totalModeSeconds : 0;
  const circleRadius = 86;
  const circumference = 2 * Math.PI * circleRadius;
  const dashOffset = circumference * (1 - progressRatio);

  function switchMode(next: TimerMode) {
    setIsRunning(false);
    setMode(next);
    if (next === "focus") setSecondsLeft(state.pomodoro.focusMinutes * 60);
    if (next === "short") setSecondsLeft(state.pomodoro.shortBreakMinutes * 60);
    if (next === "long") setSecondsLeft(state.pomodoro.longBreakMinutes * 60);
  }

  function handleRegisterManualCycle() {
    onAddSession({
      id: `sess-${Date.now()}`,
      date: today,
      completedAt: new Date().toISOString(),
      minutes: state.pomodoro.focusMinutes,
      discipline: selectedDiscipline,
      type: "manual",
    });
    setSessionToast(
      `Sessão de ${state.pomodoro.focusMinutes} min registrada em ${selectedDiscipline}!`
    );
    setTimeout(() => setSessionToast(null), 4000);
  }

  function handleAddGoal(e: React.FormEvent) {
    e.preventDefault();
    if (!newGoalTitle.trim()) return;
    const goal: DailyGoal = {
      id: `goal-${Date.now()}`,
      title: newGoalTitle.trim(),
      discipline: newGoalDiscipline,
      done: false,
      date: today,
    };
    onUpdateGoals([goal, ...state.dailyGoals]);
    setNewGoalTitle("");
  }

  function toggleGoal(id: string) {
    onUpdateGoals(
      state.dailyGoals.map((g) => (g.id === id ? { ...g, done: !g.done } : g))
    );
  }

  function removeGoal(id: string) {
    onUpdateGoals(state.dailyGoals.filter((g) => g.id !== id));
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
              Painel Diário • {activeEdital.organ}
            </p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">
              Bom estudo, {state.userName}!
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Foco ativo em <span className="font-semibold text-slate-800">{activeEdital.name}</span>{" "}
              ({activeEdital.bancaLabel}).
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => onNavigate("aula")}
              className="rounded-xl border border-purple-200 bg-purple-50 px-4 py-3 text-left transition hover:bg-purple-100"
            >
              <div className="flex items-center gap-2 text-xs font-medium text-purple-800">
                <Trophy className="h-3.5 w-3.5" />
                Nível {levelInfo.level} • {levelInfo.title}
              </div>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="font-mono text-xl font-bold text-purple-950">
                  {levelInfo.currentXp} XP
                </span>
              </div>
              <div className="mt-1.5 h-1.5 w-28 overflow-hidden rounded-full bg-purple-200">
                <div
                  className="h-full rounded-full bg-purple-600 transition-all"
                  style={{ width: `${levelInfo.progressPct}%` }}
                />
              </div>
            </button>

            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                <Clock className="h-3.5 w-3.5 text-brand-600" />
                Meta de Hoje
              </div>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="font-mono text-xl font-bold text-slate-900">
                  {todayMinutes}m
                </span>
                <span className="text-xs text-slate-500">/ {state.dailyTargetMinutes}m</span>
              </div>
              <div className="mt-1.5 h-1.5 w-28 overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-brand-600 transition-all"
                  style={{ width: `${targetPct}%` }}
                />
              </div>
            </div>

            <button
              onClick={() => onNavigate("flashcards")}
              className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-left transition hover:bg-amber-100"
            >
              <div className="flex items-center gap-2 text-xs font-medium text-amber-800">
                <Layers className="h-3.5 w-3.5" />
                Flashcards SM-2
              </div>
              <div className="mt-1 font-mono text-xl font-bold text-amber-900">
                {dueFlashcards.length}
              </div>
              <div className="text-xs text-amber-700">para revisar hoje</div>
            </button>

            <button
              onClick={() => onNavigate("simulados")}
              className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-left transition hover:bg-emerald-100"
            >
              <div className="flex items-center gap-2 text-xs font-medium text-emerald-800">
                <Flame className="h-3.5 w-3.5" />
                Simulados
              </div>
              <div className="mt-1 font-mono text-xl font-bold text-emerald-900">
                {state.simuladoHistory.length}
              </div>
              <div className="text-xs text-emerald-700">realizados</div>
            </button>
          </div>
        </div>
      </div>

      {/* Main Grid: Pomodoro + Daily Goals */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Pomodoro Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Timer Pomodoro</h2>
              <p className="text-xs text-slate-500">
                Ciclos concluídos nesta sessão: <span className="font-mono font-semibold">{completedCycles}</span>
              </p>
            </div>
            <button
              onClick={onToggleSound}
              title={state.pomodoro.soundEnabled ? "Som ativado" : "Som desativado"}
              className="rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-100"
            >
              {state.pomodoro.soundEnabled ? (
                <Volume2 className="h-4 w-4 text-brand-600" />
              ) : (
                <VolumeX className="h-4 w-4 text-slate-400" />
              )}
            </button>
          </div>

          {/* Mode Tabs */}
          <div className="mt-4 grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1">
            {(
              [
                { id: "focus", label: `Foco (${state.pomodoro.focusMinutes}m)` },
                { id: "short", label: `Curta (${state.pomodoro.shortBreakMinutes}m)` },
                { id: "long", label: `Longa (${state.pomodoro.longBreakMinutes}m)` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                onClick={() => switchMode(tab.id)}
                className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                  mode === tab.id
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Discipline Selector */}
          <div className="mt-4">
            <label className="text-xs font-medium text-slate-600">
              Disciplina em foco
            </label>
            <select
              value={selectedDiscipline}
              onChange={(e) => setSelectedDiscipline(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-800 focus:border-brand-500 focus:outline-none"
            >
              {activeEdital.disciplines.map((d) => (
                <option key={d.id} value={d.name}>
                  {d.name}
                </option>
              ))}
              <option value="Revisão Geral">Revisão Geral</option>
            </select>
          </div>

          {/* Circular Timer */}
          <div className="my-6 flex justify-center">
            <div className="relative flex h-52 w-52 items-center justify-center">
              <svg className="h-full w-full -rotate-90" viewBox="0 0 200 200">
                <circle
                  cx="100"
                  cy="100"
                  r={circleRadius}
                  fill="none"
                  stroke="#e2e8f0"
                  strokeWidth="10"
                />
                <circle
                  cx="100"
                  cy="100"
                  r={circleRadius}
                  fill="none"
                  stroke={mode === "focus" ? "#2563eb" : "#059669"}
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  className="transition-all duration-500"
                />
              </svg>
              <div className="absolute flex flex-col items-center">
                <span className="font-mono text-4xl font-bold tracking-tight text-slate-900">
                  {minsDisplay}:{secsDisplay}
                </span>
                <span className="mt-1 text-xs font-medium uppercase tracking-wider text-slate-500">
                  {mode === "focus" ? "Em Foco" : mode === "short" ? "Pausa Curta" : "Pausa Longa"}
                </span>
              </div>
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center justify-center gap-3">
            <button
              onClick={() => setIsRunning((r) => !r)}
              className={`inline-flex items-center gap-2 rounded-xl px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition ${
                isRunning
                  ? "bg-amber-600 hover:bg-amber-700"
                  : "bg-brand-600 hover:bg-brand-700"
              }`}
            >
              {isRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {isRunning ? "Pausar" : "Iniciar"}
            </button>
            <button
              onClick={() => {
                setIsRunning(false);
                setSecondsLeft(totalModeSeconds);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
            >
              <RotateCcw className="h-4 w-4" />
              Zerar
            </button>
            <button
              onClick={handleRegisterManualCycle}
              title="Registrar ciclo concluído agora"
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-100"
            >
              <Check className="h-4 w-4" />
              +{state.pomodoro.focusMinutes}m
            </button>
          </div>

          {sessionToast && (
            <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-center text-xs font-semibold text-emerald-800">
              {sessionToast}
            </div>
          )}
        </div>

        {/* Right Column: Desafio Relâmpago + Goals + Next Edital Topics */}
        <div className="space-y-6 lg:col-span-7">
          {/* Desafio Relâmpago Interativo */}
          <div className="rounded-2xl border border-brand-200 bg-gradient-to-br from-brand-50/70 via-white to-purple-50/40 p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-600 text-white">
                  <Zap className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Desafio Relâmpago do Dia ({dailyQuestion.banca.toUpperCase()})
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    {dailyQuestion.discipline} • Quebre a inércia em 30 segundos (+30 XP)
                  </p>
                </div>
              </div>
              <button
                onClick={() => onNavigate("aula")}
                className="inline-flex items-center gap-1 rounded-lg bg-purple-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-purple-700"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Aulas Interativas
              </button>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-slate-800">
              {dailyQuestion.statement}
            </p>

            <div className="mt-3 flex flex-wrap gap-2">
              {dailyQuestion.options.map((opt, idx) => {
                const answered = challengePick !== null;
                const isCorrect = idx === dailyQuestion.correctIndex;
                const isSelected = challengePick === idx;
                let cls =
                  "border-slate-200 bg-white text-slate-800 hover:border-brand-400 hover:bg-brand-50";
                if (answered) {
                  if (isCorrect) cls = "border-emerald-400 bg-emerald-50 font-bold text-emerald-900";
                  else if (isSelected) cls = "border-rose-400 bg-rose-50 text-rose-900";
                  else cls = "border-slate-100 bg-slate-50 text-slate-400";
                }
                return (
                  <button
                    key={idx}
                    disabled={answered}
                    onClick={() => {
                      setChallengePick(idx);
                      if (!challengeAlreadyDone) {
                        onCompleteDailyChallenge(isCorrect ? 30 : 15);
                      }
                    }}
                    className={`rounded-xl border px-3.5 py-2 text-left text-xs font-semibold transition ${cls}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>

            {challengePick !== null && (
              <div className="mt-3 rounded-xl border border-slate-200 bg-white/90 p-3 text-xs leading-relaxed text-slate-700">
                <span className="font-bold text-slate-900">
                  {challengePick === dailyQuestion.correctIndex
                    ? "Na mosca! (+30 XP) "
                    : "Quase! (+15 XP pelo treino) "}
                </span>
                {dailyQuestion.explanation}
              </div>
            )}
          </div>

          {/* Metas de Hoje */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Metas de Hoje</h2>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                {todayGoals.filter((g) => g.done).length}/{todayGoals.length} concluídas
              </span>
            </div>

            <form onSubmit={handleAddGoal} className="mt-4 flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={newGoalTitle}
                onChange={(e) => setNewGoalTitle(e.target.value)}
                placeholder="Ex.: Resolver 20 questões Cebraspe de Atos Administrativos..."
                className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              />
              <select
                value={newGoalDiscipline}
                onChange={(e) => setNewGoalDiscipline(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 focus:border-brand-500 focus:outline-none"
              >
                {activeEdital.disciplines.map((d) => (
                  <option key={d.id} value={d.name}>
                    {d.name}
                  </option>
                ))}
                <option value="Revisão Geral">Revisão Geral</option>
              </select>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                <Plus className="h-4 w-4" />
                Adicionar
              </button>
            </form>

            <div className="mt-4 space-y-2">
              {todayGoals.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-400">
                  Nenhuma meta cadastrada para hoje. Adicione sua primeira meta acima!
                </p>
              ) : (
                todayGoals.map((goal) => (
                  <div
                    key={goal.id}
                    className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition ${
                      goal.done
                        ? "border-emerald-100 bg-emerald-50/50"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <button
                      onClick={() => toggleGoal(goal.id)}
                      className="flex flex-1 items-center gap-3 text-left"
                    >
                      {goal.done ? (
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                      ) : (
                        <Circle className="h-5 w-5 shrink-0 text-slate-300" />
                      )}
                      <div>
                        <p
                          className={`text-sm font-medium ${
                            goal.done ? "text-slate-400 line-through" : "text-slate-800"
                          }`}
                        >
                          {goal.title}
                        </p>
                        <span className="text-xs text-slate-500">{goal.discipline}</span>
                      </div>
                    </button>
                    <button
                      onClick={() => removeGoal(goal.id)}
                      className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Próximos Tópicos do Edital */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-brand-600" />
                <h2 className="text-lg font-bold text-slate-900">
                  Próximos Tópicos do Edital
                </h2>
              </div>
              <button
                onClick={() => onNavigate("edital")}
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
              >
                Abrir Edital Verticalizado
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {nextPendingTopics.map((item, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-semibold text-brand-700">
                      {item.discipline}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                        item.priority === "alta"
                          ? "bg-rose-100 text-rose-700"
                          : item.priority === "media"
                          ? "bg-amber-100 text-amber-700"
                          : "bg-slate-200 text-slate-600"
                      }`}
                    >
                      {item.priority}
                    </span>
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-sm font-medium text-slate-800">
                    {item.title}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
