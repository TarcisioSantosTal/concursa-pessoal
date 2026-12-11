"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  FolderOpen,
  FileText,
  Video,
  Search,
  RefreshCw,
  Sparkles,
  Layers,
  BookOpen,
  FileCheck2,
  CheckCircle2,
  ExternalLink,
  Loader2,
  AlertCircle,
  Save,
} from "lucide-react";
import type {
  AIConfig,
  Edital,
  ExamQuestion,
  Flashcard,
  InteractiveLesson,
  LibraryFileItem,
  SummaryNote,
  TabId,
} from "@/types";
import { callAI, extractJsonFromText } from "@/lib/ai-client";
import { hasAnyConfiguredProvider } from "@/lib/ai-providers";
import { getTodayISO } from "@/lib/sm2";

interface BibliotecaViewProps {
  libraryPath: string;
  studiedFiles: string[];
  activeEdital: Edital;
  aiConfig: AIConfig;
  onChangeLibraryPath: (path: string) => void;
  onToggleStudiedFile: (relPath: string) => void;
  onAddSummary: (note: SummaryNote) => void;
  onAddFlashcards: (cards: Flashcard[]) => void;
  onAddQuestions: (questions: ExamQuestion[]) => void;
  onAddInteractiveLesson: (lesson: InteractiveLesson) => void;
  onNavigate: (tab: TabId) => void;
}

function formatBytes(bytes: number): string {
  if (!bytes) return "—";
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function BibliotecaView({
  libraryPath,
  studiedFiles,
  activeEdital,
  aiConfig,
  onChangeLibraryPath,
  onToggleStudiedFile,
  onAddSummary,
  onAddFlashcards,
  onAddQuestions,
  onAddInteractiveLesson,
  onNavigate,
}: BibliotecaViewProps) {
  const [pathInput, setPathInput] = useState(libraryPath || "D:\\Concurseiro");
  const [loading, setLoading] = useState(true);
  const [available, setAvailable] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [files, setFiles] = useState<LibraryFileItem[]>([]);
  const [counts, setCounts] = useState({ pdf: 0, video: 0, text: 0 });

  // Filters
  const [search, setSearch] = useState("");
  const [collectionFilter, setCollectionFilter] = useState("Todas");
  const [disciplineFilter, setDisciplineFilter] = useState("Todas");
  const [kindFilter, setKindFilter] = useState<"all" | "pdf" | "video" | "text">("all");
  const [visibleLimit, setVisibleLimit] = useState(60);

  // Selected file & extraction
  const [selected, setSelected] = useState<LibraryFileItem | null>(null);
  const [startPage, setStartPage] = useState(1);
  const [endPage, setEndPage] = useState(10);
  const [extracting, setExtracting] = useState(false);
  const [extracted, setExtracted] = useState<{
    fileName: string;
    totalPages: number;
    extractedPages: string;
    charCount: number;
    text: string;
  } | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const scanLibrary = useCallback(async (root: string) => {
    setLoading(true);
    setScanError(null);
    try {
      const res = await fetch(`/api/library/scan?root=${encodeURIComponent(root)}`);
      const data = await res.json();
      setAvailable(Boolean(data.available));
      setFiles(Array.isArray(data.files) ? data.files : []);
      setCounts(data.counts ?? { pdf: 0, video: 0, text: 0 });
      if (!data.available) {
        setScanError(data.error || "Pasta não encontrada.");
      }
    } catch {
      setAvailable(false);
      setScanError("Erro ao conectar à API local da biblioteca.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    scanLibrary(libraryPath || "D:\\Concurseiro");
  }, [libraryPath, scanLibrary]);

  const collections = useMemo(() => {
    return Array.from(new Set(files.map((f) => f.collection))).sort();
  }, [files]);

  const disciplines = useMemo(() => {
    return Array.from(new Set(files.map((f) => f.discipline))).sort();
  }, [files]);

  const filteredFiles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return files.filter((f) => {
      if (kindFilter !== "all" && f.kind !== kindFilter) return false;
      if (collectionFilter !== "Todas" && f.collection !== collectionFilter) return false;
      if (disciplineFilter !== "Todas" && f.discipline !== disciplineFilter) return false;
      if (
        q &&
        !f.name.toLowerCase().includes(q) &&
        !f.relativePath.toLowerCase().includes(q) &&
        !f.discipline.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [files, search, collectionFilter, disciplineFilter, kindFilter]);

  function handleSelectFile(file: LibraryFileItem) {
    setSelected(file);
    setExtracted(null);
    setFeedback(null);
    setStartPage(1);
    setEndPage(10);
  }

  async function ensureExtractedText(): Promise<string | null> {
    if (!selected) return null;
    if (extracted && extracted.fileName === selected.name) {
      return extracted.text;
    }
    setExtracting(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/library/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          root: libraryPath,
          path: selected.relativePath,
          startPage,
          endPage,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Erro ao extrair texto.");
      }
      setExtracted(data);
      return data.text as string;
    } catch (err) {
      setFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Erro ao ler conteúdo do arquivo.",
      });
      return null;
    } finally {
      setExtracting(false);
    }
  }

  async function handleSaveRawSummary() {
    if (!selected) return;
    setActionLoading("raw-summary");
    try {
      const text = await ensureExtractedText();
      if (!text) return;
      const now = new Date().toISOString();
      onAddSummary({
        id: `sum-lib-${Date.now()}`,
        title: selected.name.replace(/\.(pdf|txt)$/i, ""),
        discipline: selected.discipline,
        topic: `${selected.collection} (págs. ${startPage}-${endPage})`,
        content: `## Material extraído de ${selected.name}\n\n${text.slice(0, 8000)}`,
        tags: ["biblioteca", "d-concurseiro"],
        createdAt: now,
        updatedAt: now,
      });
      setFeedback({
        type: "ok",
        text: "Trecho salvo na aba Resumos! Você já pode revisar ou editar lá.",
      });
    } finally {
      setActionLoading(null);
    }
  }

  async function handleGenerateFromFile(
    target: "summary" | "flashcards" | "questions" | "lesson"
  ) {
    if (!selected) return;
    setActionLoading(target);
    setFeedback(null);
    try {
      const text = await ensureExtractedText();
      if (!text) return;
      const snippet = text.slice(0, 9000);
      const cleanTitle = selected.name.replace(/\.(pdf|txt)$/i, "");

      if (target === "summary") {
        const res = await callAI({
          aiConfig,
          messages: [
            {
              role: "system",
              content:
                "Você transforma apostilas de concursos em resumos esquematizados de alto rendimento em Markdown com tópicos, quadros comparativos e pegadinhas Cebraspe/FGV.",
            },
            {
              role: "user",
              content: `Crie um resumo esquematizado fiel ao material abaixo (${cleanTitle} — ${selected.discipline}):\n\n${snippet}`,
            },
          ],
          temperature: 0.3,
          maxTokens: 2200,
        });
        const now = new Date().toISOString();
        onAddSummary({
          id: `sum-lib-ai-${Date.now()}`,
          title: `${cleanTitle} (Resumo IA)`,
          discipline: selected.discipline,
          topic: `${selected.collection} (págs. ${startPage}-${endPage})`,
          content: res.content,
          tags: ["biblioteca", "ia", res.provider],
          createdAt: now,
          updatedAt: now,
        });
        setFeedback({
          type: "ok",
          text: "Resumo esquematizado gerado com sucesso e salvo na aba Resumos!",
        });
      } else if (target === "flashcards") {
        const res = await callAI({
          aiConfig,
          messages: [
            {
              role: "system",
              content:
                "Você cria flashcards SM-2 para concursos públicos com base exclusivamente no material fornecido. Responda SOMENTE em JSON válido.",
            },
            {
              role: "user",
              content: `Crie 5 flashcards objetivos (pergunta direta na frente, resposta concisa no verso) baseados no texto abaixo (${cleanTitle}):\nFormato JSON: [{"front": "...", "back": "..."}]\n\n${snippet}`,
            },
          ],
          temperature: 0.3,
          maxTokens: 1600,
          jsonMode: true,
        });
        const items = extractJsonFromText<Array<{ front: string; back: string }>>(
          res.content
        );
        const now = new Date().toISOString();
        const today = getTodayISO();
        onAddFlashcards(
          items.map((item, idx) => ({
            id: `fc-lib-${Date.now()}-${idx}`,
            discipline: selected.discipline,
            topic: cleanTitle,
            front: item.front,
            back: item.back,
            repetitions: 0,
            interval: 1,
            easeFactor: 2.5,
            nextReviewDate: today,
            lapses: 0,
            createdAt: now,
          }))
        );
        setFeedback({
          type: "ok",
          text: `${items.length} flashcards SM-2 criados a partir da sua apostila!`,
        });
      } else if (target === "questions") {
        const banca = activeEdital.banca;
        const rules =
          banca === "cebraspe"
            ? `Estilo CEBRASPE: options deve ser ["Certo", "Errado"], correctIndex 0 ou 1.`
            : `Estilo FGV: 5 alternativas ("A) ..." até "E) ..."), correctIndex 0 a 4.`;
        const res = await callAI({
          aiConfig,
          messages: [
            {
              role: "system",
              content:
                "Você elabora questões inéditas de concursos com gabarito comentado baseadas na apostila do aluno. Responda SOMENTE em JSON válido.",
            },
            {
              role: "user",
              content: `Crie 5 questões baseadas no texto abaixo (${cleanTitle}). ${rules}\nFormato JSON: [{"statement": "...", "options": ["..."], "correctIndex": 0, "explanation": "..."}]\n\n${snippet}`,
            },
          ],
          temperature: 0.4,
          maxTokens: 2400,
          jsonMode: true,
        });
        const list = extractJsonFromText<
          Array<{
            statement: string;
            options: string[];
            correctIndex: number;
            explanation: string;
          }>
        >(res.content);
        onAddQuestions(
          list.map((q, idx) => ({
            id: `q-lib-${Date.now()}-${idx}`,
            banca,
            discipline: selected.discipline,
            topic: cleanTitle,
            year: String(new Date().getFullYear()),
            examRef: `D:\\Concurseiro • ${cleanTitle}`,
            statement: q.statement,
            options: banca === "cebraspe" ? ["Certo", "Errado"] : q.options,
            correctIndex: q.correctIndex ?? 0,
            explanation: q.explanation,
          }))
        );
        setFeedback({
          type: "ok",
          text: `${list.length} questões (${banca.toUpperCase()}) adicionadas ao banco de Simulados!`,
        });
      } else if (target === "lesson") {
        const res = await callAI({
          aiConfig,
          messages: [
            {
              role: "system",
              content:
                "Você cria aulas interativas em 4 etapas para concursos baseadas no material fornecido. Responda SOMENTE em JSON válido.",
            },
            {
              role: "user",
              content: `Transforme o trecho abaixo (${cleanTitle}) em uma Aula Interativa JSON estrito:
{"bancaTip": "...", "summaryBlocks": [{"heading": "...", "body": "..."}], "mnemonic": {"acronym": "SIGLA", "title": "...", "letters": [{"letter": "S", "meaning": "..."}]}, "traps": [{"myth": "...", "truth": "..."}], "quiz": [{"question": "...", "options": ["Certo", "Errado"], "correctIndex": 0, "explanation": "..."}], "cloze": {"prompt": "...", "sentenceBefore": "...", "sentenceAfter": "...", "answer": "...", "wordBank": ["..."], "explanation": "..."}}

Texto:\n${snippet}`,
            },
          ],
          temperature: 0.4,
          maxTokens: 2800,
          jsonMode: true,
        });
        const parsed = extractJsonFromText<
          Omit<InteractiveLesson, "id" | "discipline" | "topic" | "durationMinutes" | "source">
        >(res.content);
        onAddInteractiveLesson({
          id: `lesson-lib-${Date.now()}`,
          discipline: selected.discipline,
          topic: cleanTitle,
          bancaTip: parsed.bancaTip || "Foco nos pontos-chave da apostila.",
          durationMinutes: 6,
          summaryBlocks: parsed.summaryBlocks || [],
          mnemonic: parsed.mnemonic,
          traps: parsed.traps || [],
          quiz: parsed.quiz || [],
          cloze: parsed.cloze || {
            prompt: "Complete a regra-chave:",
            sentenceBefore: "O estudo ativo de ",
            sentenceAfter: " acelera a memorização.",
            answer: selected.discipline,
            wordBank: [selected.discipline, "improviso"],
            explanation: "Revisão ativa consolida o conteúdo.",
          },
          source: "ai",
        });
        setFeedback({
          type: "ok",
          text: "Aula Interativa criada a partir da sua apostila! Clique em Aulas Interativas para começar.",
        });
      }
    } catch (err) {
      setFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Erro ao processar com IA.",
      });
    } finally {
      setActionLoading(null);
    }
  }

  const fileStreamUrl = selected
    ? `/api/library/file?root=${encodeURIComponent(libraryPath)}&path=${encodeURIComponent(
        selected.relativePath
      )}`
    : "";

  const aiReady = hasAnyConfiguredProvider(aiConfig);

  return (
    <div className="space-y-6">
      {/* Header + Folder Path Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
              Acervo Pessoal Conectado • Leitura Direta do Disco
            </p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">
              Biblioteca Local ({files.length} arquivos)
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Leia suas apostilas PDF, assista às videoaulas MP4 e transforme qualquer trecho em{" "}
              <strong>Aulas Interativas</strong>, <strong>Resumos</strong>,{" "}
              <strong>Flashcards SM-2</strong> ou <strong>Simulados Cebraspe/FGV</strong>.
            </p>
          </div>

          <div className="flex flex-wrap gap-2 text-xs font-semibold">
            <span className="rounded-xl bg-rose-50 px-3 py-2 text-rose-700">
              {counts.pdf} PDFs
            </span>
            <span className="rounded-xl bg-purple-50 px-3 py-2 text-purple-700">
              {counts.video} Vídeos
            </span>
            <span className="rounded-xl bg-emerald-50 px-3 py-2 text-emerald-700">
              {studiedFiles.length} estudados
            </span>
          </div>
        </div>

        {/* Editable Root Path */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onChangeLibraryPath(pathInput.trim() || "D:\\Concurseiro");
          }}
          className="mt-4 flex flex-col gap-2 sm:flex-row"
        >
          <div className="relative flex-1">
            <FolderOpen className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={pathInput}
              onChange={(e) => setPathInput(e.target.value)}
              placeholder="D:\Concurseiro"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-10 pr-4 font-mono text-xs text-slate-800 focus:border-brand-500 focus:bg-white focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Reescanear Pasta
          </button>
        </form>
      </div>

      {!available && !loading && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-950">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
          <div>
            <p className="font-bold">Pasta local indisponível neste ambiente</p>
            <p className="mt-1 text-xs leading-relaxed text-amber-900">
              {scanError}
            </p>
          </div>
        </div>
      )}

      {available && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Searchable File Explorer */}
          <div className="space-y-3 lg:col-span-5">
            <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setVisibleLimit(60);
                  }}
                  placeholder="Buscar apostila, lei, CESPE, PF, TJ-PE..."
                  className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm focus:border-brand-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <select
                  value={collectionFilter}
                  onChange={(e) => setCollectionFilter(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700"
                >
                  <option value="Todas">Todas as pastas</option>
                  {collections.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <select
                  value={disciplineFilter}
                  onChange={(e) => setDisciplineFilter(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700"
                >
                  <option value="Todas">Todas as disciplinas</option>
                  {disciplines.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex gap-1.5">
                {(
                  [
                    { id: "all", label: `Todos (${files.length})` },
                    { id: "pdf", label: `PDF (${counts.pdf})` },
                    { id: "video", label: `Vídeos (${counts.video})` },
                    { id: "text", label: `TXT (${counts.text})` },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setKindFilter(t.id)}
                    className={`flex-1 rounded-lg py-1.5 text-[11px] font-semibold transition ${
                      kindFilter === t.id
                        ? "bg-brand-600 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="max-h-[600px] space-y-1.5 overflow-y-auto pr-1">
              <p className="px-1 text-xs text-slate-500">
                Mostrando {Math.min(visibleLimit, filteredFiles.length)} de{" "}
                {filteredFiles.length} arquivos
              </p>
              {filteredFiles.slice(0, visibleLimit).map((file) => {
                const isSelected = selected?.relativePath === file.relativePath;
                const isDone = studiedFiles.includes(file.relativePath);
                return (
                  <button
                    key={file.relativePath}
                    onClick={() => handleSelectFile(file)}
                    className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left transition ${
                      isSelected
                        ? "border-brand-600 bg-brand-50/70 ring-1 ring-brand-600"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <div
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                        file.kind === "pdf"
                          ? "bg-rose-50 text-rose-600"
                          : file.kind === "video"
                          ? "bg-purple-50 text-purple-600"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {file.kind === "video" ? (
                        <Video className="h-4 w-4" />
                      ) : (
                        <FileText className="h-4 w-4" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <p className="truncate text-xs font-bold text-slate-900">
                          {file.name}
                        </p>
                        {isDone && (
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                        )}
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-slate-500">
                        {file.discipline} • {formatBytes(file.sizeBytes)}
                      </p>
                    </div>
                  </button>
                );
              })}

              {filteredFiles.length > visibleLimit && (
                <button
                  onClick={() => setVisibleLimit((v) => v + 80)}
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 text-xs font-semibold text-brand-700 hover:bg-slate-50"
                >
                  Carregar mais arquivos ({filteredFiles.length - visibleLimit} restantes)
                </button>
              )}
            </div>
          </div>

          {/* Right: Integrated Reader + 1-Click Content Feeder */}
          <div className="space-y-4 lg:col-span-7">
            {!selected ? (
              <div className="flex h-[540px] flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
                <FolderOpen className="h-12 w-12 text-slate-300" />
                <h2 className="mt-3 text-lg font-bold text-slate-800">
                  Selecione uma apostila ou videoaula
                </h2>
                <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-500">
                  Clique em qualquer um dos {files.length} arquivos da sua pasta{" "}
                  <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono">
                    {libraryPath}
                  </code>{" "}
                  à esquerda para ler aqui dentro e gerar Aulas Interativas, Resumos, Flashcards SM-2 ou Simulados.
                </p>
              </div>
            ) : (
              <>
                {/* Selected File Header & Actions */}
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-[11px] font-bold text-brand-700">
                        {selected.discipline} • {selected.collection}
                      </span>
                      <h2 className="mt-1.5 break-words text-base font-bold text-slate-900">
                        {selected.name}
                      </h2>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={() => onToggleStudiedFile(selected.relativePath)}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                          studiedFiles.includes(selected.relativePath)
                            ? "bg-emerald-100 text-emerald-800"
                            : "border border-slate-200 bg-white text-slate-700 hover:bg-emerald-50 hover:text-emerald-700"
                        }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {studiedFiles.includes(selected.relativePath)
                          ? "Estudado"
                          : "Marcar Estudado (+20 XP)"}
                      </button>
                      <a
                        href={fileStreamUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Abrir fora
                      </a>
                    </div>
                  </div>

                  {/* Feed Program Toolbar (PDF & TXT) */}
                  {(selected.kind === "pdf" || selected.kind === "text") && (
                    <div className="mt-4 space-y-3 rounded-xl border border-purple-200 bg-purple-50/40 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-bold text-purple-950">
                          Alimentar o Concursa Pessoal com este material:
                        </p>
                        {selected.kind === "pdf" && (
                          <div className="flex items-center gap-1.5 text-xs">
                            <span className="text-slate-600">Págs.</span>
                            <input
                              type="number"
                              min={1}
                              value={startPage}
                              onChange={(e) => {
                                setStartPage(Math.max(1, Number(e.target.value) || 1));
                                setExtracted(null);
                              }}
                              className="w-14 rounded-lg border border-purple-200 bg-white px-2 py-1 text-center font-mono text-xs"
                            />
                            <span className="text-slate-500">até</span>
                            <input
                              type="number"
                              min={startPage}
                              value={endPage}
                              onChange={(e) => {
                                setEndPage(
                                  Math.max(startPage, Number(e.target.value) || startPage)
                                );
                                setExtracted(null);
                              }}
                              className="w-14 rounded-lg border border-purple-200 bg-white px-2 py-1 text-center font-mono text-xs"
                            />
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={handleSaveRawSummary}
                          disabled={Boolean(actionLoading) || extracting}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                        >
                          {actionLoading === "raw-summary" || extracting ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Save className="h-3.5 w-3.5" />
                          )}
                          Salvar Trecho nos Resumos
                        </button>

                        <button
                          onClick={() => handleGenerateFromFile("lesson")}
                          disabled={!aiReady || Boolean(actionLoading) || extracting}
                          title={aiReady ? "Criar Aula Interativa em 4 etapas" : "Configure uma API gratuita em Configurações"}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-purple-600 px-3 py-2 text-xs font-semibold text-white hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {actionLoading === "lesson" ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Sparkles className="h-3.5 w-3.5" />
                          )}
                          Gerar Aula Interativa
                        </button>

                        <button
                          onClick={() => handleGenerateFromFile("flashcards")}
                          disabled={!aiReady || Boolean(actionLoading) || extracting}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-3 py-2 text-xs font-semibold text-white hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {actionLoading === "flashcards" ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Layers className="h-3.5 w-3.5" />
                          )}
                          5 Flashcards SM-2
                        </button>

                        <button
                          onClick={() => handleGenerateFromFile("questions")}
                          disabled={!aiReady || Boolean(actionLoading) || extracting}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {actionLoading === "questions" ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <FileCheck2 className="h-3.5 w-3.5" />
                          )}
                          5 Questões {activeEdital.banca.toUpperCase()}
                        </button>

                        <button
                          onClick={() => handleGenerateFromFile("summary")}
                          disabled={!aiReady || Boolean(actionLoading) || extracting}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3 py-2 text-xs font-semibold text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {actionLoading === "summary" ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <BookOpen className="h-3.5 w-3.5" />
                          )}
                          Resumo IA
                        </button>
                      </div>

                      {!aiReady && (
                        <p className="text-[11px] text-purple-800">
                          Dica: &ldquo;Salvar Trecho nos Resumos&rdquo; funciona offline agora mesmo. Para os botões de IA, adicione sua chave gratuita em{" "}
                          <button
                            onClick={() => onNavigate("configuracoes")}
                            className="font-bold underline"
                          >
                            Configurações
                          </button>
                          .
                        </p>
                      )}

                      {feedback && (
                        <div
                          className={`rounded-xl px-3.5 py-2 text-xs font-semibold ${
                            feedback.type === "ok"
                              ? "bg-emerald-100 text-emerald-900"
                              : "bg-rose-100 text-rose-800"
                          }`}
                        >
                          {feedback.text}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Integrated Viewer */}
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  {selected.kind === "pdf" ? (
                    <iframe
                      key={fileStreamUrl}
                      src={fileStreamUrl}
                      title={selected.name}
                      className="h-[520px] w-full"
                    />
                  ) : selected.kind === "video" &&
                    [".mp4", ".webm"].includes(selected.extension) ? (
                    <video
                      key={fileStreamUrl}
                      src={fileStreamUrl}
                      controls
                      className="max-h-[480px] w-full bg-black"
                    />
                  ) : selected.kind === "text" ? (
                    <iframe
                      key={fileStreamUrl}
                      src={fileStreamUrl}
                      title={selected.name}
                      className="h-[460px] w-full p-4"
                    />
                  ) : (
                    <div className="p-8 text-center text-sm text-slate-600">
                      <p className="font-semibold">
                        Formato {selected.extension.toUpperCase()} não reproduz nativamente no navegador.
                      </p>
                      <a
                        href={fileStreamUrl}
                        className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Baixar / Abrir no Player do Windows
                      </a>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
