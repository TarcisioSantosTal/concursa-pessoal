import { NextResponse } from "next/server";
import type { EditalDiscipline, EditalTopic } from "@/types";

export const runtime = "nodejs";

function heuristicParseEditalText(rawText: string): EditalDiscipline[] {
  const lines = rawText
    .replace(/\r/g, "\n")
    .split("\n")
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter((l) => l.length >= 3);

  const knownDisciplinePattern =
    /^(L[ÍI]NGUA PORTUGUESA|PORTUGU[ÊE]S|DIREITO [A-ZÀ-Ú\s]+|RACIOC[ÍI]NIO L[ÓO]GICO[A-ZÀ-Ú\s]*|INFORM[ÁA]TICA[A-ZÀ-Ú\s]*|CONTABILIDADE[A-ZÀ-Ú\s]*|ESTAT[ÍI]STICA[A-ZÀ-Ú\s]*|ADMINISTRA[ÇC][ÃA]O[A-ZÀ-Ú\s]*|AUDITORIA[A-ZÀ-Ú\s]*|[ÉE]TICA[A-ZÀ-Ú\s]*|CONHECIMENTOS BANC[ÁA]RIOS|MATEM[ÁA]TICA[A-ZÀ-Ú\s]*|LEGISLA[ÇC][ÃA]O[A-ZÀ-Ú\s]*|ATUALIDADES|POL[ÍI]TICAS P[ÚU]BLICAS|ECONOMIA[A-ZÀ-Ú\s]*|NO[ÇC][ÕO]ES DE [A-ZÀ-Ú\s]+)$/i;

  const disciplines: Array<{ name: string; topics: string[] }> = [];
  let current: { name: string; topics: string[] } | null = null;

  for (const line of lines) {
    // Skip page numbers / headers
    if (/^(p[áa]gina\s+\d+|\d+\s*\/\s*\d+|edital\s+n)/i.test(line)) continue;

    const isAllCapsHeading =
      line.length >= 5 &&
      line.length <= 70 &&
      line === line.toUpperCase() &&
      /[A-ZÁÉÍÓÚÃÕÇ]{4,}/.test(line) &&
      !/^\d+[\.\)]\s/.test(line);

    const isKnownDiscipline = line.length <= 80 && knownDisciplinePattern.test(line.replace(/[:\-–]+$/, "").trim());

    if (isKnownDiscipline || isAllCapsHeading) {
      const cleanName = line.replace(/[:\-–]+$/, "").trim();
      if (cleanName.length >= 4) {
        current = { name: cleanName, topics: [] };
        disciplines.push(current);
        continue;
      }
    }

    // Topic lines: numbered (1., 1.1, 2.3) or bulleted or semicolon-separated syllabus items
    if (/^(\d+(\.\d+)*[\.\-\)]\s+|[•\-–]\s+)/.test(line)) {
      if (!current) {
        current = { name: "Conteúdo Programático Geral", topics: [] };
        disciplines.push(current);
      }
      const cleaned = line.replace(/^(\d+(\.\d+)*[\.\-\)]\s+|[•\-–]\s+)/, "").trim();
      if (cleaned.length >= 4 && cleaned.length <= 240) {
        current.topics.push(cleaned);
      }
    } else if (current && current.topics.length < 25 && line.length >= 12 && line.length <= 180) {
      // Split by semicolons if syllabus is dense
      const parts = line
        .split(";")
        .map((p) => p.trim())
        .filter((p) => p.length >= 6);
      for (const part of parts) {
        if (current.topics.length < 30) {
          current.topics.push(part);
        }
      }
    }
  }

  const valid = disciplines
    .filter((d) => d.topics.length > 0)
    .slice(0, 15);

  if (valid.length === 0) {
    // Fallback: slice non-empty chunks into a single discipline
    const fallbackTopics = lines
      .filter((l) => l.length >= 10 && l.length <= 180)
      .slice(0, 20);

    return [
      {
        id: `pdf-d-1`,
        name: "Conteúdo Extraído do Edital",
        weight: 10,
        topics: (fallbackTopics.length > 0
          ? fallbackTopics
          : ["Revise e organize os tópicos do edital importado"]
        ).map((title, idx): EditalTopic => ({
          id: `pdf-d-1-t-${idx + 1}`,
          title,
          teoria: false,
          revisao1: false,
          revisao2: false,
          questoes: false,
          questionsSolved: 0,
          priority: idx < 5 ? "alta" : "media",
        })),
      },
    ];
  }

  return valid.map((d, dIdx) => ({
    id: `pdf-d-${dIdx + 1}-${Date.now()}`,
    name: d.name,
    weight: Math.max(5, Math.min(30, d.topics.length * 2)),
    topics: d.topics.slice(0, 25).map((title, tIdx) => ({
      id: `pdf-d-${dIdx + 1}-t-${tIdx + 1}-${Date.now()}`,
      title,
      teoria: false,
      revisao1: false,
      revisao2: false,
      questoes: false,
      questionsSolved: 0,
      priority: tIdx < 3 ? "alta" : "media",
    })),
  }));
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: "Nenhum arquivo enviado. Selecione um PDF ou arquivo TXT." },
        { status: 400 }
      );
    }

    if (file.size > 15 * 1024 * 1024) {
      return NextResponse.json(
        { error: "O arquivo excede o limite de 15 MB." },
        { status: 400 }
      );
    }

    const fileName = file.name || "edital.pdf";
    const lowerName = fileName.toLowerCase();
    let extractedText = "";

    if (lowerName.endsWith(".txt")) {
      extractedText = await file.text();
    } else if (lowerName.endsWith(".pdf") || file.type === "application/pdf") {
      const arrayBuffer = await file.arrayBuffer();
      const { extractText } = await import("unpdf");
      const result = await extractText(new Uint8Array(arrayBuffer), { mergePages: true });
      extractedText = typeof result.text === "string" ? result.text : String(result.text ?? "");
    } else {
      return NextResponse.json(
        { error: "Formato não suportado. Envie um arquivo .pdf ou .txt." },
        { status: 400 }
      );
    }

    if (!extractedText.trim()) {
      return NextResponse.json(
        {
          error:
            "Não foi possível extrair texto deste PDF (pode ser um PDF escaneado como imagem). Tente um PDF pesquisável ou cole o conteúdo programático em texto.",
        },
        { status: 422 }
      );
    }

    const disciplines = heuristicParseEditalText(extractedText);

    return NextResponse.json({
      fileName,
      charCount: extractedText.length,
      previewText: extractedText.slice(0, 12000),
      disciplines,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erro ao processar o PDF.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
