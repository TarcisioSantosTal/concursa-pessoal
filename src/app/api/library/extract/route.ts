import fs from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";
import { normalizeRootPath, resolveSafeLibraryFile } from "@/lib/library-utils";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      root?: string;
      path?: string;
      startPage?: number;
      endPage?: number;
    };

    const rootDir = normalizeRootPath(body.root);
    const relPath = body.path || "";

    if (!relPath) {
      return NextResponse.json({ error: "Informe o caminho do arquivo." }, { status: 400 });
    }

    const safePath = resolveSafeLibraryFile(rootDir, relPath);
    if (!safePath) {
      return NextResponse.json({ error: "Acesso negado fora da biblioteca." }, { status: 403 });
    }

    const ext = path.extname(safePath).toLowerCase();
    const buffer = await fs.readFile(safePath);

    if (ext === ".txt" || ext === ".md") {
      const text = buffer.toString("utf-8").trim();
      return NextResponse.json({
        fileName: path.basename(safePath),
        totalPages: 1,
        extractedPages: "1-1",
        charCount: text.length,
        text: text.slice(0, 14000),
      });
    }

    if (ext === ".pdf") {
      const { extractText } = await import("unpdf");
      const result = await extractText(new Uint8Array(buffer), { mergePages: false });
      const pages: string[] = Array.isArray(result.text)
        ? result.text
        : [String(result.text ?? "")];
      const totalPages = pages.length;

      const start = Math.max(1, Math.min(totalPages, Number(body.startPage) || 1));
      const end = Math.max(
        start,
        Math.min(totalPages, Number(body.endPage) || Math.min(totalPages, start + 9))
      );

      const sliced = pages
        .slice(start - 1, end)
        .join("\n\n")
        .replace(/\s+\n/g, "\n")
        .trim();

      if (!sliced) {
        return NextResponse.json(
          {
            error:
              "Não foi possível extrair texto deste intervalo de páginas (pode ser PDF escaneado como imagem).",
          },
          { status: 422 }
        );
      }

      return NextResponse.json({
        fileName: path.basename(safePath),
        totalPages,
        extractedPages: `${start}-${end}`,
        charCount: sliced.length,
        text: sliced.slice(0, 14000),
      });
    }

    return NextResponse.json(
      { error: "Extração de texto disponível apenas para arquivos PDF e TXT." },
      { status: 400 }
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Erro ao extrair conteúdo do arquivo.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
