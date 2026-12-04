import { createRemoteService } from '../../../lib/remote-control.mjs';

export const runtime = 'nodejs';
const remote = createRemoteService();
const reply = (data, status=200) => Response.json(data, {status, headers:{'Cache-Control':'no-store'}});

export async function POST(request) {
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) return reply({erreur:'Origine refusée.'}, 403);
  if (!request.headers.get('content-type')?.startsWith('application/json')) return reply({erreur:'JSON requis.'}, 415);
  try {
    // Bound the streamed body, including requests without Content-Length.
    const reader = request.body?.getReader();
    if (!reader) return reply({erreur:'Corps requis.'},400);
    const chunks = []; let size = 0;
    for (;;) {
      const {done,value} = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 65536) { await reader.cancel(); return reply({erreur:'Requête trop grande.'},413); }
      chunks.push(Buffer.from(value));
    }
    const data = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (data.op === 'create') return reply(await remote.create(),201);
    const key = request.headers.get('authorization')?.replace(/^Bearer /,'');
    if (data.op === 'exchange' && (!Number.isSafeInteger(data.ack) || data.ack < 0 || !data.state || typeof data.state !== 'object')) return reply({erreur:'État ou accusé invalide.'},400);
    return reply(await remote.call(data.op, key, data.op === 'command' ? data.command : {state:data.state,ack:data.ack}));
  } catch (error) {
    return reply({erreur:error.message},400);
  }
}
