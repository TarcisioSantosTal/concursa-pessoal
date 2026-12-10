import type { Edital, EditalDiscipline, EditalTopic } from "@/types";

function makeTopics(
  prefix: string,
  items: Array<{ title: string; priority?: "alta" | "media" | "baixa" }>
): EditalTopic[] {
  return items.map((item, idx) => ({
    id: `${prefix}-t-${idx + 1}`,
    title: item.title,
    teoria: false,
    revisao1: false,
    revisao2: false,
    questoes: false,
    questionsSolved: 0,
    priority: item.priority ?? "media",
  }));
}

function makeDisciplines(
  editalPrefix: string,
  list: Array<{
    name: string;
    weight: number;
    topics: Array<{ title: string; priority?: "alta" | "media" | "baixa" }>;
  }>
): EditalDiscipline[] {
  return list.map((d, idx) => ({
    id: `${editalPrefix}-d-${idx + 1}`,
    name: d.name,
    weight: d.weight,
    topics: makeTopics(`${editalPrefix}-d-${idx + 1}`, d.topics),
  }));
}

export const PRESET_EDITAIS: Edital[] = [
  {
    id: "preset-pf-agente",
    name: "Polícia Federal — Agente de Polícia Federal",
    organ: "Polícia Federal (PF)",
    role: "Agente de Polícia Federal",
    banca: "cebraspe",
    bancaLabel: "Cebraspe (Certo/Errado)",
    year: "2025/2026",
    source: "preset",
    createdAt: "2026-01-01T00:00:00.000Z",
    disciplines: makeDisciplines("pf", [
      {
        name: "Língua Portuguesa",
        weight: 24,
        topics: [
          { title: "Compreensão e interpretação de textos de gêneros variados", priority: "alta" },
          { title: "Tipologia textual e mecanismos de coesão referencial/sequencial", priority: "alta" },
          { title: "Emprego de classes de palavras, tempos e modos verbais", priority: "media" },
          { title: "Concordância verbal e nominal; regência e crase", priority: "alta" },
          { title: "Pontuação e reescrita de frases e parágrafos", priority: "alta" },
          { title: "Redação Oficial (Manual da Presidência da República)", priority: "media" },
        ],
      },
      {
        name: "Informática e Tecnologia da Informação",
        weight: 36,
        topics: [
          { title: "Redes de computadores, modelo OSI/TCP-IP e protocolos", priority: "alta" },
          { title: "Segurança da informação: criptografia, malware, ataques e defesa", priority: "alta" },
          { title: "Banco de dados relacionais, SQL, NoSQL e Big Data", priority: "alta" },
          { title: "Programação em Python e R: estruturas de dados e lógica", priority: "alta" },
          { title: "Teoria da informação, metadados e APIs REST", priority: "media" },
          { title: "Sistemas operacionais (Windows e Linux) e computação em nuvem", priority: "media" },
        ],
      },
      {
        name: "Contabilidade Geral",
        weight: 24,
        topics: [
          { title: "Patrimônio, equação patrimonial e fatos contábeis", priority: "alta" },
          { title: "Escrituração, método das partidas dobradas e balancete", priority: "alta" },
          { title: "Balanço Patrimonial (Lei 6.404/76) e critérios de avaliação", priority: "alta" },
          { title: "Demonstração do Resultado do Exercício (DRE) e DFC", priority: "media" },
          { title: "Depreciação, amortização, exaustão e provisões (CPC 25)", priority: "media" },
        ],
      },
      {
        name: "Direito Administrativo e Constitucional",
        weight: 12,
        topics: [
          { title: "Direitos e garantias fundamentais (Art. 5º da CF/88)", priority: "alta" },
          { title: "Segurança Pública (Art. 144 da CF/88) e Poder Executivo", priority: "alta" },
          { title: "Atos administrativos: requisitos, atributos e extinção", priority: "alta" },
          { title: "Poderes administrativos e responsabilidade civil do Estado", priority: "media" },
          { title: "Agentes públicos e Lei de Improbidade Administrativa", priority: "media" },
        ],
      },
      {
        name: "Direito Penal e Processual Penal",
        weight: 12,
        topics: [
          { title: "Aplicação da lei penal, teoria do crime e ilicitude", priority: "alta" },
          { title: "Crimes contra a Administração Pública e contra o patrimônio", priority: "alta" },
          { title: "Inquérito Policial: características, prazos e indiciamento", priority: "alta" },
          { title: "Provas, busca e apreensão e interceptação telefônica", priority: "media" },
          { title: "Prisão em flagrante, preventiva e temporária", priority: "media" },
        ],
      },
      {
        name: "Estatística e Raciocínio Lógico",
        weight: 12,
        topics: [
          { title: "Estruturas lógicas, proposições e equivalências", priority: "alta" },
          { title: "Análise combinatória e probabilidade condicional", priority: "media" },
          { title: "Estatística descritiva: média, mediana, variância e desvio-padrão", priority: "alta" },
          { title: "Distribuições Binomial, Poisson e Normal", priority: "media" },
          { title: "Inferência estatística, intervalos de confiança e testes de hipóteses", priority: "baixa" },
        ],
      },
    ]),
  },
  {
    id: "preset-inss-tecnico",
    name: "INSS — Técnico do Seguro Social",
    organ: "Instituto Nacional do Seguro Social",
    role: "Técnico do Seguro Social",
    banca: "cebraspe",
    bancaLabel: "Cebraspe (Certo/Errado)",
    year: "2025/2026",
    source: "preset",
    createdAt: "2026-01-01T00:00:00.000Z",
    disciplines: makeDisciplines("inss", [
      {
        name: "Direito Previdenciário",
        weight: 70,
        topics: [
          { title: "Seguridade Social na CF/88: princípios, objetivos e financiamento", priority: "alta" },
          { title: "Regime Geral de Previdência Social (RGPS): segurados obrigatórios e facultativos", priority: "alta" },
          { title: "Dependentes, inscrição, filiação e manutenção/perda da qualidade de segurado", priority: "alta" },
          { title: "Carência, salário de benefício, renda mensal inicial e reajustamento", priority: "alta" },
          { title: "Benefícios: aposentadorias, auxílios, salário-maternidade e pensão por morte", priority: "alta" },
          { title: "Benefício de Prestação Continuada (BPC/LOAS — Lei 8.742/93)", priority: "alta" },
          { title: "Custeio da Seguridade Social: contribuições e salário de contribuição", priority: "media" },
          { title: "Decadência, prescrição e crimes contra a Seguridade Social", priority: "media" },
        ],
      },
      {
        name: "Língua Portuguesa",
        weight: 15,
        topics: [
          { title: "Compreensão e interpretação de textos", priority: "alta" },
          { title: "Sintaxe da oração e do período; pontuação", priority: "alta" },
          { title: "Concordância, regência verbal/nominal e crase", priority: "alta" },
          { title: "Reescrita de frases e correspondência oficial", priority: "media" },
        ],
      },
      {
        name: "Ética no Serviço Público",
        weight: 5,
        topics: [
          { title: "Código de Ética Profissional do Servidor Público (Decreto 1.171/94)", priority: "alta" },
          { title: "Sistema de Gestão da Ética (Decreto 6.029/2007)", priority: "media" },
        ],
      },
      {
        name: "Direito Constitucional e Administrativo",
        weight: 14,
        topics: [
          { title: "Direitos individuais, sociais e nacionalidade (CF/88)", priority: "alta" },
          { title: "Administração Pública na CF/88 (Arts. 37 a 41)", priority: "alta" },
          { title: "Regime Jurídico Único (Lei 8.112/90): provimento, vacância e PAD", priority: "alta" },
          { title: "Atos administrativos, poderes e organização administrativa", priority: "media" },
        ],
      },
      {
        name: "Raciocínio Lógico e Informática",
        weight: 16,
        topics: [
          { title: "Proposições, conectivos, tabela-verdade e negações", priority: "alta" },
          { title: "Conjuntos, porcentagem e lógica de argumentação", priority: "media" },
          { title: "Segurança da informação, internet, intranet e navegadores", priority: "media" },
          { title: "Suíte de escritório (Word/Writer, Excel/Calc) e Windows 10/11", priority: "media" },
        ],
      },
    ]),
  },
  {
    id: "preset-rfb-auditor",
    name: "Receita Federal — Auditor-Fiscal",
    organ: "Receita Federal do Brasil (RFB)",
    role: "Auditor-Fiscal da Receita Federal",
    banca: "fgv",
    bancaLabel: "FGV (Múltipla Escolha A-E)",
    year: "2025/2026",
    source: "preset",
    createdAt: "2026-01-01T00:00:00.000Z",
    disciplines: makeDisciplines("rfb", [
      {
        name: "Direito Tributário",
        weight: 30,
        topics: [
          { title: "Sistema Tributário Nacional: limitações constitucionais ao poder de tributar", priority: "alta" },
          { title: "Espécies tributárias, competência tributária e repartição de receitas", priority: "alta" },
          { title: "Obrigação tributária, fato gerador, sujeição passiva e responsabilidade", priority: "alta" },
          { title: "Crédito tributário: lançamento, suspensão, extinção e exclusão", priority: "alta" },
          { title: "Garantias, privilégios e Administração Tributária (CTN)", priority: "media" },
          { title: "Reforma Tributária (EC 132/2023): IBS, CBS e Imposto Seletivo", priority: "alta" },
        ],
      },
      {
        name: "Legislação Tributária e Aduaneira",
        weight: 25,
        topics: [
          { title: "Imposto de Renda (IRPF e IRPJ) e CSLL", priority: "alta" },
          { title: "IPI, PIS/COFINS e IOF: incidência e créditos", priority: "media" },
          { title: "Jurisdição aduaneira, despacho de importação e exportação", priority: "alta" },
          { title: "Regimes aduaneiros especiais e valoração aduaneira", priority: "media" },
        ],
      },
      {
        name: "Contabilidade Geral e Pública",
        weight: 20,
        topics: [
          { title: "Estrutura Conceitual (CPC 00) e Demonstrações Contábeis", priority: "alta" },
          { title: "Estoques (CPC 16), Imobilizado (CPC 27) e Intangível (CPC 04)", priority: "alta" },
          { title: "Instrumentos Financeiros, Arrendamentos e Redução ao Valor Recuperável", priority: "media" },
          { title: "Contabilidade Aplicada ao Setor Público (MCASP)", priority: "media" },
        ],
      },
      {
        name: "Auditoria e Comércio Internacional",
        weight: 15,
        topics: [
          { title: "Normas de Auditoria (NBC TA): risco, materialidade e evidência", priority: "alta" },
          { title: "Amostragem estatística, testes de observância e substantivos", priority: "media" },
          { title: "Relatório do auditor independente e opiniões modificadas", priority: "alta" },
          { title: "Incoterms, OMC, Mercosul e defesa comercial", priority: "media" },
        ],
      },
      {
        name: "Língua Portuguesa e Fluência em Dados",
        weight: 20,
        topics: [
          { title: "Interpretação inferencial e semântica no estilo FGV", priority: "alta" },
          { title: "Coesão, coerência, sintaxe e variação linguística (FGV)", priority: "alta" },
          { title: "Modelagem de dados, SQL avançado e Data Warehouse", priority: "media" },
          { title: "Análise de dados, Python e aprendizado de máquina básico", priority: "media" },
        ],
      },
    ]),
  },
  {
    id: "preset-tjsp-escrevente",
    name: "TJ-SP — Escrevente Técnico Judiciário",
    organ: "Tribunal de Justiça de São Paulo",
    role: "Escrevente Técnico Judiciário",
    banca: "fgv",
    bancaLabel: "FGV / Vunesp (Múltipla Escolha)",
    year: "2025/2026",
    source: "preset",
    createdAt: "2026-01-01T00:00:00.000Z",
    disciplines: makeDisciplines("tjsp", [
      {
        name: "Língua Portuguesa",
        weight: 24,
        topics: [
          { title: "Análise, compreensão e interpretação de textos", priority: "alta" },
          { title: "Sentido próprio e figurado, sinônimos e antônimos", priority: "alta" },
          { title: "Classes de palavras, pronomes e colocação pronominal", priority: "media" },
          { title: "Concordância, regência, crase e pontuação", priority: "alta" },
        ],
      },
      {
        name: "Direito Processual Civil",
        weight: 14,
        topics: [
          { title: "Dos auxiliares da Justiça e dos atos processuais (CPC)", priority: "alta" },
          { title: "Prazos, citações, intimações e cartas precatórias", priority: "alta" },
          { title: "Tutela provisória, petição inicial e audiência de conciliação", priority: "media" },
          { title: "Recursos (apelação, agravo de instrumento e embargos)", priority: "media" },
          { title: "Juizados Especiais Cíveis (Lei 9.099/95)", priority: "alta" },
        ],
      },
      {
        name: "Direito Processual Penal e Penal",
        weight: 16,
        topics: [
          { title: "Crimes praticados por funcionário público contra a Administração", priority: "alta" },
          { title: "Falsidade documental, peculato, corrupção e prevaricação", priority: "alta" },
          { title: "Citações, intimações e sentença no CPP", priority: "media" },
          { title: "Procedimento comum ordinário, sumário e sumaríssimo", priority: "media" },
        ],
      },
      {
        name: "Direito Constitucional e Administrativo",
        weight: 16,
        topics: [
          { title: "Direitos e deveres individuais, coletivos e remédios constitucionais", priority: "alta" },
          { title: "Servidores públicos na CF/88 e Estatuto dos Funcionários Públicos de SP", priority: "alta" },
          { title: "Lei de Improbidade Administrativa (Lei 8.429/92 atualizada)", priority: "alta" },
        ],
      },
      {
        name: "Normas da Corregedoria Geral da Justiça",
        weight: 10,
        topics: [
          { title: "Função correicional e ofícios de justiça em geral", priority: "alta" },
          { title: "Processo eletrônico, autuação, movimentação e certidões", priority: "alta" },
          { title: "Mandados, cartas e atendimento ao público", priority: "media" },
        ],
      },
      {
        name: "Informática e Raciocínio Lógico",
        weight: 20,
        topics: [
          { title: "Windows 11, MS Word, MS Excel (fórmulas e tabelas) e Teams", priority: "alta" },
          { title: "Estruturas lógicas, diagramas lógicos e sequências", priority: "alta" },
          { title: "Porcentagem, razão, proporção e regra de três", priority: "media" },
        ],
      },
    ]),
  },
  {
    id: "preset-bb-escriturario",
    name: "Banco do Brasil — Escriturário (Agente Comercial)",
    organ: "Banco do Brasil S.A.",
    role: "Escriturário — Agente Comercial",
    banca: "fgv",
    bancaLabel: "Múltipla Escolha A-E (Estilo FGV/Cesgranrio)",
    year: "2025/2026",
    source: "preset",
    createdAt: "2026-01-01T00:00:00.000Z",
    disciplines: makeDisciplines("bb", [
      {
        name: "Conhecimentos Bancários",
        weight: 25,
        topics: [
          { title: "Sistema Financeiro Nacional: CMN, Bacen, CVM e bancos comerciais", priority: "alta" },
          { title: "Mercado financeiro, taxa Selic, COPOM e política monetária", priority: "alta" },
          { title: "Produtos e serviços bancários: PIX, Open Finance, crédito e câmbio", priority: "alta" },
          { title: "Prevenção à lavagem de dinheiro (Lei 9.613/98) e compliance", priority: "alta" },
          { title: "Garantias do SFN: aval, fiança, penhor, hipoteca e alienação fiduciária", priority: "media" },
        ],
      },
      {
        name: "Vendas e Negociação",
        weight: 25,
        topics: [
          { title: "Noções de estratégia empresarial e segmentação de mercado", priority: "media" },
          { title: "Técnicas de vendas, gatilhos, objeções e pós-venda", priority: "alta" },
          { title: "Código de Defesa do Consumidor (Lei 8.078/90) aplicado a bancos", priority: "alta" },
          { title: "LGPD (Lei 13.709/18) e atendimento omnichannel", priority: "alta" },
        ],
      },
      {
        name: "Matemática Financeira",
        weight: 15,
        topics: [
          { title: "Juros simples e juros compostos", priority: "alta" },
          { title: "Taxas nominais, efetivas e equivalentes", priority: "alta" },
          { title: "Sistemas de amortização: SAC e Tabela Price", priority: "alta" },
          { title: "Fluxo de caixa, VPL e TIR", priority: "media" },
        ],
      },
      {
        name: "Informática e Atualidades do Mercado Financeiro",
        weight: 20,
        topics: [
          { title: "Bancos na era digital, fintechs, startups e criptoativos", priority: "alta" },
          { title: "Segurança da informação: phishing, engenharia social e autenticação", priority: "alta" },
          { title: "Excel, Calc, navegador e ferramentas de produtividade", priority: "media" },
        ],
      },
      {
        name: "Língua Portuguesa e Inglês",
        weight: 15,
        topics: [
          { title: "Compreensão de textos, gramática aplicada e redação dissertativa", priority: "alta" },
          { title: "Leitura e interpretação de textos em Língua Inglesa", priority: "media" },
        ],
      },
    ]),
  },
  {
    id: "preset-cnu-bloco7",
    name: "CNU — Bloco 7 (Gestão Governamental e Administração)",
    organ: "Governo Federal (MGI)",
    role: "EPPGG / Analista Técnico-Administrativo",
    banca: "fgv",
    bancaLabel: "FGV (Múltipla Escolha A-E)",
    year: "2025/2026",
    source: "preset",
    createdAt: "2026-01-01T00:00:00.000Z",
    disciplines: makeDisciplines("cnu", [
      {
        name: "Políticas Públicas e Desafios do Estado",
        weight: 20,
        topics: [
          { title: "Ciclo de políticas públicas: agenda, formulação, implementação e avaliação", priority: "alta" },
          { title: "Federalismo brasileiro, descentralização e coordenação federativa", priority: "alta" },
          { title: "Governo digital, transparência (LAI) e controle social", priority: "media" },
          { title: "Diversidade, inclusão e direitos humanos nas políticas públicas", priority: "media" },
        ],
      },
      {
        name: "Gestão Governamental e Governança Pública",
        weight: 25,
        topics: [
          { title: "Planejamento estratégico: BSC, SWOT, OKR e gestão por processos (BPM)", priority: "alta" },
          { title: "Governança pública (Decreto 9.203/17) e gestão de riscos", priority: "alta" },
          { title: "Gestão de projetos (PMBOK e métodos ágeis Scrum/Kanban)", priority: "media" },
          { title: "Gestão de pessoas no setor público e liderança", priority: "media" },
        ],
      },
      {
        name: "Administração Financeira e Orçamentária (AFO)",
        weight: 25,
        topics: [
          { title: "Princípios orçamentários e ciclo orçamentário na CF/88", priority: "alta" },
          { title: "PPA, LDO e LOA: elaboração, tramitação e créditos adicionais", priority: "alta" },
          { title: "Receita e despesa pública: estágios, restos a pagar e DEA", priority: "alta" },
          { title: "Lei de Responsabilidade Fiscal (LC 101/2000)", priority: "alta" },
        ],
      },
      {
        name: "Direito Administrativo e Licitações",
        weight: 15,
        topics: [
          { title: "Nova Lei de Licitações e Contratos (Lei 14.133/2021)", priority: "alta" },
          { title: "Princípios, atos, poderes e controle da Administração Pública", priority: "alta" },
          { title: "Processo Administrativo Federal (Lei 9.784/99)", priority: "media" },
        ],
      },
      {
        name: "Comunicação, Gestão de Dados e Finanças",
        weight: 15,
        topics: [
          { title: "LGPD no setor público e governança de dados", priority: "alta" },
          { title: "Indicadores de desempenho (eficácia, eficiência e efetividade)", priority: "alta" },
          { title: "Comunicação pública e transparência ativa/passiva", priority: "media" },
        ],
      },
    ]),
  },
];
