"use strict";

const http = require("node:http");
const { readFile } = require("node:fs/promises");
const { join } = require("node:path");

const port = Number(process.env.PORT || 5173);
const files = new Map([
  ["/", ["index.html", "text/html; charset=utf-8"]],
  ["/index.html", ["index.html", "text/html; charset=utf-8"]],
  ["/musee.css", ["musee.css", "text/css; charset=utf-8"]],
  ["/musee.js", ["musee.js", "text/javascript; charset=utf-8"]]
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
  const page = await readFile(join(__dirname, "index.html"), "utf8");
  const block = page.match(/<script type="application\/json" id="catalogue">\s*([\s\S]*?)<\/script>/);
  if (!block) throw new Error("Catalogue introuvable dans index.html");
  return JSON.parse(block[1]);
}

async function listExhibits(salle) {
  const catalogue = await readCatalogue();
  const vitrines = salle ? catalogue.vitrines.filter((exhibit) => exhibit.salle === salle) : catalogue.vitrines;
  return { periode: catalogue.periode, total: vitrines.length, vitrines };
}

async function findExhibit(id) {
  const catalogue = await readCatalogue();
  return catalogue.vitrines.find((exhibit) => exhibit.id === id);
}

async function readMuseumPage() {
  const content = await readFile(join(__dirname, "index.html"), "utf8");
  return content.replace("<body>", '<body data-api="/api/vitrines">');
}

async function handle(request, response, url) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    json(request, response, 405, { erreur: "Méthode non autorisée." }, { Allow: "GET, HEAD" });
    return;
  }
  const route = url.pathname;
  if (files.has(route)) {
    const [file, type] = files.get(route);
    const content = file === "index.html" ? await readMuseumPage() : await readFile(join(__dirname, file), "utf8");
    send(request, response, 200, type, content);
    return;
  }
  if (route === "/api/vitrines") {
    const salle = url.searchParams.get("salle");
    if (salle !== null && !allowedRooms.has(salle)) {
      json(request, response, 400, { erreur: "Salle inconnue.", salles: [...allowedRooms] });
      return;
    }
    json(request, response, 200, await listExhibits(salle));
    return;
  }
  const exhibit = /^\/api\/vitrines\/(\d+)$/.exec(route);
  if (exhibit) {
    const found = await findExhibit(Number(exhibit[1]));
    if (found) {
      json(request, response, 200, found);
      return;
    }
  }
  json(request, response, 404, { erreur: "Adresse inconnue." });
}

function serveMuseum(request, response, url = new URL(request.url, "http://127.0.0.1")) {
  return handle(request, response, url).catch((error) => {
    console.error(error.message);
    json(request, response, 500, { erreur: "Le musée ne peut pas répondre pour le moment." });
  });
}

if (require.main === module) {
  const server = http.createServer(serveMuseum);
  server.listen(port, "127.0.0.1", () => {
    console.log(`Les Archives de demain · http://127.0.0.1:${server.address().port}/`);
  });
}

module.exports = { findExhibit, listExhibits, readMuseumPage, serveMuseum };
