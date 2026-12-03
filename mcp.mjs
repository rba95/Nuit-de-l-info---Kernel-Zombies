import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { createServer } from "./mcp-tools.mjs";

const museumUrl = new URL(process.env.MUSEUM_URL || "http://127.0.0.1:5173/");

async function readMuseum(path) {
  const url = new URL(path, museumUrl);
  const response = await fetch(url, { signal: AbortSignal.timeout(5_000) }).catch(() => {
    throw new Error(`API du musée inaccessible (${museumUrl.href}). Lancez npm start.`);
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`L'API du musée a répondu HTTP ${response.status}.`);
  return response.json();
}

await serveStdio(() => createServer({
  museumUrl,
  listExhibits: (salle) => readMuseum(salle ? `/api/vitrines?${new URLSearchParams({ salle })}` : "/api/vitrines"),
  findExhibit: (id) => readMuseum(`/api/vitrines/${id}`)
}));
