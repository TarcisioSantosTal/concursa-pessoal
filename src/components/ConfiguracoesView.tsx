"use client";

import React, { useRef, useState } from "react";
import {
  Key,
  CheckCircle2,
  XCircle,
  Loader2,
  ExternalLink,
  Download,
  Upload,
  RotateCcw,
  Eye,
  EyeOff,
  Sliders,
  Database,
} from "lucide-react";
import type { AIConfig, AIProvider, AppState, PomodoroConfig } from "@/types";
import { AI_PROVIDER_PRESETS } from "@/lib/ai-providers";
import { callAI } from "@/lib/ai-client";
import { validateBackupJson } from "@/lib/storage";

interface ConfiguracoesViewProps {
  state: AppState;
  onUpdateProfile: (userName: string, dailyTargetMinutes: number) => void;
  onUpdatePomodoro: (pomodoro: PomodoroConfig) => void;
  onUpdateAIConfig: (aiConfig: AIConfig) => void;
  onImportState: (nextState: AppState) => void;
  onResetState: () => void;
}

export function ConfiguracoesView({
  state,
  onUpdateProfile,
  onUpdatePomodoro,
  onUpdateAIConfig,
  onImportState,
  onResetState,
}: ConfiguracoesViewProps) {
  const [showKeys, setShowKeys] = useState<Record<AIProvider, boolean>>({
    gemini: false,
    groq: false,
    openrouter: false,
  });
  const [testingProvider, setTestingProvider] = useState<AIProvider | null>(null);
  const [testResults, setTestResults] = useState<
    Partial<Record<AIProvider, { ok: boolean; message: string }>>
  >({});
  const [backupMessage, setBackupMessage] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  function updateProviderField(
    provider: AIProvider,
    field: "apiKey" | "model",
    value: string
  ) {
    onUpdateAIConfig({
      ...state.aiConfig,
      [provider]: {
        ...state.aiConfig[provider],
        [field]: value,
      },
    });
  }

  async function handleTestProvider(provider: AIProvider) {
    setTestingProvider(provider);
    setTestResults((prev) => ({ ...prev, [provider]: undefined }));
    try {
      const res = await callAI({
        aiConfig: state.aiConfig,
        providerOverride: provider,
        messages: [
          {
            role: "user",
            content:
              "Responda apenas com: Conexão OK com Concursa Pessoal!",
          },
        ],
        temperature: 0.1,
        maxTokens: 60,
      });
      setTestResults((prev) => ({
        ...prev,
        [provider]: {
          ok: true,
          message: `Conectado (${res.model}): ${res.content.slice(0, 70)}`,
        },
      }));
    } catch (err) {
      setTestResults((prev) => ({
        ...prev,
        [provider]: {
          ok: false,
          message: err instanceof Error ? err.message : "Falha na conexão.",
        },
      }));
    } finally {
      setTestingProvider(null);
    }
  }

  function handleExportBackup() {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const dateTag = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `concursa-pessoal-backup-${dateTag}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupMessage({
      type: "ok",
      text: "Backup JSON exportado com sucesso!",
    });
  }

  async function handleImportBackup(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const validation = validateBackupJson(parsed);
      if (!validation.ok) {
        setBackupMessage({ type: "err", text: validation.error });
        return;
      }
      onImportState(validation.state);
      setBackupMessage({
        type: "ok",
        text: "Backup JSON restaurado com sucesso!",
      });
    } catch {
      setBackupMessage({
        type: "err",
        text: "Não foi possível ler o arquivo JSON selecionado.",
      });
    } finally {
      if (importInputRef.current) importInputRef.current.value = "";
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
          Preferências, APIs Gratuitas & Backup
        </p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">Configurações</h1>
        <p className="mt-1 text-sm text-slate-600">
          Configure provedores gratuitos de IA (Gemini, Groq e OpenRouter :free), ajuste seu Pomodoro e gerencie o backup JSON dos dados salvos no navegador.
        </p>
      </div>

      {/* Free AI Providers Section */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <Key className="h-5 w-5 text-brand-600" />
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                APIs Gratuitas de IA (Tutor, Simulados, Resumos, Flashcards e PDF)
              </h2>
              <p className="text-xs text-slate-500">
                Suas chaves ficam salvas apenas no navegador (localStorage) e são enviadas somente ao seu servidor Next.js/Vercel durante as requisições.
              </p>
            </div>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={state.aiConfig.autoFallback}
              onChange={(e) =>
                onUpdateAIConfig({
                  ...state.aiConfig,
                  autoFallback: e.target.checked,
                })
              }
              className="h-4 w-4 rounded text-brand-600"
            />
            Fallback automático entre provedores
          </label>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-3">
          {(["gemini", "groq", "openrouter"] as AIProvider[]).map((provider) => {
            const preset = AI_PROVIDER_PRESETS[provider];
            const creds = state.aiConfig[provider];
            const isActive = state.aiConfig.activeProvider === provider;
            const testResult = testResults[provider];

            return (
              <div
                key={provider}
                className={`flex flex-col justify-between rounded-2xl border p-5 transition ${
                  isActive
                    ? "border-brand-600 bg-brand-50/40 ring-1 ring-brand-600"
                    : "border-slate-200 bg-slate-50/50"
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="inline-block rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold uppercase text-emerald-800">
                        {preset.badge}
                      </span>
                      <h3 className="mt-1.5 text-base font-bold text-slate-900">
                        {preset.label}
                      </h3>
                    </div>
                    <button
                      onClick={() =>
                        onUpdateAIConfig({
                          ...state.aiConfig,
                          activeProvider: provider,
                        })
                      }
                      className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                        isActive
                          ? "bg-brand-600 text-white"
                          : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      {isActive ? "Ativo" : "Usar este"}
                    </button>
                  </div>

                  <p className="text-xs leading-relaxed text-slate-600">
                    {preset.description}
                  </p>

                  {/* API Key */}
                  <div>
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-slate-700">
                        Chave de API
                      </label>
                      <a
                        href={preset.docsUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-600 hover:underline"
                      >
                        Obter chave grátis
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                    <div className="relative mt-1">
                      <input
                        type={showKeys[provider] ? "text" : "password"}
                        value={creds.apiKey}
                        onChange={(e) =>
                          updateProviderField(provider, "apiKey", e.target.value)
                        }
                        placeholder={preset.keyPlaceholder}
                        className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-3 pr-9 font-mono text-xs focus:border-brand-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setShowKeys((prev) => ({
                            ...prev,
                            [provider]: !prev[provider],
                          }))
                        }
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                      >
                        {showKeys[provider] ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Model Picker + Custom */}
                  <div>
                    <label className="text-xs font-semibold text-slate-700">
                      Modelo
                    </label>
                    <select
                      value={
                        preset.models.some((m) => m.id === creds.model)
                          ? creds.model
                          : "__custom__"
                      }
                      onChange={(e) => {
                        if (e.target.value !== "__custom__") {
                          updateProviderField(provider, "model", e.target.value);
                        }
                      }}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800"
                    >
                      {preset.models.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.label}
                        </option>
                      ))}
                      <option value="__custom__">Personalizado (digite abaixo)</option>
                    </select>
                    <input
                      type="text"
                      value={creds.model}
                      onChange={(e) =>
                        updateProviderField(provider, "model", e.target.value)
                      }
                      placeholder="ID do modelo"
                      className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-mono text-[11px] text-slate-700 focus:border-brand-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="mt-4 space-y-2">
                  <button
                    onClick={() => handleTestProvider(provider)}
                    disabled={!creds.apiKey.trim() || testingProvider === provider}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white py-2 text-xs font-semibold text-slate-800 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {testingProvider === provider ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <CheckCircle2 className="h-3.5 w-3.5 text-brand-600" />
                    )}
                    Testar Conexão
                  </button>

                  {testResult && (
                    <div
                      className={`flex items-start gap-1.5 rounded-xl p-2.5 text-[11px] font-medium ${
                        testResult.ok
                          ? "bg-emerald-50 text-emerald-800"
                          : "bg-rose-50 text-rose-700"
                      }`}
                    >
                      {testResult.ok ? (
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      ) : (
                        <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      )}
                      <span className="break-words">{testResult.message}</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Profile + Pomodoro + Backup JSON */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Profile & Pomodoro */}
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2">
            <Sliders className="h-5 w-5 text-brand-600" />
            <h2 className="text-lg font-bold text-slate-900">
              Perfil & Pomodoro
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-slate-600">
                Seu Nome
              </label>
              <input
                type="text"
                value={state.userName}
                onChange={(e) =>
                  onUpdateProfile(e.target.value, state.dailyTargetMinutes)
                }
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">
                Meta Diária (minutos)
              </label>
              <input
                type="number"
                min={15}
                max={720}
                value={state.dailyTargetMinutes}
                onChange={(e) =>
                  onUpdateProfile(
                    state.userName,
                    Math.max(15, Number(e.target.value) || 60)
                  )
                }
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm focus:border-brand-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-600">
                Foco (min)
              </label>
              <input
                type="number"
                min={5}
                max={90}
                value={state.pomodoro.focusMinutes}
                onChange={(e) =>
                  onUpdatePomodoro({
                    ...state.pomodoro,
                    focusMinutes: Math.max(5, Number(e.target.value) || 25),
                  })
                }
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">
                Pausa Curta
              </label>
              <input
                type="number"
                min={1}
                max={30}
                value={state.pomodoro.shortBreakMinutes}
                onChange={(e) =>
                  onUpdatePomodoro({
                    ...state.pomodoro,
                    shortBreakMinutes: Math.max(1, Number(e.target.value) || 5),
                  })
                }
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">
                Pausa Longa
              </label>
              <input
                type="number"
                min={5}
                max={60}
                value={state.pomodoro.longBreakMinutes}
                onChange={(e) =>
                  onUpdatePomodoro({
                    ...state.pomodoro,
                    longBreakMinutes: Math.max(5, Number(e.target.value) || 15),
                  })
                }
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm"
              />
            </div>
          </div>
        </div>

        {/* Persistence + JSON Backup */}
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2">
            <Database className="h-5 w-5 text-brand-600" />
            <h2 className="text-lg font-bold text-slate-900">
              Persistência Local & Backup JSON
            </h2>
          </div>
          <p className="text-xs leading-relaxed text-slate-600">
            Todos os seus dados (editais verticalizados, progresso, resumos, flashcards SM-2, simulados, sessões Pomodoro e chaves de IA) são salvos automaticamente no navegador. Exporte um backup JSON periodicamente para levar para outro dispositivo.
          </p>

          <div className="flex flex-wrap gap-2.5">
            <button
              onClick={handleExportBackup}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
            >
              <Download className="h-4 w-4" />
              Exportar Backup JSON
            </button>

            <input
              ref={importInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleImportBackup}
              className="hidden"
            />
            <button
              onClick={() => importInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              <Upload className="h-4 w-4" />
              Importar Backup JSON
            </button>

            <button
              onClick={() => {
                if (
                  window.confirm(
                    "Deseja restaurar todos os dados para o padrão inicial? Recomendamos exportar um backup JSON antes."
                  )
                ) {
                  onResetState();
                  setBackupMessage({
                    type: "ok",
                    text: "Dados restaurados para o estado padrão.",
                  });
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700 hover:bg-rose-100"
            >
              <RotateCcw className="h-4 w-4" />
              Resetar
            </button>
          </div>

          {backupMessage && (
            <div
              className={`rounded-xl px-4 py-2.5 text-xs font-semibold ${
                backupMessage.type === "ok"
                  ? "bg-emerald-50 text-emerald-800"
                  : "bg-rose-50 text-rose-700"
              }`}
            >
              {backupMessage.text}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
