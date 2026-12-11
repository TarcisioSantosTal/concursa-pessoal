"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  Upload,
  FileText,
  CheckCircle2,
  Circle,
  Search,
  Plus,
  Trash2,
  Sparkles,
  ChevronDown,
  ChevronRight,
  Loader2,
  BookMarked,
  Play,
  Bot,
} from "lucide-react";
import type {
  AIConfig,
  Edital,
  EditalDiscipline,
  EditalTopic,
  ExamBanca,
} from "@/types";
import { callAI, extractJsonFromText } from "@/lib/ai-client";
import { hasAnyConfiguredProvider } from "@/lib/ai-providers";

interface EditalViewProps {
  editais: Edital[];
  activeEditalId: string;
  aiConfig: AIConfig;
  onSelectEdital: (id: string) => void;
  onUpdateEdital: (edital: Edital) => void;
  onAddEdital: (edital: Edital) => void;
  onDeleteEdital: (id: string) => void;
  onStudyTopic: (discipline: string, topic: string) => void;
  onAskTutorTopic: (discipline: string, topic: string) => void;
}

function calcTopicProgress(t: EditalTopic): number {
  const checks = [t.teoria, t.revisao1, t.revisao2, t.questoes].filter(Boolean).length;
  return Math.round((checks / 4) * 100);
}

function calcDisciplineProgress(d: EditalDiscipline): number {
  if (d.topics.length === 0) return 0;
  const total = d.topics.reduce((acc, t) => acc + calcTopicProgress(t), 0);
  return Math.round(total / d.topics.length);
}

export function EditalView({
  editais,
  activeEditalId,
  aiConfig,
  onSelectEdital,
  onUpdateEdital,
  onAddEdital,
  onDeleteEdital,
  onStudyTopic,
  onAskTutorTopic,
}: EditalViewProps) {
  const activeEdital = editais.find((e) => e.id === activeEditalId) ?? editais[0];
  const [search, setSearch] = useState("");
  const [collapsedIds, setCollapsedIds] = useState<Record<string, boolean>>({});
  const [showUploadModal, setShowUploadModal] = useState(false);

  // Add manual discipline/topic
  const [newDisciplineName, setNewDisciplineName] = useState("");
  const [addingTopicTo, setAddingTopicTo] = useState<string | null>(null);
  const [newTopicTitle, setNewTopicTitle] = useState("");

  // PDF Upload state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [aiStructuring, setAiStructuring] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [parsedPreview, setParsedPreview] = useState<{
    fileName: string;
    charCount: number;
    previewText: string;
    disciplines: EditalDiscipline[];
  } | null>(null);
  const [pdfName, setPdfName] = useState("");
  const [pdfOrgan, setPdfOrgan] = useState("");
  const [pdfRole, setPdfRole] = useState("");
  const [pdfBanca, setPdfBanca] = useState<ExamBanca>("cebraspe");

  const overallProgress = useMemo(() => {
    const allTopics = activeEdital.disciplines.flatMap((d) => d.topics);
    if (allTopics.length === 0) return 0;
    const sum = allTopics.reduce((acc, t) => acc + calcTopicProgress(t), 0);
    return Math.round(sum / allTopics.length);
  }, [activeEdital]);

  const totalTopicsCount = useMemo(
    () => activeEdital.disciplines.reduce((acc, d) => acc + d.topics.length, 0),
    [activeEdital]
  );

  const completedTopicsCount = useMemo(
    () =>
      activeEdital.disciplines
        .flatMap((d) => d.topics)
        .filter((t) => t.teoria && t.questoes).length,
    [activeEdital]
  );

  function toggleTopicField(
    disciplineId: string,
    topicId: string,
    field: "teoria" | "revisao1" | "revisao2" | "questoes"
  ) {
    const updated: Edital = {
      ...activeEdital,
      disciplines: activeEdital.disciplines.map((d) =>
        d.id !== disciplineId
          ? d
          : {
              ...d,
              topics: d.topics.map((t) =>
                t.id !== topicId ? t : { ...t, [field]: !t[field] }
              ),
            }
      ),
    };
    onUpdateEdital(updated);
  }

  function cyclePriority(disciplineId: string, topicId: string) {
    const order: Array<"alta" | "media" | "baixa"> = ["alta", "media", "baixa"];
    const updated: Edital = {
      ...activeEdital,
      disciplines: activeEdital.disciplines.map((d) =>
        d.id !== disciplineId
          ? d
          : {
              ...d,
              topics: d.topics.map((t) => {
                if (t.id !== topicId) return t;
                const next = order[(order.indexOf(t.priority) + 1) % order.length];
                return { ...t, priority: next };
              }),
            }
      ),
    };
    onUpdateEdital(updated);
  }

  function handleAddDiscipline(e: React.FormEvent) {
    e.preventDefault();
    if (!newDisciplineName.trim()) return;
    const newD: EditalDiscipline = {
      id: `disc-${Date.now()}`,
      name: newDisciplineName.trim(),
      weight: 10,
      topics: [],
    };
    onUpdateEdital({
      ...activeEdital,
      disciplines: [...activeEdital.disciplines, newD],
    });
    setNewDisciplineName("");
  }

  function handleAddTopic(disciplineId: string) {
    if (!newTopicTitle.trim()) return;
    const topic: EditalTopic = {
      id: `top-${Date.now()}`,
      title: newTopicTitle.trim(),
      teoria: false,
      revisao1: false,
      revisao2: false,
      questoes: false,
      questionsSolved: 0,
      priority: "media",
    };
    onUpdateEdital({
      ...activeEdital,
      disciplines: activeEdital.disciplines.map((d) =>
        d.id === disciplineId ? { ...d, topics: [...d.topics, topic] } : d
      ),
    });
    setNewTopicTitle("");
    setAddingTopicTo(null);
  }

  function handleDeleteTopic(disciplineId: string, topicId: string) {
    onUpdateEdital({
      ...activeEdital,
      disciplines: activeEdital.disciplines.map((d) =>
        d.id === disciplineId
          ? { ...d, topics: d.topics.filter((t) => t.id !== topicId) }
          : d
      ),
    });
  }

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setUploadLoading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/parse-edital", {
        method: "POST",
        body: form,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Erro ao ler o arquivo PDF.");
      }
      setParsedPreview(data);
      const baseName = file.name.replace(/\.(pdf|txt)$/i, "");
      setPdfName(baseName);
      setPdfOrgan("Edital Importado (PDF)");
      setPdfRole(baseName);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Erro ao processar arquivo.");
    } finally {
      setUploadLoading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleRefineWithAI() {
    if (!parsedPreview) return;
    setAiStructuring(true);
    setUploadError(null);
    try {
      const prompt = `Extraia e organize o conteúdo programático deste edital de concurso brasileiro em JSON estrito no formato:
{"disciplines": [{"name": "Nome da Disciplina", "weight": 15, "topics": [{"title": "Tópico claro e objetivo", "priority": "alta"}]}]}
Retorne SOMENTE o JSON válido, sem markdown. Texto extraído do PDF:\n\n${parsedPreview.previewText.slice(0, 9000)}`;

      const aiRes = await callAI({
        aiConfig,
        messages: [
          {
            role: "system",
            content:
              "Você é um especialista em verticalização de editais de concursos públicos brasileiros. Responda apenas em JSON válido.",
          },
          { role: "user", content: prompt },
        ],
        temperature: 0.2,
        maxTokens: 2800,
        jsonMode: true,
      });

      const parsed = extractJsonFromText<{
        disciplines: Array<{
          name: string;
          weight?: number;
          topics: Array<{ title: string; priority?: "alta" | "media" | "baixa" }>;
        }>;
      }>(aiRes.content);

      if (!Array.isArray(parsed.disciplines) || parsed.disciplines.length === 0) {
        throw new Error("A IA não identificou disciplinas no texto enviado.");
      }

      const structured: EditalDiscipline[] = parsed.disciplines.map((d, dIdx) => ({
        id: `ai-pdf-d-${dIdx}-${Date.now()}`,
        name: d.name || `Disciplina ${dIdx + 1}`,
        weight: d.weight ?? 10,
        topics: (d.topics || []).map((t, tIdx) => ({
          id: `ai-pdf-t-${dIdx}-${tIdx}-${Date.now()}`,
          title: typeof t === "string" ? t : t.title,
          teoria: false,
          revisao1: false,
          revisao2: false,
          questoes: false,
          questionsSolved: 0,
          priority:
            typeof t === "object" && (t.priority === "alta" || t.priority === "media" || t.priority === "baixa")
              ? t.priority
              : "media",
        })),
      }));

      setParsedPreview({ ...parsedPreview, disciplines: structured });
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Falha ao estruturar com IA.");
    } finally {
      setAiStructuring(false);
    }
  }

  function handleSavePdfEdital() {
    if (!parsedPreview) return;
    const newEdital: Edital = {
      id: `pdf-edital-${Date.now()}`,
      name: pdfName.trim() || parsedPreview.fileName,
      organ: pdfOrgan.trim() || "Edital PDF",
      role: pdfRole.trim() || "Cargo do Edital",
      banca: pdfBanca,
      bancaLabel:
        pdfBanca === "cebraspe"
          ? "Cebraspe (Certo/Errado)"
          : "FGV (Múltipla Escolha A-E)",
      year: String(new Date().getFullYear()),
      source: "pdf",
      disciplines: parsedPreview.disciplines,
      createdAt: new Date().toISOString(),
    };
    onAddEdital(newEdital);
    setParsedPreview(null);
    setShowUploadModal(false);
  }

  return (
    <div className="space-y-6">
      {/* Header + 6 Editais Prontos Selector */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
              Edital Verticalizado • 6 Editais Prontos + Upload PDF
            </p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">
              {activeEdital.name}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {activeEdital.organ} • {activeEdital.bancaLabel} •{" "}
              <span className="font-semibold text-slate-800">
                {completedTopicsCount}/{totalTopicsCount} tópicos concluídos (Teoria + Questões)
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setShowUploadModal((v) => !v)}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
            >
              <Upload className="h-4 w-4" />
              Importar Edital (PDF)
            </button>
            {activeEdital.source !== "preset" && (
              <button
                onClick={() => onDeleteEdital(activeEdital.id)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm font-semibold text-rose-700 transition hover:bg-rose-100"
              >
                <Trash2 className="h-4 w-4" />
                Excluir
              </button>
            )}
          </div>
        </div>

        {/* Edital Selector Chips (6 presets + custom PDFs) */}
        <div className="mt-5">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Selecione o Edital Ativo ({editais.length} disponíveis)
          </p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {editais.map((ed) => {
              const isSelected = ed.id === activeEdital.id;
              return (
                <button
                  key={ed.id}
                  onClick={() => onSelectEdital(ed.id)}
                  className={`flex items-start justify-between gap-2 rounded-xl border p-3 text-left transition ${
                    isSelected
                      ? "border-brand-600 bg-brand-50/70 ring-1 ring-brand-600"
                      : "border-slate-200 bg-slate-50/60 hover:border-slate-300 hover:bg-white"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <BookMarked
                        className={`h-3.5 w-3.5 shrink-0 ${
                          isSelected ? "text-brand-600" : "text-slate-400"
                        }`}
                      />
                      <span className="truncate text-sm font-bold text-slate-900">
                        {ed.name}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      {ed.bancaLabel} • {ed.disciplines.length} disciplinas
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                      ed.source === "pdf"
                        ? "bg-purple-100 text-purple-700"
                        : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    {ed.source === "pdf" ? "PDF" : "Pronto"}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Global Progress Bar */}
        <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
            <span>Progresso Verticalizado Geral (Teoria • Rev. 1 • Rev. 2 • Questões)</span>
            <span className="font-mono text-sm text-brand-700">{overallProgress}%</span>
          </div>
          <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full rounded-full bg-brand-600 transition-all duration-300"
              style={{ width: `${overallProgress}%` }}
            />
          </div>
        </div>
      </div>

      {/* Upload PDF Drawer / Panel */}
      {showUploadModal && (
        <div className="rounded-2xl border-2 border-dashed border-brand-300 bg-brand-50/40 p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                <FileText className="h-5 w-5 text-brand-600" />
                Upload de Edital em PDF (ou TXT)
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Envie o PDF do seu concurso para extrair e verticalizar automaticamente disciplinas e tópicos.
                Se tiver uma API gratuita configurada, você também pode refinar a estrutura com IA em 1 clique.
              </p>
            </div>
            <button
              onClick={() => setShowUploadModal(false)}
              className="text-xs font-semibold text-slate-500 hover:text-slate-800"
            >
              Fechar
            </button>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.txt,application/pdf,text/plain"
              onChange={handleFileSelect}
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadLoading}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
            >
              {uploadLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Upload className="h-4 w-4" />
              )}
              {uploadLoading ? "Extraindo texto do PDF..." : "Selecionar arquivo PDF / TXT"}
            </button>
            <span className="text-xs text-slate-500">Limite: 15 MB • PDF pesquisável ou TXT</span>
          </div>

          {uploadError && (
            <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
              {uploadError}
            </div>
          )}

          {parsedPreview && (
            <div className="mt-5 space-y-4 rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    Extraído de {parsedPreview.fileName}
                  </p>
                  <p className="text-xs text-slate-500">
                    {parsedPreview.charCount.toLocaleString("pt-BR")} caracteres •{" "}
                    {parsedPreview.disciplines.length} disciplinas identificadas
                  </p>
                </div>

                <button
                  onClick={handleRefineWithAI}
                  disabled={aiStructuring || !hasAnyConfiguredProvider(aiConfig)}
                  title={
                    hasAnyConfiguredProvider(aiConfig)
                      ? "Usar IA configurada para organizar disciplinas e tópicos"
                      : "Configure uma API gratuita em Configurações para usar este recurso"
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-purple-200 bg-purple-50 px-3.5 py-2 text-xs font-semibold text-purple-700 transition hover:bg-purple-100 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {aiStructuring ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  {aiStructuring ? "Estruturando com IA..." : "Refinar estrutura com IA"}
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <input
                  type="text"
                  value={pdfName}
                  onChange={(e) => setPdfName(e.target.value)}
                  placeholder="Nome do Edital (ex.: TRF-1 Analista)"
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                />
                <input
                  type="text"
                  value={pdfOrgan}
                  onChange={(e) => setPdfOrgan(e.target.value)}
                  placeholder="Órgão"
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                />
                <select
                  value={pdfBanca}
                  onChange={(e) => setPdfBanca(e.target.value as ExamBanca)}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
                >
                  <option value="cebraspe">Banca Cebraspe (Certo/Errado)</option>
                  <option value="fgv">Banca FGV (Múltipla Escolha)</option>
                </select>
              </div>

              <div className="max-h-52 space-y-2 overflow-y-auto rounded-xl bg-slate-50 p-3">
                {parsedPreview.disciplines.map((d) => (
                  <div key={d.id} className="text-xs">
                    <p className="font-bold text-slate-800">
                      {d.name} ({d.topics.length} tópicos)
                    </p>
                    <p className="truncate text-slate-500">
                      {d.topics.map((t) => t.title).join(" • ")}
                    </p>
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setParsedPreview(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleSavePdfEdital}
                  className="rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  Salvar como Edital Verticalizado
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Search + Add Discipline */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filtrar disciplinas ou tópicos do edital..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm focus:border-brand-500 focus:outline-none"
          />
        </div>

        <form onSubmit={handleAddDiscipline} className="flex gap-2">
          <input
            type="text"
            value={newDisciplineName}
            onChange={(e) => setNewDisciplineName(e.target.value)}
            placeholder="Nova disciplina..."
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-sm font-semibold text-white hover:bg-slate-800"
          >
            <Plus className="h-4 w-4" />
            Disciplina
          </button>
        </form>
      </div>

      {/* Disciplines Accordion Table */}
      <div className="space-y-4">
        {activeEdital.disciplines.map((disc) => {
          const query = search.trim().toLowerCase();
          const filteredTopics = query
            ? disc.topics.filter(
                (t) =>
                  t.title.toLowerCase().includes(query) ||
                  disc.name.toLowerCase().includes(query)
              )
            : disc.topics;

          if (query && filteredTopics.length === 0) return null;

          const progress = calcDisciplineProgress(disc);
          const isCollapsed = collapsedIds[disc.id];

          return (
            <div
              key={disc.id}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
            >
              <button
                onClick={() =>
                  setCollapsedIds((prev) => ({ ...prev, [disc.id]: !prev[disc.id] }))
                }
                className="flex w-full items-center justify-between gap-4 bg-slate-50/80 px-5 py-4 text-left transition hover:bg-slate-100/70"
              >
                <div className="flex items-center gap-2.5">
                  {isCollapsed ? (
                    <ChevronRight className="h-4 w-4 text-slate-500" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-slate-500" />
                  )}
                  <div>
                    <h3 className="text-base font-bold text-slate-900">{disc.name}</h3>
                    <p className="text-xs text-slate-500">
                      {disc.topics.length} tópicos • Peso estimado: {disc.weight}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="hidden h-2 w-28 overflow-hidden rounded-full bg-slate-200 sm:block">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  <span className="font-mono text-sm font-bold text-slate-800">
                    {progress}%
                  </span>
                </div>
              </button>

              {!isCollapsed && (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[680px] text-left text-sm">
                    <thead className="border-y border-slate-200 bg-white text-xs font-semibold uppercase text-slate-500">
                      <tr>
                        <th className="px-5 py-2.5">Tópico do Edital</th>
                        <th className="w-24 px-2 py-2.5 text-center">Prioridade</th>
                        <th className="w-20 px-2 py-2.5 text-center">Teoria</th>
                        <th className="w-20 px-2 py-2.5 text-center">Rev. 1</th>
                        <th className="w-20 px-2 py-2.5 text-center">Rev. 2</th>
                        <th className="w-24 px-2 py-2.5 text-center">Questões</th>
                        <th className="w-32 px-2 py-2.5 text-center">Ação Rápida</th>
                        <th className="w-12 px-2 py-2.5 text-center" />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredTopics.map((topic) => (
                        <tr key={topic.id} className="hover:bg-slate-50/80">
                          <td className="px-5 py-3 font-medium text-slate-800">
                            {topic.title}
                          </td>
                          <td className="px-2 py-3 text-center">
                            <button
                              onClick={() => cyclePriority(disc.id, topic.id)}
                              title="Clique para alternar prioridade"
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                                topic.priority === "alta"
                                  ? "bg-rose-100 text-rose-700"
                                  : topic.priority === "media"
                                  ? "bg-amber-100 text-amber-700"
                                  : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              {topic.priority}
                            </button>
                          </td>
                          {(["teoria", "revisao1", "revisao2", "questoes"] as const).map(
                            (field) => (
                              <td key={field} className="px-2 py-3 text-center">
                                <button
                                  onClick={() => toggleTopicField(disc.id, topic.id, field)}
                                  className="inline-flex items-center justify-center rounded-lg p-1 transition hover:bg-slate-100"
                                >
                                  {topic[field] ? (
                                    <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                                  ) : (
                                    <Circle className="h-5 w-5 text-slate-300" />
                                  )}
                                </button>
                              </td>
                            )
                          )}
                          <td className="px-2 py-3 text-center">
                            <div className="inline-flex items-center gap-1">
                              <button
                                onClick={() => onStudyTopic(disc.name, topic.title)}
                                title="Abrir Aula Interativa deste tópico"
                                className="inline-flex items-center gap-1 rounded-lg bg-brand-50 px-2 py-1 text-[11px] font-semibold text-brand-700 transition hover:bg-brand-100"
                              >
                                <Play className="h-3 w-3" />
                                Estudar
                              </button>
                              <button
                                onClick={() => onAskTutorTopic(disc.name, topic.title)}
                                title="Tirar dúvida deste tópico com o Tutor IA"
                                className="rounded-lg bg-slate-100 p-1 text-slate-600 transition hover:bg-purple-100 hover:text-purple-700"
                              >
                                <Bot className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                          <td className="px-2 py-3 text-center">
                            <button
                              onClick={() => handleDeleteTopic(disc.id, topic.id)}
                              className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  {/* Add Topic Footer */}
                  <div className="border-t border-slate-100 bg-slate-50/50 px-5 py-3">
                    {addingTopicTo === disc.id ? (
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={newTopicTitle}
                          onChange={(e) => setNewTopicTitle(e.target.value)}
                          placeholder="Digite o novo tópico do edital..."
                          className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm focus:border-brand-500 focus:outline-none"
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              handleAddTopic(disc.id);
                            }
                          }}
                        />
                        <button
                          onClick={() => handleAddTopic(disc.id)}
                          className="rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700"
                        >
                          Salvar
                        </button>
                        <button
                          onClick={() => {
                            setAddingTopicTo(null);
                            setNewTopicTitle("");
                          }}
                          className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                        >
                          Cancelar
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setAddingTopicTo(disc.id)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-600 hover:text-brand-700"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Adicionar tópico em {disc.name}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
