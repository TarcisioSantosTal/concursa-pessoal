import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { normalizeRootPath, resolveSafeLibraryFile } from "@/lib/library-utils";

export const runtime = "nodejs";

function getMimeType(ext: string): string {
  switch (ext.toLowerCase()) {
    case ".pdf":
      return "application/pdf";
    case ".mp4":
      return "video/mp4";
    case ".webm":
      return "video/webm";
    case ".wmv":
      return "video/x-ms-wmv";
    case ".txt":
    case ".md":
      return "text/plain; charset=utf-8";
    default:
      return "application/octet-stream";
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rootDir = normalizeRootPath(searchParams.get("root"));
  const relPath = searchParams.get("path") || "";

  if (!relPath) {
    return NextResponse.json({ error: "Parâmetro path obrigatório." }, { status: 400 });
  }

  const safePath = resolveSafeLibraryFile(rootDir, relPath);
  if (!safePath) {
    return NextResponse.json({ error: "Acesso negado fora da biblioteca." }, { status: 403 });
  }

  try {
    const stat = fs.statSync(safePath);
    if (!stat.isFile()) {
      return NextResponse.json({ error: "Arquivo não encontrado." }, { status: 404 });
    }

    const ext = path.extname(safePath);
    const contentType = getMimeType(ext);
    const fileSize = stat.size;
    const range = request.headers.get("range");

    if (range) {
      const parts = range.replace(/bytes=/, "").split("-");
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : Math.min(start + 4 * 1024 * 1024, fileSize - 1);
      const chunkSize = end - start + 1;
      const stream = fs.createReadStream(safePath, { start, end });
      const webStream = new ReadableStream({
        start(controller) {
          stream.on("data", (chunk) => controller.enqueue(chunk));
          stream.on("end", () => controller.close());
          stream.on("error", (err) => controller.error(err));
        },
        cancel() {
          stream.destroy();
        },
      });

      return new Response(webStream, {
        status: 206,
        headers: {
          "Content-Range": `bytes ${start}-${end}/${fileSize}`,
          "Accept-Ranges": "bytes",
          "Content-Length": String(chunkSize),
          "Content-Type": contentType,
        },
      });
    }

    const stream = fs.createReadStream(safePath);
    const webStream = new ReadableStream({
      start(controller) {
        stream.on("data", (chunk) => controller.enqueue(chunk));
        stream.on("end", () => controller.close());
        stream.on("error", (err) => controller.error(err));
      },
      cancel() {
        stream.destroy();
      },
    });

    return new Response(webStream, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Length": String(fileSize),
        "Accept-Ranges": "bytes",
        "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(path.basename(safePath))}`,
      },
    });
  } catch {
    return NextResponse.json({ error: "Não foi possível ler o arquivo." }, { status: 404 });
  }
}
