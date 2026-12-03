import { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod/v4";

const readOnly = { readOnlyHint: true };

function exhibitRoom(piece) {
  return piece.fiction ? "avenir" : piece.room;
}

function normalizeText(text) {
  return text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
}

function toolResult(data, isError = false) {
  return {
    content: [{ type: "text", text: JSON.stringify(data) }],
    ...(isError ? { isError: true } : { structuredContent: data })
  };
}

function withMuseumData(execute) {
  return async (args) => {
    try {
      return toolResult(await execute(args));
    } catch (error) {
      return toolResult({ erreur: error.message }, true);
    }
  };
}

export function createServer({ museumUrl, listExhibits, findExhibit }) {
  const linkToExhibit = (id) => new URL(`#piece-${id}`, museumUrl).href;
  const server = new McpServer({ name: "kernel-zombies-museum", version: "0.1.0" });

  server.registerTool("lister_salles", {
    description: "Liste les salles du musée avec leurs identifiants et le nombre de vitrines.",
    inputSchema: z.object({}),
    annotations: readOnly
  }, withMuseumData(async () => {
    const { periode, salles, vitrines } = await listExhibits();
    const counts = new Map();
    for (const piece of vitrines) {
      const salle = exhibitRoom(piece);
      counts.set(salle, (counts.get(salle) ?? 0) + 1);
    }
    return {
      periode,
      salles: salles.map(({ id, nom }) => ({ id, nom, nombreVitrines: counts.get(id) ?? 0 }))
    };
  }));

  server.registerTool("rechercher_objets", {
    description: "Cherche des objets du musée par mots-clés ou par salle. Renvoie leurs identifiants pour consulter les fiches.",
    inputSchema: z.object({
      mots_cles: z.string().trim().min(1).max(120).optional()
        .describe("Mots du titre, du cartel, du thème ou de l’année, par exemple James Webb ou 2046."),
      salle: z.string().trim().min(1).max(32).optional()
        .describe("Identifiant de salle renvoyé par lister_salles.")
    }),
    annotations: readOnly
  }, withMuseumData(async ({ mots_cles, salle }) => {
    const { vitrines, salles } = await listExhibits();
    const roomNames = new Map(salles.map(({ id, nom }) => [id, nom]));
    if (salle && !roomNames.has(salle)) throw new Error(`Salle inconnue : ${salle}.`);
    const terms = mots_cles ? normalizeText(mots_cles).match(/[\p{L}\p{N}]+/gu) ?? [] : [];
    if (mots_cles && terms.length === 0) throw new Error("Saisissez au moins un mot-clé.");

    const objets = vitrines.filter((exhibit) => {
      const room = exhibitRoom(exhibit);
      if (salle && room !== salle) return false;
      const { title, year, text: summary, complement, vitrine } = exhibit;
      const text = normalizeText([title, year, summary, complement, vitrine?.objet, vitrine?.legende,
        roomNames.get(room)].join(" "));
      return terms.every((term) => text.includes(term));
    }).map((piece) => ({
      id: piece.id,
      titre: piece.title,
      annee: piece.year,
      salle: exhibitRoom(piece),
      nature: piece.fiction ? "Fiction" : "Archive réelle",
      resume: piece.text,
      lien: linkToExhibit(piece.id)
    }));

    return { total: objets.length, objets };
  }));

  server.registerTool("consulter_objet", {
    description: "Ouvre la fiche complète d’un objet, avec son statut d’archive ou de fiction, ses sources et son lien de visite.",
    inputSchema: z.object({
      id: z.string().regex(/^[a-z0-9-]+$/).max(100).describe("Identifiant obtenu avec rechercher_objets, par exemple webb.")
    }),
    annotations: readOnly
  }, withMuseumData(async ({ id }) => {
    const objet = await findExhibit(id);
    if (!objet) throw new Error(`Aucune vitrine ne correspond à l’identifiant ${id}.`);
    return { ...objet, lien: linkToExhibit(id) };
  }));

  return server;
}
