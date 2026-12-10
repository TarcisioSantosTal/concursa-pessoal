"use client";

import React, { useMemo } from "react";
import {
  BarChart3,
  Clock,
  Target,
  Layers,
  Award,
  TrendingUp,
} from "lucide-react";
import type { AppState, Edital } from "@/types";
import { addDaysISO, getTodayISO } from "@/lib/sm2";

interface DesempenhoViewProps {
  state: AppState;
  activeEdital: Edital;
}

export function DesempenhoView({ state, activeEdital }: DesempenhoViewProps) {
  const today = getTodayISO();

  const totalMinutes = useMemo(
    () => state.studySessions.reduce((acc, s) => acc + s.minutes, 0),
    [state.studySessions]
  );

  // Last 7 days bar chart data
  const last7Days = useMemo(() => {
    const days: Array<{ date: string; label: string; minutes: number }> = [];
    for (let i = 6; i >= 0; i--) {
      const iso = addDaysISO(today, -i);
      const mins = state.studySessions
        .filter((s) => s.date === iso)
        .reduce((acc, s) => acc + s.minutes, 0);
      const [, m, d] = iso.split("-");
      days.push({ date: iso, label: `${d}/${m}`, minutes: mins });
    }
    return days;
  }, [state.studySessions, today]);

  const maxDayMinutes = Math.max(
    state.dailyTargetMinutes,
    ...last7Days.map((d) => d.minutes),
    60
  );

  // Simulados stats by banca
  const bancaStats = useMemo(() => {
    const calc = (banca: "cebraspe" | "fgv") => {
      const list = state.simuladoHistory.filter((a) => a.banca === banca);
      const totalQ = list.reduce((acc, a) => acc + a.totalQuestions, 0);
      const totalCorrect = list.reduce((acc, a) => acc + a.correctCount, 0);
      const avgPct =
        list.length > 0
          ? Math.round(list.reduce((acc, a) => acc + a.percentage, 0) / list.length)
          : 0;
      return { count: list.length, totalQ, totalCorrect, avgPct };
    };
    return {
      cebraspe: calc("cebraspe"),
      fgv: calc("fgv"),
    };
  }, [state.simuladoHistory]);

  const totalQuestionsAnswered = useMemo(
    () => state.simuladoHistory.reduce((acc, a) => acc + a.totalQuestions, 0),
    [state.simuladoHistory]
  );

  const avgSimuladoPct = useMemo(() => {
    if (state.simuladoHistory.length === 0) return 0;
    return Math.round(
      state.simuladoHistory.reduce((acc, a) => acc + a.percentage, 0) /
        state.simuladoHistory.length
    );
  }, [state.simuladoHistory]);

  const masteredCards = useMemo(
    () => state.flashcards.filter((c) => c.interval >= 6).length,
    [state.flashcards]
  );

  const editalDisciplineProgress = useMemo(() => {
    return activeEdital.disciplines.map((d) => {
      const total = d.topics.length * 4;
      const done = d.topics.reduce(
        (acc, t) =>
          acc + [t.teoria, t.revisao1, t.revisao2, t.questoes].filter(Boolean).length,
        0
      );
      const pct = total > 0 ? Math.round((done / total) * 100) : 0;
      const studyMins = state.studySessions
        .filter((s) => s.discipline === d.name)
        .reduce((acc, s) => acc + s.minutes, 0);
      return { name: d.name, pct, studyMins, topicsCount: d.topics.length };
    });
  }, [activeEdital, state.studySessions]);

  const hoursFormatted = `${Math.floor(totalMinutes / 60)}h ${totalMinutes % 60}m`;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
          Painel Analítico de Evolução
        </p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">Desempenho</h1>
        <p className="mt-1 text-sm text-slate-600">
          Métricas consolidadas das suas sessões Pomodoro, simulados Cebraspe/FGV, flashcards SM-2 e progresso no edital.
        </p>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Tempo Total Estudado</span>
            <Clock className="h-4 w-4 text-brand-600" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-900">
            {hoursFormatted}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {state.studySessions.length} sessões registradas
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Aproveitamento Médio</span>
            <Target className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-900">
            {avgSimuladoPct}%
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {totalQuestionsAnswered} questões em {state.simuladoHistory.length} simulados
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Flashcards Consolidados</span>
            <Layers className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-900">
            {masteredCards}/{state.flashcards.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">intervalo SM-2 ≥ 6 dias</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Resumos Criados</span>
            <TrendingUp className="h-4 w-4 text-purple-600" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-900">
            {state.summaries.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">caderno pessoal salvo</p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* 7-Day Study Chart */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-brand-600" />
              <h2 className="text-base font-bold text-slate-900">
                Estudo nos Últimos 7 Dias (minutos)
              </h2>
            </div>
            <span className="text-xs text-slate-500">
              Meta diária: {state.dailyTargetMinutes}m
            </span>
          </div>

          <div className="mt-6 flex h-48 items-end justify-between gap-2">
            {last7Days.map((day) => {
              const heightPct = Math.max(
                4,
                Math.round((day.minutes / maxDayMinutes) * 100)
              );
              const hitGoal = day.minutes >= state.dailyTargetMinutes;
              return (
                <div
                  key={day.date}
                  className="flex flex-1 flex-col items-center gap-2"
                >
                  <span className="font-mono text-[11px] font-semibold text-slate-600">
                    {day.minutes}m
                  </span>
                  <div className="flex h-36 w-full items-end justify-center rounded-xl bg-slate-100/70 p-1">
                    <div
                      className={`w-full max-w-[36px] rounded-lg transition-all ${
                        hitGoal ? "bg-emerald-500" : "bg-brand-600"
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="font-mono text-xs text-slate-500">
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Cebraspe vs FGV */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5">
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-brand-600" />
            <h2 className="text-base font-bold text-slate-900">
              Desempenho por Banca
            </h2>
          </div>

          <div className="mt-5 space-y-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-slate-900">
                  CEBRASPE (Certo/Errado)
                </span>
                <span className="font-mono text-lg font-bold text-brand-700">
                  {bancaStats.cebraspe.avgPct}%
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-brand-600"
                  style={{ width: `${bancaStats.cebraspe.avgPct}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-slate-500">
                {bancaStats.cebraspe.count} simulados • {bancaStats.cebraspe.totalQ} questões
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-slate-900">
                  FGV (Múltipla Escolha)
                </span>
                <span className="font-mono text-lg font-bold text-emerald-700">
                  {bancaStats.fgv.avgPct}%
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-emerald-600"
                  style={{ width: `${bancaStats.fgv.avgPct}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-slate-500">
                {bancaStats.fgv.count} simulados • {bancaStats.fgv.totalQ} questões
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Discipline Progress */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-bold text-slate-900">
          Avanço por Disciplina — {activeEdital.name}
        </h2>
        <div className="mt-4 space-y-3">
          {editalDisciplineProgress.map((item) => (
            <div key={item.name} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-800">{item.name}</span>
                <span className="font-mono text-slate-600">
                  {item.studyMins}m estudados •{" "}
                  <strong className="text-slate-900">{item.pct}%</strong> do edital
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-brand-600 transition-all"
                  style={{ width: `${item.pct}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
