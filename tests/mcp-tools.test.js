"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");

const sampleMuseum = {
  periode: "2006–2046",
  salles: [
    { id: "cosmos", nom: "Cosmos" },
    { id: "planete", nom: "Planète" },
    { id: "avenir", nom: "Réserve 2046" },
  ],
  vitrines: [
    {
      id: "webb",
      room: "cosmos",
      fiction: false,
      title: "Premières images de James Webb",
      year: "2022",
      text: "Observation infrarouge de galaxies lointaines.",
      complement: "Miroir segmenté en béryllium doré.",
      vitrine: { objet: "Télescope spatial James Webb", legende: "Champ profond" },
    },
    {
      id: "stardust",
      room: "cosmos",
      fiction: false,
      title: "Les poussières de Wild 2",
      year: "2006",
      text: "Capture de grains cométaires en aérogel.",
      complement: "Mission de retour d'échantillons NASA.",
      vitrine: { objet: "Capsule Stardust", legende: "Aérogel" },
    },
    {
      id: "refuges-2046",
      room: "planete",
      fiction: true,
      title: "La carte des refuges frais",
      year: "2046",
      text: "Réseau de fraîcheur urbaine accessible à pied.",
      complement: "Déploiement municipal en zone dense.",
      vitrine: { objet: "Plan des îlots frais", legende: "Horizon 2046" },
    },
  ],
};

async function parseMcpResponse(res) {
  const text = await res.text();
  if (text.trim().startsWith("{")) return JSON.parse(text);
  const dataLine = text
    .split(/\r?\n/)
    .find((line) => line.startsWith("data: "));
  assert.ok(dataLine, `Réponse MCP inattendue : ${text}`);
  return JSON.parse(dataLine.slice(6));
}

async function callMcpTool(handleMcp, id, name, args) {
  const req = new Request("https://nuit-de-l-info-kernel-zombies.vercel.app/mcp", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id,
      method: "tools/call",
      params: { name, arguments: args },
    }),
  });
  const res = await handleMcp.fetch(req);
  assert.equal(res.status, 200);
  const payload = await parseMcpResponse(res);
  return payload.result;
}

test("les outils MCP listent les salles, recherchent des objets et consultent une fiche", async () => {
  const { createMcpHandler } = await import("@modelcontextprotocol/server");
  const { createServer } = await import("../mcp-tools.mjs");

  const handleMcp = createMcpHandler(
    () =>
      createServer({
        museumUrl: new URL("https://nuit-de-l-info-kernel-zombies.vercel.app/"),
        listExhibits: async () => sampleMuseum,
        findExhibit: async (id) => sampleMuseum.vitrines.find((v) => v.id === id) ?? null,
      }),
    { legacy: "stateless" }
  );

  // 1. lister_salles : classe les fictions dans "avenir"
  const roomsRes = await callMcpTool(handleMcp, 1, "lister_salles", {});
  assert.equal(roomsRes.isError, undefined);
  assert.equal(roomsRes.structuredContent.periode, "2006–2046");
  assert.deepEqual(roomsRes.structuredContent.salles, [
    { id: "cosmos", nom: "Cosmos", nombreVitrines: 2 },
    { id: "planete", nom: "Planète", nombreVitrines: 0 },
    { id: "avenir", nom: "Réserve 2046", nombreVitrines: 1 },
  ]);

  // 2. rechercher_objets : accents normalisés + filtre salle + erreurs contrôlées
  const searchRes = await callMcpTool(handleMcp, 2, "rechercher_objets", {
    mots_cles: "poussieres cometaires",
    salle: "cosmos",
  });
  assert.equal(searchRes.structuredContent.total, 1);
  assert.equal(searchRes.structuredContent.objets[0].id, "stardust");
  assert.equal(
    searchRes.structuredContent.objets[0].lien,
    "https://nuit-de-l-info-kernel-zombies.vercel.app/#piece-stardust"
  );

  const badRoom = await callMcpTool(handleMcp, 3, "rechercher_objets", { salle: "inconnue" });
  assert.equal(badRoom.isError, true);

  const emptyTerms = await callMcpTool(handleMcp, 4, "rechercher_objets", { mots_cles: "!!!" });
  assert.equal(emptyTerms.isError, true);

  // 3. consulter_objet : fiche trouvée et identifiant inconnu
  const itemRes = await callMcpTool(handleMcp, 5, "consulter_objet", { id: "webb" });
  assert.equal(itemRes.structuredContent.title, "Premières images de James Webb");
  assert.equal(
    itemRes.structuredContent.lien,
    "https://nuit-de-l-info-kernel-zombies.vercel.app/#piece-webb"
  );

  const missingItem = await callMcpTool(handleMcp, 6, "consulter_objet", { id: "introuvable" });
  assert.equal(missingItem.isError, true);
});

test('les commandes MCP de jeu transmettent la session et retournent les erreurs', async () => {
  const { createMcpHandler } = await import('@modelcontextprotocol/server');
  const { createServer } = await import('../mcp-tools.mjs');
  const session = '12345678-1234-1234-1234-123456789abc.' + 'a'.repeat(48);
  const calls=[];
  const handle=createMcpHandler(()=>createServer({museumUrl:new URL('https://museum.example'),listExhibits:async()=>sampleMuseum,findExhibit:async()=>null,
    remote:{async call(...args){calls.push(args); if(args[2]?.action==='fire') throw new Error('Déconnecté'); return {connected:true};}},
  }),{legacy:'stateless'});
  const state=await callMcpTool(handle,1,'etat_jeux',{session});
  assert.equal(state.structuredContent.connected,true);
  const command=await callMcpTool(handle,2,'commander_jeu',{session,game:'casse',action:'aim',x:.3});
  assert.equal(command.isError,undefined);
  assert.deepEqual(calls[1],['command',session,{game:'casse',action:'aim',x:.3}]);
  assert.equal((await callMcpTool(handle,3,'commander_jeu',{session,game:'canon',action:'fire'})).isError,true);
});
