"use client";

import React, { useMemo, useState } from "react";
import {
  Plus,
  Search,
  Sparkles,
  Trash2,
  FileText,
  Eye,
  Edit3,
  Loader2,
  Tag,
} from "lucide-react";
import type { AIConfig, Edital, SummaryNote } from "@/types";
import { callAI } from "@/lib/ai-client";
import { hasAnyConfiguredProvider } from "@/lib/ai-providers";

interface ResumosViewProps {
  summaries: SummaryNote[];
  activeEdital: Edital;
  aiConfig: AIConfig;
  onUpdateSummaries: (summaries: SummaryNote[]) => void;
}

export function ResumosView({
  summaries,
  activeEdital,
  aiConfig,
  onUpdateSummaries,
}: ResumosViewProps) {
  const [selectedId, setSelectedId] = useState<string>(summaries[0]?.id ?? "");
  const [search, setSearch] = useState("");
  const [disciplineFilter, setDisciplineFilter] = useState("Todas");
  const [previewMode, setPreviewMode] = useState(false);

  // AI generation
  const [aiTopic, setAiTopic] = useState("");
  const [aiDiscipline, setAiDiscipline] = useState(
    activeEdital.disciplines[0]?.name ?? "Geral"
  );
  const [generating, setGenerating] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const disciplinesList = useMemo(() => {
    const set = new Set<string>(activeEdital.disciplines.map((d) => d.name));
    summaries.forEach((s) => set.add(s.discipline));
    return Array.from(set);
  }, [activeEdital, summaries]);

  const filteredSummaries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return summaries.filter((s) => {
      const matchDisc =
        disciplineFilter === "Todas" || s.discipline === disciplineFilter;
      const matchSearch =
        !q ||
        s.title.toLowerCase().includes(q) ||
        s.content.toLowerCase().includes(q) ||
        s.tags.some((t) => t.toLowerCase().includes(q));
      return matchDisc && matchSearch;
    });
  }, [summaries, search, disciplineFilter]);

  const selected =
    summaries.find((s) => s.id === selectedId) ?? filteredSummaries[0] ?? null;

  function handleCreateBlank() {
    const now = new Date().toISOString();
    const note: SummaryNote = {
      id: `sum-${Date.now()}`,
      title: "Novo Resumo de Estudo",
      discipline: activeEdital.disciplines[0]?.name ?? "Geral",
      topic: "Tópico principal",
      content: "## Pontos-Chave para Prova\n\n- Escreva aqui os conceitos essenciais, súmulas e pegadinhas de banca.\n",
      tags: ["resumo"],
      createdAt: now,
      updatedAt: now,
    };
    onUpdateSummaries([note, ...summaries]);
    setSelectedId(note.id);
    setPreviewMode(false);
  }

  function handlePatchSelected(patch: Partial<SummaryNote>) {
    if (!selected) return;
    const now = new Date().toISOString();
    onUpdateSummaries(
      summaries.map((s) =>
        s.id === selected.id ? { ...s, ...patch, updatedAt: now } : s
      )
    );
  }

  function handleDelete(id: string) {
    const next = summaries.filter((s) => s.id !== id);
    onUpdateSummaries(next);
    if (selectedId === id) {
      setSelectedId(next[0]?.id ?? "");
    }
  }

  async function handleGenerateWithAI(e: React.FormEvent) {
    e.preventDefault();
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
              "Você é um professor de cursinho preparatório para concursos públicos brasileiros (Cebraspe e FGV). Crie resumos objetivos, esquematizados em Markdown, com quadros comparativos, mnemônicos e pegadinhas recorrentes de prova.",
          },
          {
            role: "user",
            content: `Crie um resumo esquematizado de alto rendimento para concurso (${activeEdital.name}, banca ${activeEdital.bancaLabel}) sobre:\nDisciplina: ${aiDiscipline}\nTópico: ${aiTopic.trim()}`,
          },
        ],
        temperature: 0.4,
        maxTokens: 2048,
      });

      const now = new Date().toISOString();
      const note: SummaryNote = {
        id: `sum-ai-${Date.now()}`,
        title: `${aiTopic.trim()} (Resumo IA)`,
        discipline: aiDiscipline,
        topic: aiTopic.trim(),
        content: res.content,
        tags: ["ia", activeEdital.banca, res.provider],
        createdAt: now,
        updatedAt: now,
      };
      onUpdateSummaries([note, ...summaries]);
      setSelectedId(note.id);
      setPreviewMode(true);
      setAiTopic("");
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "Erro ao gerar resumo.");
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Bar + AI Summary Generator */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
              Caderno de Resumos Esquematizados
            </p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">Meus Resumos</h1>
          </div>
          <button
            onClick={handleCreateBlank}
            className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-700"
          >
            <Plus className="h-4 w-4" />
            Novo Resumo Manual
          </button>
        </div>

        {/* AI Generator Bar */}
        <form
          onSubmit={handleGenerateWithAI}
          className="mt-4 flex flex-col gap-2 rounded-xl border border-purple-200 bg-purple-50/50 p-3.5 md:flex-row"
        >
          <select
            value={aiDiscipline}
            onChange={(e) => setAiDiscipline(e.target.value)}
            className="rounded-xl border border-purple-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:border-purple-500 focus:outline-none"
          >
            {disciplinesList.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={aiTopic}
            onChange={(e) => setAiTopic(e.target.value)}
            placeholder="Digite um tópico para gerar resumo com IA (ex.: Poderes Administrativos, Crase, LRF)..."
            className="flex-1 rounded-xl border border-purple-200 bg-white px-3 py-2 text-sm focus:border-purple-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={generating || !aiTopic.trim() || !hasAnyConfiguredProvider(aiConfig)}
            title={
              hasAnyConfiguredProvider(aiConfig)
                ? "Gerar resumo usando sua API gratuita"
                : "Configure Gemini, Groq ou OpenRouter :free em Configurações"
            }
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-purple-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {generating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            Gerar com IA
          </button>
        </form>
        {aiError && <p className="mt-2 text-xs font-medium text-rose-600">{aiError}</p>}
      </div>

      {/* Main Split View */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left List */}
        <div className="space-y-3 lg:col-span-4">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar resumos..."
                className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm focus:border-brand-500 focus:outline-none"
              />
            </div>
            <select
              value={disciplineFilter}
              onChange={(e) => setDisciplineFilter(e.target.value)}
              className="max-w-[140px] rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-700"
            >
              <option value="Todas">Todas</option>
              {disciplinesList.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div className="max-h-[560px] space-y-2 overflow-y-auto pr-1">
            {filteredSummaries.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-400">
                Nenhum resumo encontrado.
              </div>
            ) : (
              filteredSummaries.map((item) => {
                const isSelected = selected?.id === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setSelectedId(item.id)}
                    className={`w-full rounded-xl border p-3.5 text-left transition ${
                      isSelected
                        ? "border-brand-600 bg-brand-50/70 ring-1 ring-brand-600"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <p className="text-xs font-semibold text-brand-700">
                      {item.discipline}
                    </p>
                    <h3 className="mt-0.5 line-clamp-1 text-sm font-bold text-slate-900">
                      {item.title}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                      {item.content.replace(/[#*`]/g, "")}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Editor / Viewer */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-8">
          {!selected ? (
            <div className="flex h-80 flex-col items-center justify-center text-slate-400">
              <FileText className="h-10 w-10 text-slate-300" />
              <p className="mt-2 text-sm">Selecione ou crie um resumo para começar.</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setPreviewMode(false)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      !previewMode
                        ? "bg-slate-900 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Editar
                  </button>
                  <button
                    onClick={() => setPreviewMode(true)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      previewMode
                        ? "bg-slate-900 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Visualizar
                  </button>
                </div>

                <button
                  onClick={() => handleDelete(selected.id)}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Excluir
                </button>
              </div>

              {!previewMode ? (
                <div className="space-y-3">
                  <input
                    type="text"
                    value={selected.title}
                    onChange={(e) => handlePatchSelected({ title: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-lg font-bold text-slate-900 focus:border-brand-500 focus:outline-none"
                  />
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <select
                      value={selected.discipline}
                      onChange={(e) =>
                        handlePatchSelected({ discipline: e.target.value })
                      }
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700"
                    >
                      {disciplinesList.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                    <div className="relative">
                      <Tag className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        value={selected.tags.join(", ")}
                        onChange={(e) =>
                          handlePatchSelected({
                            tags: e.target.value
                              .split(",")
                              .map((t) => t.trim())
                              .filter(Boolean),
                          })
                        }
                        placeholder="Tags separadas por vírgula"
                        className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm focus:border-brand-500 focus:outline-none"
                      />
                    </div>
                  </div>
                  <textarea
                    value={selected.content}
                    onChange={(e) => handlePatchSelected({ content: e.target.value })}
                    rows={15}
                    className="w-full rounded-xl border border-slate-200 p-4 font-mono text-sm leading-relaxed text-slate-800 focus:border-brand-500 focus:outline-none"
                  />
                </div>
              ) : (
                <div className="space-y-3">
                  <div>
                    <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700">
                      {selected.discipline}
                    </span>
                    <h2 className="mt-2 text-xl font-bold text-slate-900">
                      {selected.title}
                    </h2>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {selected.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="whitespace-pre-wrap rounded-xl border border-slate-100 bg-slate-50/70 p-5 text-sm leading-relaxed text-slate-800">
                    {selected.content}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
