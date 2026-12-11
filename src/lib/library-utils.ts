import path from "path";

export function getDefaultLibraryRoot(): string {
  const fromEnv = process.env.CONCURSA_LIBRARY_DIR?.trim();
  if (fromEnv) return fromEnv;
  return ["D:", "Concurseiro"].join(path.sep);
}

export function normalizeRootPath(input?: string | null): string {
  const cleaned = (input ?? "").trim();
  return path.resolve(cleaned || getDefaultLibraryRoot());
}

export function resolveSafeLibraryFile(
  rootDir: string,
  relativePath: string
): string | null {
  const resolvedRoot = path.resolve(rootDir);
  const resolvedTarget = path.resolve(resolvedRoot, relativePath);
  const rootWithSep = resolvedRoot.endsWith(path.sep)
    ? resolvedRoot
    : resolvedRoot + path.sep;

  if (
    resolvedTarget.toLowerCase() !== resolvedRoot.toLowerCase() &&
    !resolvedTarget.toLowerCase().startsWith(rootWithSep.toLowerCase())
  ) {
    return null;
  }
  return resolvedTarget;
}

export function detectDisciplineFromPath(fullRelPath: string): string {
  const lower = fullRelPath.toLowerCase();
  if (/constitucional|cf[\s_-]?88|direitos e garantias/.test(lower))
    return "Direito Constitucional";
  if (/administrativo|8\.?112|licita|improbidade/.test(lower))
    return "Direito Administrativo";
  if (/portugu[eê]s|gram[aá]tica|reda[cç][aã]o|discursiv/.test(lower))
    return "Língua Portuguesa";
  if (/racioc[ií]nio|l[oó]gico|matem[aá]tica|estat[ií]stica/.test(lower))
    return "Raciocínio Lógico e Matemática";
  if (/inform[aá]tica|computador|redes|seguran[cç]a/.test(lower))
    return "Informática";
  if (/processo penal|penal|inquerito|inqu[eé]rito/.test(lower))
    return "Direito Penal e Proc. Penal";
  if (/processo civil|civil|cpc/.test(lower))
    return "Direito Civil e Proc. Civil";
  if (/previdenci[aá]rio|inss/.test(lower)) return "Direito Previdenciário";
  if (/tribut[aá]rio|fiscal|contabilidade/.test(lower))
    return "Direito Tributário e Contabilidade";
  if (/cespe|cebraspe|fgv|ibfc|fcc|quest[oõ]es/.test(lower))
    return "Questões e Bancas";
  if (/legisla[cç][aã]o|estatuto|regimento|tj[\s_-]?pe|pmdf/.test(lower))
    return "Legislação Específica";
  if (/geografia|hist[oó]ria|atualidades/.test(lower))
    return "Atualidades / Conhec. Gerais";
  if (/prf|tr[aâ]nsito|ctb/.test(lower)) return "Legislação de Trânsito / PRF";
  return "Geral / Outros";
}

export function classifyFileKind(
  ext: string
): "pdf" | "video" | "text" | "other" {
  const e = ext.toLowerCase();
  if (e === ".pdf") return "pdf";
  if ([".mp4", ".webm", ".mkv", ".wmv", ".flv", ".avi", ".mov"].includes(e))
    return "video";
  if ([".txt", ".md"].includes(e)) return "text";
  return "other";
}
