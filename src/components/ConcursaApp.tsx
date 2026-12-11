"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Timer,
  ListChecks,
  BookOpen,
  Layers,
  FileCheck2,
  Bot,
  BarChart3,
  Settings,
  GraduationCap,
  Menu,
  X,
  HardDrive,
  Sparkles,
  Trophy,
  FolderOpen,
} from "lucide-react";
import type {
  AppState,
  Edital,
  TabId,
} from "@/types";
import {
  createDefaultState,
  loadAppState,
  saveAppState,
} from "@/lib/storage";
import { getTodayISO, isDueToday } from "@/lib/sm2";
import { getActiveProviderLabel, hasAnyConfiguredProvider } from "@/lib/ai-providers";
import { getLevelInfo } from "@/data/lessons";
import { TodayPomodoroView } from "@/components/TodayPomodoroView";
import { AulaInterativaView } from "@/components/AulaInterativaView";
import { BibliotecaView } from "@/components/BibliotecaView";
import { EditalView } from "@/components/EditalView";
import { ResumosView } from "@/components/ResumosView";
import { FlashcardsView } from "@/components/FlashcardsView";
import { SimuladosView } from "@/components/SimuladosView";
import { TutorView } from "@/components/TutorView";
import { DesempenhoView } from "@/components/DesempenhoView";
import { ConfiguracoesView } from "@/components/ConfiguracoesView";

const NAV_ITEMS: Array<{
  id: TabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "hoje", label: "Hoje + Pomodoro", icon: Timer },
  { id: "aula", label: "Aulas Interativas", icon: Sparkles },
  { id: "biblioteca", label: "Biblioteca Local", icon: FolderOpen },
  { id: "edital", label: "Edital Verticalizado", icon: ListChecks },
  { id: "resumos", label: "Resumos", icon: BookOpen },
  { id: "flashcards", label: "Flashcards SM-2", icon: Layers },
  { id: "simulados", label: "Simulados Cebraspe/FGV", icon: FileCheck2 },
  { id: "tutor", label: "Tutor IA 24h", icon: Bot },
  { id: "desempenho", label: "Desempenho", icon: BarChart3 },
  { id: "configuracoes", label: "Configurações", icon: Settings },
];

export function ConcursaApp() {
  const [state, setState] = useState<AppState>(() => createDefaultState());
  const [hydrated, setHydrated] = useState(false);
  const [activeTab, setActiveTab] = useState<TabId>("hoje");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [xpToast, setXpToast] = useState<string | null>(null);
  const [lessonPrefill, setLessonPrefill] = useState<{
    discipline: string;
    topic: string;
  } | null>(null);
  const [tutorPrefill, setTutorPrefill] = useState<string | null>(null);

  function awardXP(amount: number, reason: string) {
    if (amount <= 0) return;
    setState((prev) => ({ ...prev, xp: (prev.xp || 0) + amount }));
    setXpToast(`+${amount} XP • ${reason}`);
    setTimeout(() => setXpToast(null), 3200);
  }

  useEffect(() => {
    setState(loadAppState());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    saveAppState(state);
  }, [state, hydrated]);

  const activeEdital: Edital = useMemo(() => {
    return (
      state.editais.find((e) => e.id === state.activeEditalId) ??
      state.editais[0]
    );
  }, [state.editais, state.activeEditalId]);

  const dueCount = useMemo(() => {
    const today = getTodayISO();
    return state.flashcards.filter((c) => isDueToday(c, today)).length;
  }, [state.flashcards]);

  const aiReady = hasAnyConfiguredProvider(state.aiConfig);
  const levelInfo = getLevelInfo(state.xp);

  function selectTab(tab: TabId) {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  }

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col justify-between bg-slate-900 text-slate-200 lg:flex">
        <div>
          <div className="flex items-center gap-3 border-b border-slate-800 px-5 py-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-white">
                Concursa Pessoal
              </h1>
              <p className="text-[11px] text-slate-400">
                Sua central de aprovação
              </p>
            </div>
          </div>

          <nav className="space-y-1 p-3">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => selectTab(item.id)}
                  className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? "bg-brand-600 text-white shadow-sm"
                      : "text-slate-300 hover:bg-slate-800 hover:text-white"
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </span>
                  {item.id === "flashcards" && dueCount > 0 && (
                    <span
                      className={`rounded-full px-2 py-0.5 font-mono text-[11px] font-bold ${
                        isActive
                          ? "bg-white/20 text-white"
                          : "bg-amber-500/20 text-amber-300"
                      }`}
                    >
                      {dueCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Footer Status */}
        <div className="space-y-2 border-t border-slate-800 p-4 text-xs">
          <div className="rounded-xl bg-slate-800/80 p-3">
            <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-purple-300">
              <span className="flex items-center gap-1">
                <Trophy className="h-3 w-3" />
                Nível {levelInfo.level}
              </span>
              <span className="font-mono">{levelInfo.currentXp} XP</span>
            </div>
            <p className="mt-0.5 truncate text-xs font-semibold text-white">
              {levelInfo.title}
            </p>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-700">
              <div
                className="h-full rounded-full bg-purple-500 transition-all"
                style={{ width: `${levelInfo.progressPct}%` }}
              />
            </div>
          </div>
          <div className="rounded-xl bg-slate-800/80 p-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Edital Ativo
            </p>
            <p className="mt-0.5 truncate font-semibold text-white">
              {activeEdital.name}
            </p>
          </div>
          <div className="flex items-center justify-between px-1 text-[11px] text-slate-400">
            <span className="flex items-center gap-1.5">
              <HardDrive className="h-3.5 w-3.5 text-emerald-400" />
              Salvo no navegador
            </span>
            <span
              className={`h-2 w-2 rounded-full ${
                aiReady ? "bg-emerald-400" : "bg-amber-400"
              }`}
              title={getActiveProviderLabel(state.aiConfig)}
            />
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 flex w-72 flex-col bg-slate-900 text-slate-200">
            <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <GraduationCap className="h-5 w-5 text-brand-400" />
                <span className="font-bold text-white">Concursa Pessoal</span>
              </div>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="space-y-1 p-3">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => selectTab(item.id)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                      isActive
                        ? "bg-brand-600 text-white"
                        : "text-slate-300 hover:bg-slate-800"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </button>
                );
              })}
            </nav>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Mobile Header */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg border border-slate-200 p-2 text-slate-700"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm font-bold text-slate-900">
              Concursa Pessoal
            </span>
          </div>
          <button
            onClick={() => selectTab("configuracoes")}
            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
              aiReady
                ? "bg-emerald-100 text-emerald-800"
                : "bg-amber-100 text-amber-800"
            }`}
          >
            {aiReady ? "IA Pronta" : "Configurar IA"}
          </button>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6 lg:p-8">
          {xpToast && (
            <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-xs font-bold text-white shadow-xl ring-1 ring-purple-400/50">
              <Trophy className="h-4 w-4 text-amber-400" />
              {xpToast}
            </div>
          )}

          {activeTab === "hoje" && (
            <TodayPomodoroView
              state={state}
              activeEdital={activeEdital}
              onAddSession={(session) => {
                setState((prev) => ({
                  ...prev,
                  studySessions: [session, ...prev.studySessions],
                }));
                awardXP(40, "Sessão Pomodoro concluída");
              }}
              onUpdateGoals={(dailyGoals) =>
                setState((prev) => ({ ...prev, dailyGoals }))
              }
              onToggleSound={() =>
                setState((prev) => ({
                  ...prev,
                  pomodoro: {
                    ...prev.pomodoro,
                    soundEnabled: !prev.pomodoro.soundEnabled,
                  },
                }))
              }
              onNavigate={selectTab}
              onCompleteDailyChallenge={(xpReward) => {
                setState((prev) => ({
                  ...prev,
                  dailyChallengeDoneDate: getTodayISO(),
                }));
                awardXP(xpReward, "Desafio Relâmpago do Dia");
              }}
            />
          )}

          {activeTab === "aula" && (
            <AulaInterativaView
              activeEdital={activeEdital}
              aiConfig={state.aiConfig}
              customLessons={state.customLessons}
              completedLessonIds={state.completedLessonIds}
              prefillTopic={lessonPrefill}
              onClearPrefill={() => setLessonPrefill(null)}
              onAddCustomLesson={(lesson) =>
                setState((prev) => ({
                  ...prev,
                  customLessons: [lesson, ...prev.customLessons],
                }))
              }
              onCompleteLesson={(lessonId, xpReward) => {
                setState((prev) => ({
                  ...prev,
                  completedLessonIds: prev.completedLessonIds.includes(lessonId)
                    ? prev.completedLessonIds
                    : [...prev.completedLessonIds, lessonId],
                }));
                awardXP(xpReward, "Aula Interativa concluída");
              }}
              onCreateFlashcard={(card) => {
                setState((prev) => ({
                  ...prev,
                  flashcards: [card, ...prev.flashcards],
                }));
                awardXP(10, "Flashcard SM-2 criado");
              }}
            />
          )}

          {activeTab === "biblioteca" && (
            <BibliotecaView
              libraryPath={state.libraryPath}
              studiedFiles={state.studiedLibraryFiles}
              activeEdital={activeEdital}
              aiConfig={state.aiConfig}
              onChangeLibraryPath={(libraryPath) =>
                setState((prev) => ({ ...prev, libraryPath }))
              }
              onToggleStudiedFile={(relPath) => {
                const already = state.studiedLibraryFiles.includes(relPath);
                setState((prev) => ({
                  ...prev,
                  studiedLibraryFiles: already
                    ? prev.studiedLibraryFiles.filter((p) => p !== relPath)
                    : [...prev.studiedLibraryFiles, relPath],
                }));
                if (!already) {
                  awardXP(20, "Material da Biblioteca concluído");
                }
              }}
              onAddSummary={(note) => {
                setState((prev) => ({
                  ...prev,
                  summaries: [note, ...prev.summaries],
                }));
                awardXP(20, "Resumo criado da Biblioteca");
              }}
              onAddFlashcards={(cards) => {
                setState((prev) => ({
                  ...prev,
                  flashcards: [...cards, ...prev.flashcards],
                }));
                awardXP(25, `${cards.length} Flashcards SM-2 criados da Biblioteca`);
              }}
              onAddQuestions={(questions) => {
                setState((prev) => ({
                  ...prev,
                  customQuestions: [...questions, ...prev.customQuestions],
                }));
                awardXP(25, `${questions.length} Questões geradas da Biblioteca`);
              }}
              onAddInteractiveLesson={(lesson) => {
                setState((prev) => ({
                  ...prev,
                  customLessons: [lesson, ...prev.customLessons],
                }));
                awardXP(30, "Aula Interativa criada da Biblioteca");
              }}
              onNavigate={selectTab}
            />
          )}

          {activeTab === "edital" && (
            <EditalView
              editais={state.editais}
              activeEditalId={state.activeEditalId}
              aiConfig={state.aiConfig}
              onSelectEdital={(id) =>
                setState((prev) => ({ ...prev, activeEditalId: id }))
              }
              onUpdateEdital={(updated) =>
                setState((prev) => ({
                  ...prev,
                  editais: prev.editais.map((e) =>
                    e.id === updated.id ? updated : e
                  ),
                }))
              }
              onAddEdital={(created) =>
                setState((prev) => ({
                  ...prev,
                  editais: [created, ...prev.editais],
                  activeEditalId: created.id,
                }))
              }
              onDeleteEdital={(id) =>
                setState((prev) => {
                  const remaining = prev.editais.filter((e) => e.id !== id);
                  return {
                    ...prev,
                    editais: remaining,
                    activeEditalId: remaining[0]?.id ?? prev.activeEditalId,
                  };
                })
              }
              onStudyTopic={(discipline, topic) => {
                setLessonPrefill({ discipline, topic });
                selectTab("aula");
              }}
              onAskTutorTopic={(discipline, topic) => {
                setTutorPrefill(
                  `Me explique de forma didática e com pegadinhas da banca (${activeEdital.bancaLabel}) o tópico "${topic}" da disciplina ${discipline}.`
                );
                selectTab("tutor");
              }}
            />
          )}

          {activeTab === "resumos" && (
            <ResumosView
              summaries={state.summaries}
              activeEdital={activeEdital}
              aiConfig={state.aiConfig}
              onUpdateSummaries={(summaries) =>
                setState((prev) => ({ ...prev, summaries }))
              }
            />
          )}

          {activeTab === "flashcards" && (
            <FlashcardsView
              flashcards={state.flashcards}
              activeEdital={activeEdital}
              aiConfig={state.aiConfig}
              onUpdateFlashcards={(flashcards) =>
                setState((prev) => ({ ...prev, flashcards }))
              }
            />
          )}

          {activeTab === "simulados" && (
            <SimuladosView
              activeEdital={activeEdital}
              customQuestions={state.customQuestions}
              simuladoHistory={state.simuladoHistory}
              aiConfig={state.aiConfig}
              onAddCustomQuestions={(questions) =>
                setState((prev) => ({
                  ...prev,
                  customQuestions: [...questions, ...prev.customQuestions],
                }))
              }
              onSaveAttempt={(attempt) => {
                setState((prev) => ({
                  ...prev,
                  simuladoHistory: [attempt, ...prev.simuladoHistory],
                }));
                awardXP(50 + attempt.correctCount * 5, "Simulado concluído");
              }}
              onCreateFlashcard={(card) => {
                setState((prev) => ({
                  ...prev,
                  flashcards: [card, ...prev.flashcards],
                }));
                awardXP(10, "Questão salva como Flashcard SM-2");
              }}
            />
          )}

          {activeTab === "tutor" && (
            <TutorView
              messages={state.tutorMessages}
              activeEdital={activeEdital}
              aiConfig={state.aiConfig}
              prefillPrompt={tutorPrefill}
              onClearPrefill={() => setTutorPrefill(null)}
              onUpdateMessages={(tutorMessages) =>
                setState((prev) => ({ ...prev, tutorMessages }))
              }
              onNavigate={selectTab}
            />
          )}

          {activeTab === "desempenho" && (
            <DesempenhoView state={state} activeEdital={activeEdital} />
          )}

          {activeTab === "configuracoes" && (
            <ConfiguracoesView
              state={state}
              onUpdateProfile={(userName, dailyTargetMinutes) =>
                setState((prev) => ({ ...prev, userName, dailyTargetMinutes }))
              }
              onUpdatePomodoro={(pomodoro) =>
                setState((prev) => ({ ...prev, pomodoro }))
              }
              onUpdateAIConfig={(aiConfig) =>
                setState((prev) => ({ ...prev, aiConfig }))
              }
              onImportState={(nextState) => setState(nextState)}
              onResetState={() => setState(createDefaultState())}
            />
          )}
        </main>
      </div>
    </div>
  );
}
