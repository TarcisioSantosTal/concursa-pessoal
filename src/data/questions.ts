import type { ExamQuestion, Flashcard, SummaryNote } from "@/types";
import { getTodayISO } from "@/lib/sm2";

export const BUILTIN_QUESTIONS: ExamQuestion[] = [
  // ===================== CEBRASPE (Certo / Errado) =====================
  {
    id: "q-ceb-1",
    banca: "cebraspe",
    discipline: "Direito Constitucional",
    topic: "Direitos e garantias fundamentais (Art. 5º)",
    year: "2024",
    examRef: "Cebraspe — Polícia Federal (Estilo)",
    statement:
      "A casa é asilo inviolável do indivíduo, ninguém nela podendo penetrar sem consentimento do morador, salvo em caso de flagrante delito ou desastre, ou para prestar socorro, ou, durante o dia, por determinação judicial.",
    options: ["Certo", "Errado"],
    correctIndex: 0,
    explanation:
      "Correto. Reproduz fielmente o Art. 5º, XI, da CF/88. Em flagrante delito, desastre ou para prestar socorro, o ingresso pode ocorrer a qualquer hora (dia ou noite); por determinação judicial, apenas durante o dia.",
  },
  {
    id: "q-ceb-2",
    banca: "cebraspe",
    discipline: "Direito Administrativo",
    topic: "Atos administrativos",
    year: "2024",
    examRef: "Cebraspe — PF / INSS (Estilo)",
    statement:
      "A revogação de um ato administrativo produz efeitos retroativos (ex tunc) e pode ser realizada tanto pela própria Administração Pública quanto pelo Poder Judiciário no exercício de sua função típica jurisdicional.",
    options: ["Certo", "Errado"],
    correctIndex: 1,
    explanation:
      "Errado por dois motivos clássicos de prova Cebraspe: (1) a revogação produz efeitos prospectivos (ex nunc), respeitando direitos adquiridos; (2) o Judiciário, na função jurisdicional, não revoga atos administrativos de outros Poderes por mérito, apenas os anula por ilegalidade.",
  },
  {
    id: "q-ceb-3",
    banca: "cebraspe",
    discipline: "Direito Previdenciário",
    topic: "Seguridade Social na CF/88",
    year: "2024",
    examRef: "Cebraspe — INSS (Estilo)",
    statement:
      "A assistência social será prestada a quem dela necessitar, independentemente de contribuição à seguridade social, sendo devida a garantia de um salário mínimo de benefício mensal à pessoa com deficiência e ao idoso que comprovem não possuir meios de prover a própria manutenção ou de tê-la provida por sua família.",
    options: ["Certo", "Errado"],
    correctIndex: 0,
    explanation:
      "Correto. Trata-se da literalidade do Art. 203, caput e inciso V, da Constituição Federal (base constitucional do BPC/LOAS).",
  },
  {
    id: "q-ceb-4",
    banca: "cebraspe",
    discipline: "Língua Portuguesa",
    topic: "Crase e Regência",
    year: "2024",
    examRef: "Cebraspe — Geral (Estilo)",
    statement:
      "No trecho 'O servidor encaminhou o processo àquela diretoria visando a celeridade', a substituição de 'àquela diretoria' por 'a uma diretoria' exigiria a manutenção do acento indicativo de crase para preservar a correção gramatical.",
    options: ["Certo", "Errado"],
    correctIndex: 1,
    explanation:
      "Errado. Não ocorre crase antes de artigo indefinido ('uma'). Em 'àquela', há fusão da preposição 'a' com o 'a' inicial do pronome demonstrativo 'aquela'; já em 'a uma diretoria', há apenas a preposição 'a'.",
  },
  {
    id: "q-ceb-5",
    banca: "cebraspe",
    discipline: "Informática e Tecnologia da Informação",
    topic: "Segurança da Informação",
    year: "2025",
    examRef: "Cebraspe — PF (Estilo)",
    statement:
      "Na criptografia assimétrica, utiliza-se um par de chaves matematicamente relacionadas: para garantir a confidencialidade de uma mensagem enviada a determinado destinatário, o remetente deve cifrá-la com a chave pública desse destinatário.",
    options: ["Certo", "Errado"],
    correctIndex: 0,
    explanation:
      "Correto. Para confidencialidade, cifra-se com a chave pública do destinatário (assim só a chave privada dele consegue decifrar). Já na assinatura digital (autenticidade/integridade), usa-se a chave privada do remetente.",
  },
  {
    id: "q-ceb-6",
    banca: "cebraspe",
    discipline: "Direito Penal e Processual Penal",
    topic: "Inquérito Policial",
    year: "2024",
    examRef: "Cebraspe — PF (Estilo)",
    statement:
      "A autoridade policial poderá mandar arquivar os autos do inquérito policial sempre que constatar, de forma inequívoca, a atipicidade da conduta investigada.",
    options: ["Certo", "Errado"],
    correctIndex: 1,
    explanation:
      "Errado. Conforme o Art. 17 do CPP (princípio da indisponibilidade), a autoridade policial NÃO poderá mandar arquivar autos de inquérito policial em nenhuma hipótese.",
  },
  {
    id: "q-ceb-7",
    banca: "cebraspe",
    discipline: "Contabilidade Geral",
    topic: "Equação Patrimonial e Fatos Contábeis",
    year: "2024",
    examRef: "Cebraspe — PF (Estilo)",
    statement:
      "A compra de mercadorias para revenda, paga metade à vista e metade a prazo, configura um fato contábil permutativo, não alterando o valor do Patrimônio Líquido da entidade.",
    options: ["Certo", "Errado"],
    correctIndex: 0,
    explanation:
      "Correto. Aumenta o Ativo (Estoques), diminui o Ativo (Caixa) em metade do valor e aumenta o Passivo (Fornecedores) na outra metade. O Patrimônio Líquido permanece inalterado: fato puramente permutativo.",
  },
  {
    id: "q-ceb-8",
    banca: "cebraspe",
    discipline: "Raciocínio Lógico",
    topic: "Equivalências e Negações",
    year: "2025",
    examRef: "Cebraspe — INSS/PF (Estilo)",
    statement:
      "A negação lógica da proposição 'Se o candidato estuda revisões periódicas, então ele consolida a memória' é logicamente equivalente a 'Se o candidato não estuda revisões periódicas, então ele não consolida a memória'.",
    options: ["Certo", "Errado"],
    correctIndex: 1,
    explanation:
      "Errado! Pegadinha clássica Cebraspe. A negação de P → Q é P ∧ ¬Q ('O candidato estuda revisões periódicas E NÃO consolida a memória'). A frase apresentada no item é a inversa (¬P → ¬Q), que não é nem negação nem equivalência.",
  },

  // ===================== FGV (Múltipla Escolha A-E) =====================
  {
    id: "q-fgv-1",
    banca: "fgv",
    discipline: "Direito Tributário",
    topic: "Limitações Constitucionais ao Poder de Tributar",
    year: "2024",
    examRef: "FGV — Receita Federal (Estilo)",
    statement:
      "A União publicou lei ordinária em 10 de novembro de determinado exercício financeiro majorando a alíquota do Imposto sobre a Renda (IR) e a alíquota do Imposto sobre Produtos Industrializados (IPI). Considerando os princípios da anterioridade anual e nonagesimal na CF/88, assinale a afirmativa correta:",
    options: [
      "A) Ambos os aumentos somente poderão ser cobrados após decorridos 90 dias da publicação e no exercício financeiro seguinte.",
      "B) O aumento do IR poderá ser cobrado já em 1º de janeiro do ano seguinte (exceção à noventena), enquanto o do IPI só poderá ser cobrado após 90 dias da publicação (exceção à anterioridade anual).",
      "C) Tanto o IR quanto o IPI são exceções simultâneas à anterioridade anual e à noventena, podendo ser cobrados imediatamente.",
      "D) O aumento do IPI poderá ser cobrado em 1º de janeiro do ano seguinte, enquanto o do IR submete-se apenas à noventena.",
      "E) Nenhum dos tributos pode ter alíquota majorada por lei ordinária, exigindo-se lei complementar.",
    ],
    correctIndex: 1,
    explanation:
      "Gabarito B. O IR respeita a anterioridade anual, mas é exceção à noventena (Art. 150, § 1º, CF). O IPI é exceção à anterioridade anual, mas respeita a noventena (90 dias).",
  },
  {
    id: "q-fgv-2",
    banca: "fgv",
    discipline: "Língua Portuguesa",
    topic: "Semântica e Reescrita (Estilo FGV)",
    year: "2024",
    examRef: "FGV — Área Fiscal / Tribunais (Estilo)",
    statement:
      "Considere a frase: 'Embora o edital fosse extenso, a candidata manteve a constância diária e alcançou a aprovação.' Assinale a opção em que a reescrita preserva integralmente o sentido original de concessão:",
    options: [
      "A) Como o edital era extenso, a candidata manteve a constância diária e alcançou a aprovação.",
      "B) Caso o edital fosse extenso, a candidata manteria a constância diária e alcançaria a aprovação.",
      "C) Conquanto o edital fosse extenso, a candidata manteve a constância diária e alcançou a aprovação.",
      "D) Portanto o edital era extenso, a candidata manteve a constância diária e alcançou a aprovação.",
      "E) À medida que o edital era extenso, a candidata manteve a constância diária e alcançou a aprovação.",
    ],
    correctIndex: 2,
    explanation:
      "Gabarito C. 'Conquanto' é conjunção subordinativa concessiva, equivalente exata de 'Embora'. As demais alteram a relação lógica para causa (A), condição (B), conclusão (D) e proporção (E).",
  },
  {
    id: "q-fgv-3",
    banca: "fgv",
    discipline: "Direito Administrativo",
    topic: "Nova Lei de Licitações (Lei 14.133/2021)",
    year: "2025",
    examRef: "FGV — CNU / Tribunais (Estilo)",
    statement:
      "Determinado órgão federal precisa contratar solução tecnológica inovadora cujo objeto envolve inovação técnica que demanda diálogo prévio com licitantes previamente selecionados para desenvolver alternativas capazes de atender às necessidades da Administração. Nos termos da Lei nº 14.133/2021, a modalidade licitatória adequada é:",
    options: [
      "A) Pregão eletrônico.",
      "B) Concurso.",
      "C) Leilão.",
      "D) Diálogo competitivo.",
      "E) Tomada de preços.",
    ],
    correctIndex: 3,
    explanation:
      "Gabarito D. O Diálogo Competitivo (Art. 32 da Lei 14.133/2021) foi criado exatamente para contratações de inovação tecnológica/técnica em que a Administração dialoga com licitantes pré-selecionados. Note ainda que a 'Tomada de preços' foi extinta pela nova lei.",
  },
  {
    id: "q-fgv-4",
    banca: "fgv",
    discipline: "Administração Financeira e Orçamentária (AFO)",
    topic: "Princípios Orçamentários e LRF",
    year: "2024",
    examRef: "FGV — CNU / RFB (Estilo)",
    statement:
      "Em determinado município, o Poder Executivo incluiu na Lei Orçamentária Anual (LOA) dispositivo que alterava o estatuto dos servidores municipais, concedendo nova licença remunerada sem relação com previsão de receita ou fixação de despesa. Tal prática viola diretamente o princípio orçamentário da:",
    options: [
      "A) Universalidade.",
      "B) Anualidade.",
      "C) Exclusividade.",
      "D) Não afetação das receitas.",
      "E) Unidade.",
    ],
    correctIndex: 2,
    explanation:
      "Gabarito C. Pelo Princípio da Exclusividade (Art. 165, § 8º, CF/88), a LOA não conterá dispositivo estranho à previsão da receita e à fixação da despesa (proibição das chamadas 'caudas orçamentárias').",
  },
  {
    id: "q-fgv-5",
    banca: "fgv",
    discipline: "Conhecimentos Bancários",
    topic: "Sistema Financeiro Nacional",
    year: "2024",
    examRef: "FGV — Carreiras Bancárias (Estilo)",
    statement:
      "No âmbito do Sistema Financeiro Nacional (SFN), o órgão normativo máximo responsável por formular a política da moeda e do crédito, objetivando a estabilidade da moeda e o desenvolvimento econômico e social do País, é o(a):",
    options: [
      "A) Banco Central do Brasil (BCB).",
      "B) Conselho Monetário Nacional (CMN).",
      "C) Comissão de Valores Mobiliários (CVM).",
      "D) Banco do Brasil S.A.",
      "E) Tesouro Nacional.",
    ],
    correctIndex: 1,
    explanation:
      "Gabarito B. O CMN é o órgão normativo máximo do SFN. O BCB e a CVM são entidades supervisoras/executoras das normas expedidas pelo CMN.",
  },
  {
    id: "q-fgv-6",
    banca: "fgv",
    discipline: "Direito Processual Civil",
    topic: "Tutela Provisória e Prazos (CPC)",
    year: "2024",
    examRef: "FGV — TJ-SP / Tribunais (Estilo)",
    statement:
      "De acordo com o Código de Processo Civil (Lei nº 13.105/2015), na contagem de prazo processual em dias, estabelecido por lei ou pelo juiz:",
    options: [
      "A) Computam-se todos os dias corridos, incluindo sábados, domingos e feriados.",
      "B) Computam-se somente os dias úteis, excluindo-se o dia do começo e incluindo-se o dia do vencimento.",
      "C) Computam-se somente os dias úteis, incluindo-se o dia do começo e excluindo-se o dia do vencimento.",
      "D) A regra dos dias úteis aplica-se também aos prazos de direito material, como prescrição e decadência.",
      "E) Os prazos de 15 dias para contestação são contados em dobro para todos os réus, mesmo com o mesmo advogado em processo eletrônico.",
    ],
    correctIndex: 1,
    explanation:
      "Gabarito B. Arts. 219 e 224 do CPC: prazos processuais em dias contam-se somente em dias úteis, excluindo o dia do começo e incluindo o do vencimento. Prazos de direito material (prescrição/decadência) são corridos.",
  },
];

export function createStarterFlashcards(): Flashcard[] {
  const today = getTodayISO();
  const now = new Date().toISOString();
  return [
    {
      id: "fc-seed-1",
      discipline: "Direito Administrativo",
      topic: "Atos Administrativos",
      front: "Quais são os 5 requisitos (elementos) de validade do ato administrativo? (Mnemônico COFIFOMOOB)",
      back: "Competência, Finalidade, Forma, Motivo e Objeto. Os três primeiros (CO-FI-FO) são sempre vinculados; Motivo e Objeto podem ser discricionários.",
      repetitions: 0,
      interval: 1,
      easeFactor: 2.5,
      nextReviewDate: today,
      lapses: 0,
      createdAt: now,
    },
    {
      id: "fc-seed-2",
      discipline: "Direito Constitucional",
      topic: "Remédios Constitucionais",
      front: "Qual a diferença entre Habeas Data e Mandado de Segurança para obtenção de informações?",
      back: "Habeas Data: informações RELATIVAS À PESSOA DO IMPETRANTE em registros/bancos de dados governamentais ou de caráter público (ou retificação). Mandado de Segurança: direito líquido e certo a informações de interesse geral ou de terceiros (certidões).",
      repetitions: 0,
      interval: 1,
      easeFactor: 2.5,
      nextReviewDate: today,
      lapses: 0,
      createdAt: now,
    },
    {
      id: "fc-seed-3",
      discipline: "Língua Portuguesa",
      topic: "Crase",
      front: "Em quais 3 casos a crase é FACULTATIVA?",
      back: "1) Antes de pronomes possessivos femininos no singular (à/a minha casa); 2) Antes de nomes próprios femininos (à/a Maria); 3) Após a preposição 'até' seguida de palavra feminina (até à/a praça).",
      repetitions: 0,
      interval: 1,
      easeFactor: 2.5,
      nextReviewDate: today,
      lapses: 0,
      createdAt: now,
    },
    {
      id: "fc-seed-4",
      discipline: "Raciocínio Lógico",
      topic: "Equivalências da Condicional",
      front: "Quais são as duas equivalências clássicas da condicional P → Q?",
      back: "1) Contrapositiva: ¬Q → ¬P (inverte e nega ambas).\n2) Disjunção ('NEyMAr'): ¬P ∨ Q (nega a primeira OU mantém a segunda).",
      repetitions: 0,
      interval: 1,
      easeFactor: 2.5,
      nextReviewDate: today,
      lapses: 0,
      createdAt: now,
    },
  ];
}

export function createStarterSummaries(): SummaryNote[] {
  const now = new Date().toISOString();
  return [
    {
      id: "sum-seed-1",
      title: "Atos Administrativos — Anulação vs. Revogação",
      discipline: "Direito Administrativo",
      topic: "Extinção dos Atos Administrativos",
      content: `## Quadro Comparativo (Cebraspe & FGV)

### Anulação (Invalidação)
- **Motivo:** Ilegalidade (vício em um dos elementos).
- **Quem faz:** Administração (autotutela — Súmula 473 STF) **OU** Poder Judiciário.
- **Efeitos:** *Ex tunc* (retroativos), ressalvados terceiros de boa-fé.
- **Prazo (Federal — Lei 9.784/99):** 5 anos para atos favoráveis ao administrado, salvo comprovada má-fé.

### Revogação
- **Motivo:** Mérito administrativo (conveniência e oportunidade).
- **Quem faz:** **Somente** a própria Administração Pública.
- **Efeitos:** *Ex nunc* (não retroage), respeitados os direitos adquiridos.
- **Atos irrevogáveis:** vinculados, consumados, que geraram direito adquirido, meros atos enunciativos (certidões/atestados).`,
      tags: ["cebraspe", "fgv", "sumula-473", "alta-incidencia"],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "sum-seed-2",
      title: "Anterioridade Tributária (Anual vs. Nonagesimal)",
      discipline: "Direito Tributário",
      topic: "Limitações ao Poder de Tributar",
      content: `## Exceções que caem todo ano na FGV

- **Imediatos (não respeitam anual nem noventena):** II, IE, IOF, Imposto Extraordinário de Guerra (IEG) e Empréstimo Compulsório de Guerra/Calamidade.
- **Respeitam APENAS Anual (exceção à noventena):** IR e alterações na base de cálculo do IPTU e IPVA.
- **Respeitam APENAS Noventena (exceção à anual):** IPI, Contribuições Sociais da Seguridade, CIDE-Combustíveis (restabelecimento) e ICMS-Combustíveis monofásico.`,
      tags: ["tributario", "fgv", "rfb", "mnemonico"],
      createdAt: now,
      updatedAt: now,
    },
  ];
}
