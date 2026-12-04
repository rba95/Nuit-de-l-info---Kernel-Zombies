"use strict";

const http = require("node:http");
const { readFile } = require("node:fs/promises");
const { join } = require("node:path");

const port = Number(process.env.PORT || 5173);
const files = new Map([
  ["/", ["index.html", "text/html; charset=utf-8"]],
  ["/index.html", ["index.html", "text/html; charset=utf-8"]],
  ["/musee.css", ["musee.css", "text/css; charset=utf-8"]],
  ["/musee.js", ["musee.js", "text/javascript; charset=utf-8"]],
  ["/casse-site.css", ["casse-site.css", "text/css; charset=utf-8"]],
  ["/canon.css", ["canon.css", "text/css; charset=utf-8"]],
  ["/casse-engine.js", ["casse-engine.js", "text/javascript; charset=utf-8"]],
  ["/casse-site.js", ["casse-site.js", "text/javascript; charset=utf-8"]],
  ["/canon.js", ["canon.js", "text/javascript; charset=utf-8"]]
]);
const allowedRooms = new Set(["sciences", "planete", "avenir"]);

function send(request, response, status, type, content, headers = {}) {
  response.writeHead(status, {
    "Content-Type": type,
    "Content-Length": Buffer.byteLength(content),
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    ...headers
  });
  response.end(request.method === "HEAD" ? undefined : content);
}

function json(request, response, status, data, headers) {
  send(request, response, status, "application/json; charset=utf-8", JSON.stringify(data), headers);
}

async function readCatalogue() {
  const page = await readFile(join(__dirname, "public", "arcade", "index.html"), "utf8");
  const marker = '<script type="application/json" id="catalogue">';
  const start = page.indexOf(marker);
  if (start === -1) throw new Error("Catalogue introuvable dans index.html");
  const from = start + marker.length;
  const end = page.indexOf("</script>", from);
  if (end === -1) throw new Error("Catalogue introuvable dans index.html");
  return JSON.parse(page.slice(from, end).trim());
}

async function handle(request, response) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    json(request, response, 405, { erreur: "Méthode non autorisée." }, { Allow: "GET, HEAD" });
    return;
  }
  const url = new URL(request.url, "http://127.0.0.1");
  const route = url.pathname;
  if (files.has(route)) {
    const [file, type] = files.get(route);
    let content = await readFile(join(__dirname, "public", "arcade", file), "utf8");
    if (file === "index.html") {
      content = content.replace("<body>", '<body data-api="/api/vitrines">');
    }
    send(request, response, 200, type, content);
    return;
  }
  if (route === "/api/vitrines") {
    const salle = url.searchParams.get("salle");
    if (salle !== null && !allowedRooms.has(salle)) {
      json(request, response, 400, { erreur: "Salle inconnue.", salles: [...allowedRooms] });
      return;
    }
    const catalogue = await readCatalogue();
    const vitrines = salle ? catalogue.vitrines.filter((exhibit) => exhibit.salle === salle) : catalogue.vitrines;
    json(request, response, 200, { periode: catalogue.periode, total: vitrines.length, vitrines });
    return;
  }
  const exhibit = /^\/api\/vitrines\/(\d+)$/.exec(route);
  if (exhibit) {
    const catalogue = await readCatalogue();
    const found = catalogue.vitrines.find(({ id }) => id === Number(exhibit[1]));
    if (found) {
      json(request, response, 200, found);
      return;
    }
  }
  json(request, response, 404, { erreur: "Adresse inconnue." });
}

const server = http.createServer((request, response) => {
  handle(request, response).catch((error) => {
    console.error(error.message);
    json(request, response, 500, { erreur: "Le musée ne peut pas répondre pour le moment." });
  });
});

server.listen(port, "127.0.0.1", () => {
  console.log(`Les Archives de demain · http://127.0.0.1:${server.address().port}/`);
});
