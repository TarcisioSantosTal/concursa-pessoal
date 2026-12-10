# Concursa Pessoal

Plataforma pessoal completa de estudos para concursos públicos em **Next.js + TypeScript**, pronta para deploy na **Vercel** e execução local na porta **3010**.

## Funcionalidades

- **Hoje + Pomodoro**: Painel diário com meta de estudo, timer Pomodoro configurável (foco, pausa curta e pausa longa com aviso sonoro), vínculo por disciplina e checklist de metas do dia.
- **Edital Verticalizado (PDF + 6 Editais Prontos)**:
  - 6 editais prontos completos: **Polícia Federal (Agente)**, **INSS (Técnico)**, **Receita Federal (Auditor-Fiscal)**, **TJ-SP (Escrevente)**, **Banco do Brasil (Escriturário)** e **CNU (Bloco 7)**.
  - **Upload de PDF/TXT** com extração automática e opção de refino estruturado com IA.
  - Checklist verticalizado por tópico: Teoria, Revisão 1, Revisão 2, Questões e prioridade.
- **Resumos**: Caderno pessoal por disciplina com tags, visualização limpa e geração de resumos esquematizados com IA.
- **Flashcards SM-2**: Algoritmo real **SuperMemo 2 (SM-2)** com cálculo automático de intervalo e fator de facilidade (Errei / Difícil / Bom / Fácil) + geração em lote com IA.
- **Simulados por Banca (Cebraspe / FGV)**:
  - **Cebraspe (Certo/Errado)** com regra opcional de *1 errada anula 1 certa* e botão *Deixar em branco*.
  - **FGV (Múltipla Escolha A-E)** com gabarito comentado.
  - Gerador de questões inéditas com IA no estilo da banca.
- **Tutor IA 24h**: Chat contextualizado com o edital ativo e prompts rápidos.
- **Desempenho**: Gráfico dos últimos 7 dias, comparativo Cebraspe vs. FGV, avanço por disciplina e histórico.
- **Configurações**: Suporte a APIs gratuitas (**Google Gemini**, **Groq** e **OpenRouter `:free`**) com fallback automático e teste de conexão, persistência no navegador (`localStorage`) e **Backup JSON** (exportar/importar).

## Executar localmente (porta 3010)

```bash
npm install
npm run dev
```

Acesse: [http://localhost:3010](http://localhost:3010)

## Build de produção (Vercel)

```bash
npm run build
npm start
```
