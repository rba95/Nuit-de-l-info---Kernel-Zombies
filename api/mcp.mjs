import { createMcpHandler, originValidationResponse } from "@modelcontextprotocol/server";
import { createServer } from "../mcp-tools.mjs";
import museum from "../server.js";

const { listExhibits, findExhibit } = museum;
const vercelHost = process.env.VERCEL_ENV === "production"
  ? process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.VERCEL_URL
  : process.env.VERCEL_URL;
const configuredOrigin = process.env.MUSEUM_PUBLIC_URL || (vercelHost && `https://${vercelHost}`);

export default {
  async fetch(request) {
    const requestOrigin = new URL(request.url).origin;
    const museumUrl = new URL(configuredOrigin || requestOrigin);
    const rejected = originValidationResponse(request, [requestOrigin, museumUrl.origin]);
    if (rejected) return rejected;

    const handleMcp = createMcpHandler(() => createServer({
      museumUrl,
      listExhibits,
      findExhibit
    }), { legacy: "stateless" });

    return handleMcp.fetch(request);
  }
};
