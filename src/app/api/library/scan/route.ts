import fs from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";
import type { LibraryFileItem } from "@/types";
import {
  classifyFileKind,
  detectDisciplineFromPath,
  normalizeRootPath,
} from "@/lib/library-utils";

export const runtime = "nodejs";

async function walkDir(
  rootDir: string,
  currentDir: string,
  acc: LibraryFileItem[],
  maxFiles = 2000
): Promise<void> {
  if (acc.length >= maxFiles) return;
  let entries;
  try {
    entries = await fs.readdir(currentDir, { withFileTypes: true });
  } catch {
    return;
  }

  for (const entry of entries) {
    if (acc.length >= maxFiles) break;
    const fullPath = path.join(currentDir, entry.name);
    if (entry.isDirectory()) {
      await walkDir(rootDir, fullPath, acc, maxFiles);
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      const kind = classifyFileKind(ext);
      if (kind === "other") continue;

      let sizeBytes = 0;
      try {
        const stat = await fs.stat(fullPath);
        sizeBytes = stat.size;
      } catch {
        // ignore
      }

      const relPath = path.relative(rootDir, fullPath).replace(/\\/g, "/");
      const firstSegment = relPath.split("/")[0] || "Raiz";
      // Clean timestamp suffix from Google Drive zip exports for readable collection names
      const collection = firstSegment
        .replace(/-\d{8}T\d{6}Z-\d+-\d+$/i, "")
        .trim();

      acc.push({
        relativePath: relPath,
        name: entry.name,
        extension: ext,
        kind,
        sizeBytes,
        collection,
        discipline: detectDisciplineFromPath(relPath),
      });
    }
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rootDir = normalizeRootPath(searchParams.get("root"));

  try {
    const stat = await fs.stat(rootDir);
    if (!stat.isDirectory()) {
      return NextResponse.json(
        {
          available: false,
          rootDir,
          error: "O caminho informado não é uma pasta válida.",
          files: [],
        },
        { status: 200 }
      );
    }

    const files: LibraryFileItem[] = [];
    await walkDir(rootDir, rootDir, files);
    files.sort((a, b) => a.relativePath.localeCompare(b.relativePath, "pt-BR"));

    return NextResponse.json({
      available: true,
      rootDir,
      total: files.length,
      counts: {
        pdf: files.filter((f) => f.kind === "pdf").length,
        video: files.filter((f) => f.kind === "video").length,
        text: files.filter((f) => f.kind === "text").length,
      },
      files,
    });
  } catch {
    return NextResponse.json(
      {
        available: false,
        rootDir,
        error:
          "Pasta local não encontrada neste ambiente (normal ao rodar na nuvem/Vercel). No seu PC em localhost:3010, verifique o caminho da pasta.",
        files: [],
      },
      { status: 200 }
    );
  }
}
