import type { InteractiveLesson } from "@/types";

export interface LevelInfo {
  level: number;
  title: string;
  currentXp: number;
  nextLevelXp: number;
  progressPct: number;
}

const LEVEL_TIERS = [
  { minXp: 0, title: "Iniciante Focado" },
  { minXp: 150, title: "Constância Ativa" },
  { minXp: 400, title: "Estrategista de Edital" },
  { minXp: 800, title: "Domínio de Banca" },
  { minXp: 1400, title: "Pontuação Líquida" },
  { minXp: 2200, title: "Alto Rendimento" },
  { minXp: 3500, title: "Nomeação à Vista" },
];

export function getLevelInfo(xp: number): LevelInfo {
  const safeXp = Math.max(0, Math.floor(xp || 0));
  let idx = 0;
  for (let i = 0; i < LEVEL_TIERS.length; i++) {
    if (safeXp >= LEVEL_TIERS[i].minXp) {
      idx = i;
    }
  }
  const currentTier = LEVEL_TIERS[idx];
  const nextTier = LEVEL_TIERS[idx + 1];
  if (!nextTier) {
    return {
      level: idx + 1,
      title: currentTier.title,
      currentXp: safeXp,
      nextLevelXp: safeXp,
      progressPct: 100,
    };
  }
  const span = nextTier.minXp - currentTier.minXp;
  const gained = safeXp - currentTier.minXp;
  return {
    level: idx + 1,
    title: currentTier.title,
    currentXp: safeXp,
    nextLevelXp: nextTier.minXp,
    progressPct: Math.min(100, Math.max(0, Math.round((gained / span) * 100))),
  };
}

export const PRESET_INTERACTIVE_LESSONS: InteractiveLesson[] = [
  {
    id: "lesson-atos-adm",
    discipline: "Direito Administrativo",
    topic: "Atos Administrativos: Requisitos e Atributos",
    bancaTip:
      "Cebraspe e FGV adoram trocar 'atributos' por 'requisitos' e afirmar que a autoexecutoriedade está presente em TODOS os atos (falso — ex.: cobrança judicial de multa não é autoexecutória).",
    durationMinutes: 6,
    summaryBlocks: [
      {
        heading: "1. Os 5 Requisitos de Validade (CO-FI-FO-M-OB)",
        body: "Todo ato administrativo precisa de Competência, Finalidade, Forma, Motivo e Objeto. Os três primeiros (CO-FI-FO) são sempre vinculados; Motivo e Objeto formam o mérito administrativo e podem ser discricionários.",
      },
      {
        heading: "2. Os Atributos do Ato (P-A-T-I)",
        body: "São as qualidades que diferenciam o ato administrativo do ato privado: Presunção de legitimidade (relativa/juris tantum), Autoexecutoriedade, Tipicidade e Imperatividade.",
      },
      {
        heading: "3. Extinção: Anulação vs. Revogação",
        body: "Anulação = vício de ilegalidade, feita pela Administração ou Judiciário, efeito ex tunc (retroage). Revogação = conveniência/oportunidade, SOMENTE pela Administração, efeito ex nunc (não retroage).",
      },
    ],
    mnemonic: {
      acronym: "PATI",
      title: "Atributos do Ato Administrativo (clique em cada letra)",
      letters: [
        { letter: "P", meaning: "Presunção de legitimidade e veracidade (relativa — admite prova em contrário)" },
        { letter: "A", meaning: "Autoexecutoriedade (execução direta sem precisar do Judiciário, quando prevista em lei ou urgência)" },
        { letter: "T", meaning: "Tipicidade (o ato deve corresponder a figuras previamente definidas em lei)" },
        { letter: "I", meaning: "Imperatividade (impõe obrigações a terceiros independentemente de concordância)" },
      ],
    },
    traps: [
      {
        myth: "A presunção de legitimidade é absoluta e impede o particular de contestar o ato.",
        truth: "FALSO! É presunção RELATIVA (juris tantum): inverte o ônus da prova, cabendo ao particular provar a ilegalidade.",
      },
      {
        myth: "O Poder Judiciário pode revogar ato administrativo inconveniente do Poder Executivo.",
        truth: "FALSO! O Judiciário só ANULA por ilegalidade. Revogação por mérito é exclusiva da própria Administração.",
      },
    ],
    quiz: [
      {
        question:
          "(Estilo Cebraspe) A presunção de legitimidade dos atos administrativos é relativa, transferindo ao administrado o ônus de provar eventual vício de ilegalidade.",
        options: ["Certo", "Errado"],
        correctIndex: 0,
        explanation:
          "Correto! Presunção relativa (juris tantum) significa que o ato presume-se válido até prova em contrário, invertendo o ônus da prova.",
      },
      {
        question:
          "(Estilo FGV) Em relação aos elementos do ato administrativo, assinale aqueles que compõem o chamado mérito administrativo nos atos discricionários:",
        options: [
          "A) Competência e Finalidade.",
          "B) Forma e Objeto.",
          "C) Motivo e Objeto.",
          "D) Finalidade e Forma.",
        ],
        correctIndex: 2,
        explanation:
          "Gabarito C! CO-FI-FO (Competência, Finalidade e Forma) são vinculados. O mérito administrativo reside na valoração do Motivo e do Objeto.",
      },
    ],
    cloze: {
      prompt: "Complete a regra de ouro sobre extinção do ato administrativo:",
      sentenceBefore: "A revogação incide sobre atos válidos por razões de mérito e produz efeitos ",
      sentenceAfter: " (não retroativos), respeitando os direitos adquiridos.",
      answer: "ex nunc",
      wordBank: ["ex tunc", "ex nunc", "vinculados", "absolutos"],
      explanation:
        "Macete: RevoGAÇÃO = 'N' de Nunca retroage = ex Nunc. AnulAÇão = 'T' de Tudo retroage = ex Tunc.",
    },
    source: "preset",
  },
  {
    id: "lesson-cf-art5",
    discipline: "Direito Constitucional",
    topic: "Direitos Fundamentais e Remédios Constitucionais",
    bancaTip:
      "As bancas testam a diferença exata entre os 5 remédios constitucionais e as 4 exceções da inviolabilidade do domicílio (dia vs. noite).",
    durationMinutes: 6,
    summaryBlocks: [
      {
        heading: "1. Inviolabilidade do Domicílio (Art. 5º, XI)",
        body: "Sem consentimento do morador, só se entra a qualquer hora (dia ou noite) em 3 casos: Flagrante delito, Desastre ou Prestar socorro. Por ordem judicial, APENAS durante o dia.",
      },
      {
        heading: "2. Remédios Constitucionais Gratuitos",
        body: "São gratuitos (Art. 5º, LXXVII) o Habeas Corpus e o Habeas Data. A Ação Popular é isenta de custas judiciais, salvo comprovada má-fé do autor.",
      },
      {
        heading: "3. Mandado de Segurança vs. Habeas Data",
        body: "Habeas Data protege informações pessoais do próprio impetrante em bancos públicos. Mandado de Segurança protege direito líquido e certo não amparado por HC ou HD (ex.: certidões de interesse geral).",
      },
    ],
    mnemonic: {
      acronym: "FDS-J",
      title: "Quando pode entrar na casa sem consentimento (clique nas letras)",
      letters: [
        { letter: "F", meaning: "Flagrante delito — dia ou noite" },
        { letter: "D", meaning: "Desastre — dia ou noite" },
        { letter: "S", meaning: "Socorro (prestar socorro) — dia ou noite" },
        { letter: "J", meaning: "Judicial (determinação judicial) — SOMENTE durante o dia" },
      ],
    },
    traps: [
      {
        myth: "Com mandado judicial expedido por juiz criminal, a polícia pode entrar na residência à noite.",
        truth: "FALSO! Determinação judicial só autoriza o ingresso DURANTE O DIA.",
      },
      {
        myth: "Qualquer pessoa residente no Brasil pode ajuizar Ação Popular.",
        truth: "FALSO! Somente o CIDADÃO (quem está em pleno gozo dos direitos políticos — título de eleitor).",
      },
    ],
    quiz: [
      {
        question:
          "(Estilo Cebraspe) São gratuitas as ações de habeas corpus e habeas data, e, na forma da lei, os atos necessários ao exercício da cidadania.",
        options: ["Certo", "Errado"],
        correctIndex: 0,
        explanation: "Literalidade exata do Art. 5º, inciso LXXVII, da Constituição Federal.",
      },
      {
        question:
          "(Estilo FGV) João teve negado acesso a dados pessoais sobre si mesmo constantes em cadastro governamental. O remédio constitucional cabível é:",
        options: [
          "A) Mandado de Segurança.",
          "B) Habeas Corpus.",
          "C) Habeas Data.",
          "D) Mandado de Injunção.",
        ],
        correctIndex: 2,
        explanation:
          "Gabarito C! Dados relativos à pessoa do próprio impetrante em registros públicos = Habeas Data (exige recusa administrativa prévia — Súmula 2 STJ).",
      },
    ],
    cloze: {
      prompt: "Fixe a legitimidade ativa da Ação Popular:",
      sentenceBefore: "A Ação Popular somente pode ser proposta por ",
      sentenceAfter: " em pleno gozo de seus direitos políticos, visando anular ato lesivo ao patrimônio público.",
      answer: "cidadão",
      wordBank: ["qualquer estrangeiro", "cidadão", "pessoa jurídica", "Ministério Público"],
      explanation:
        "Apenas o cidadão (pessoa física com título de eleitor regular) tem legitimidade ativa para propor Ação Popular (Súmula 365 STF veda pessoa jurídica).",
    },
    source: "preset",
  },
  {
    id: "lesson-portugues-crase",
    discipline: "Língua Portuguesa",
    topic: "Crase: Casos Obrigatórios, Proibidos e Facultativos",
    bancaTip:
      "Regra prática infalível: troque a palavra feminina por uma masculina equivalente. Se virar 'ao', tem crase! Mas lembre-se sempre dos 3 casos facultativos.",
    durationMinutes: 5,
    summaryBlocks: [
      {
        heading: "1. Fórmula da Crase (a + a = à)",
        body: "Crase é a fusão da preposição 'a' (exigida pelo verbo ou nome) com o artigo 'a(s)' ou com o 'a' inicial dos pronomes demonstrativos aquele(s), aquela(s), aquilo.",
      },
      {
        heading: "2. Proibições Clássicas de Prova",
        body: "NUNCA use crase antes de: verbos (a partir), palavras masculinas (a prazo), pronomes pessoais/indefinidos (a ela, a uma pessoa), 'a' no singular antes de palavra no plural (a pessoas).",
      },
      {
        heading: "3. Os 3 Casos Facultativos (ATÉ - MINHA - MARIA)",
        body: "A crase é facultativa: (1) após a preposição 'até', (2) antes de pronome possessivo feminino singular e (3) antes de nome próprio feminino.",
      },
    ],
    mnemonic: {
      acronym: "AMM",
      title: "Os 3 casos de Crase FACULTATIVA (clique nas letras)",
      letters: [
        { letter: "A", meaning: "Após a preposição 'ATÉ' (Fui até a / até à praça)" },
        { letter: "M", meaning: "Antes de pronome possessivo feminino singular — 'MINHA' (Refiro-me a / à minha meta)" },
        { letter: "M", meaning: "Antes de nome próprio feminino — 'MARIA' (Entreguei o edital a / à Maria)" },
      ],
    },
    traps: [
      {
        myth: "Em 'Refiro-me à pessoas dedicadas', a crase está correta porque 'pessoas' é feminina.",
        truth: "FALSO! 'A' no singular antes de palavra no plural NUNCA leva crase (o certo é 'a pessoas' ou 'às pessoas').",
      },
      {
        myth: "Em 'Cheguei à uma hora da tarde', não há crase antes de 'uma'.",
        truth: "CUIDADO! Antes de artigo indefinido não há crase, mas em HORA EXATA ('à uma hora', 'às 14h') a crase é OBRIGATÓRIA!",
      },
    ],
    quiz: [
      {
        question:
          "(Estilo Cebraspe) Em 'O edital foi entregue à sua coordenadora', a retirada do acento indicativo de crase manteria a correção gramatical do período.",
        options: ["Certo", "Errado"],
        correctIndex: 0,
        explanation:
          "Correto! Antes de pronome possessivo feminino no singular ('sua'), a crase é facultativa.",
      },
      {
        question: "(Estilo FGV) Assinale a frase em que o emprego da crase está INCORRETO:",
        options: [
          "A) A prova começará às 13 horas.",
          "B) Dirigiu-se àquela sala de estudos.",
          "C) O candidato começou à estudar cedo.",
          "D) Fui até à biblioteca municipal.",
        ],
        correctIndex: 2,
        explanation:
          "Gabarito C! Nunca ocorre crase antes de verbo ('estudar'). O correto é 'começou a estudar'.",
      },
    ],
    cloze: {
      prompt: "Teste seu reflexo de prova:",
      sentenceBefore: "A crase é estritamente proibida quando o 'a' está no singular antes de uma palavra no ",
      sentenceAfter: ", pois indica ausência de artigo definido.",
      answer: "plural",
      wordBank: ["feminino", "plural", "passado", "imperativo"],
      explanation:
        "Regra de ouro: 'a' singular + palavra no plural = crase nem a pau! ('a pessoas', 'a normas').",
    },
    source: "preset",
  },
  {
    id: "lesson-rlm-equivalencias",
    discipline: "Raciocínio Lógico",
    topic: "Proposições, Equivalências e Negações da Condicional",
    bancaTip:
      "80% das questões de lógica de Cebraspe e FGV cobram a negação de P → Q (MANÉ) e as 2 equivalências de P → Q (Contrapositiva e NEyMAr).",
    durationMinutes: 5,
    summaryBlocks: [
      {
        heading: "1. Negação da Condicional (P → Q): Regra MANÉ",
        body: "Para negar 'Se P, então Q', NUNCA use 'Se... então'. MAntém a primeira E NEga a segunda: P ∧ ¬Q.",
      },
      {
        heading: "2. Equivalência 1 — Contrapositiva",
        body: "P → Q equivale a ¬Q → ¬P. Você INVERTE a ordem das proposições e NEGA as duas mantendo o 'Se... então'.",
      },
      {
        heading: "3. Equivalência 2 — Disjunção (NEyMAr)",
        body: "P → Q equivale a ¬P ∨ Q. NEga a primeira, troca o 'Se... então' por OU, e MAntém a segunda.",
      },
    ],
    mnemonic: {
      acronym: "MANÉ",
      title: "Negação de 'Se P, então Q' (clique nas letras)",
      letters: [
        { letter: "M", meaning: "MAntém a primeira proposição (P)" },
        { letter: "A", meaning: "Aplica o conectivo 'E' (∧) — nunca 'Se... então'!" },
        { letter: "N", meaning: "NEga a segunda proposição (¬Q)" },
        { letter: "É", meaning: "É só isso: ¬(P → Q) ≡ P ∧ ¬Q" },
      ],
    },
    traps: [
      {
        myth: "A negação de 'Se estudo, passo' é 'Se não estudo, não passo'.",
        truth: "FALSO! Pegadinha número 1 do Brasil. A negação correta é 'Estudo E NÃO passo' (MANÉ).",
      },
      {
        myth: "Para fazer a equivalência de P → Q, basta negar as duas sem inverter (¬P → ¬Q).",
        truth: "FALSO! Se negar sem inverter, vira a inversa (que NÃO é equivalente). Precisa inverter E negar: ¬Q → ¬P.",
      },
    ],
    quiz: [
      {
        question:
          "(Estilo FGV) Uma proposição logicamente equivalente a 'Se chove, então levo guarda-chuva' é:",
        options: [
          "A) Se não chove, então não levo guarda-chuva.",
          "B) Não chove ou levo guarda-chuva.",
          "C) Chove e não levo guarda-chuva.",
          "D) Se levo guarda-chuva, então chove.",
        ],
        correctIndex: 1,
        explanation:
          "Gabarito B! Regra NEyMAr (¬P ∨ Q): nega a primeira ('Não chove'), troca por OU, mantém a segunda ('levo guarda-chuva').",
      },
      {
        question:
          "(Estilo Cebraspe) A negação de 'Se há revisão espaçada, então há retenção' é 'Há revisão espaçada e não há retenção'.",
        options: ["Certo", "Errado"],
        correctIndex: 0,
        explanation: "Perfeito! Aplicou a regra MANÉ (P ∧ ¬Q).",
      },
    ],
    cloze: {
      prompt: "Complete a fórmula da contrapositiva:",
      sentenceBefore: "A equivalência contrapositiva de P → Q exige inverter a ordem e negar ambas, resultando em ",
      sentenceAfter: ".",
      answer: "¬Q → ¬P",
      wordBank: ["¬P → ¬Q", "¬Q → ¬P", "P ∧ ¬Q", "Q → P"],
      explanation: "Na contrapositiva, volta negando tudo: ¬Q → ¬P.",
    },
    source: "preset",
  },
];
