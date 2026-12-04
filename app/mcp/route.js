import { createMcpHandler, originValidationResponse } from "@modelcontextprotocol/server";
import { createServer } from "../../mcp-tools.mjs";
import { listExhibits } from "@/lib/catalogue";
import { pieceById } from "@/lib/museum";
import { createRemoteService } from '../../lib/remote-control.mjs';

export const runtime = "nodejs";
const vercelHost = process.env.VERCEL_ENV === "production"
  ? process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.VERCEL_URL
  : process.env.VERCEL_URL;
const configuredOrigin = process.env.MUSEUM_PUBLIC_URL || (vercelHost && `https://${vercelHost}`);

async function handleMcpRequest(request) {
  const requestOrigin = new URL(request.url).origin;
  const museumUrl = new URL(configuredOrigin || requestOrigin);
  const rejected = originValidationResponse(request, [requestOrigin, museumUrl.origin]);
  if (rejected) return rejected;

  const handleMcp = createMcpHandler(() => createServer({
    museumUrl,
    listExhibits,
    findExhibit: pieceById,
    remote: createRemoteService(),
  }), { legacy: "stateless" });

  return handleMcp.fetch(request);
}

export { handleMcpRequest as GET, handleMcpRequest as POST, handleMcpRequest as DELETE };
