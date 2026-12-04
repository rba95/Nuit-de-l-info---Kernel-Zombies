import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { createServer } from "./mcp-tools.mjs";

const museumUrl = new URL(process.env.MUSEUM_URL || "http://127.0.0.1:3000/");

async function readMuseum(path) {
  const url = new URL(path, museumUrl);
  const response = await fetch(url, { signal: AbortSignal.timeout(5_000) }).catch(() => {
    throw new Error(`API du musée inaccessible (${museumUrl.href}). Lancez npm run dev ou npm start.`);
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`L'API du musée a répondu HTTP ${response.status}.`);
  return response.json();
}

await serveStdio(() => createServer({
  museumUrl,
  listExhibits: () => readMuseum("/api/vitrines"),
  findExhibit: (id) => readMuseum(`/api/vitrines/${id}`),
  remote: { async call(op, session, command) {
    const response = await fetch(new URL('/api/remote', museumUrl), {
      method:'POST', headers:{'Content-Type':'application/json', Authorization:`Bearer ${session}`},
      body:JSON.stringify({op, command}), signal:AbortSignal.timeout(7000),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.erreur || 'Contrôle distant indisponible.');
    return result;
  } },
}));
