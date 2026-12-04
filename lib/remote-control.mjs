import { randomBytes, randomUUID, createHash } from 'node:crypto';

export const actions = {
  casse: ['start', 'stop', 'aim', 'launch', 'pause', 'resume', 'pulse', 'next'],
  canon: ['start', 'stop', 'aim', 'fire', 'weapon', 'scroll'],
};
export function validateCommand(command) {
  if (!command || !actions[command.game]?.includes(command.action)) throw new Error('Commande inconnue.');
  for (const name of ['x', 'y']) {
    if ((command.action === 'aim' && (name === 'x' || command.game === 'canon')) || (command.action === 'scroll' && name === 'y')) {
      if (!Number.isFinite(command[name]) || command[name] < 0 || command[name] > 1) throw new Error(`${name} doit être compris entre 0 et 1.`);
    }
  }
  if (command.action === 'weapon' && !['plasma', 'laser', 'mega'].includes(command.weapon)) throw new Error('Arme inconnue.');
  if (command.mode !== undefined && !['arcade', 'detente'].includes(command.mode)) throw new Error('Mode inconnu.');
  return Object.fromEntries(['game', 'action', 'x', 'y', 'weapon', 'mode'].filter(k => command[k] !== undefined).map(k => [k, command[k]]));
}
const digest = value => createHash('sha256').update(value).digest('hex');
const token = () => randomBytes(24).toString('hex');

// One atomic operation per request: works across Vercel instances, with no in-memory state.
export const sessionScript = `
local raw = redis.call('GET', KEYS[1])
local op = ARGV[1]
if op == 'create' then
  if raw then return redis.error_reply('Session existante') end
  redis.call('SET', KEYS[1], ARGV[2], 'EX', 900)
  return '{}'
end
if not raw then return redis.error_reply('Session expiree ou revoquee') end
local s = cjson.decode(raw)
local owner = op == 'exchange' or op == 'close'
local expected = s.controller
if owner then expected = s.owner end
if expected ~= ARGV[2] then return redis.error_reply('Acces refuse') end
if op == 'close' then redis.call('DEL', KEYS[1]); return '{}' end
local now = tonumber(ARGV[3])
local data = cjson.decode(ARGV[4])
if op == 'exchange' then
  s.state = data.state
  s.seen = now
  s.ack = math.max(s.ack, math.min(tonumber(data.ack) or 0, s.seq))
  local pending = {}
  for _, c in ipairs(s.queue) do
    if c.id > s.ack and now - c.at < 5000 then table.insert(pending, c) end
  end
  s.queue = pending
elseif op == 'command' then
  if now - s.seen > 5000 then return redis.error_reply('Navigateur deconnecte') end
  if #s.queue >= 32 then return redis.error_reply('Trop de commandes en attente') end
  s.seq = s.seq + 1
  table.insert(s.queue, {id=s.seq, at=now, command=data})
end
local ttl = redis.call('TTL', KEYS[1])
if ttl <= 0 then return redis.error_reply('Session expiree') end
redis.call('SET', KEYS[1], cjson.encode(s), 'KEEPTTL')
if op == 'exchange' then return cjson.encode({commands=s.queue}) end
return cjson.encode({state=s.state, updatedAt=s.seen, connected=now-s.seen<=5000, commandId=s.seq, acknowledged=s.ack})
`;

export function createRemoteService(env = process.env, fetcher = fetch) {
  async function run(id, op, credential, data = {}) {
    const url = env.UPSTASH_REDIS_REST_URL || env.KV_REST_API_URL;
    const secret = env.UPSTASH_REDIS_REST_TOKEN || env.KV_REST_API_TOKEN;
    if (!url || !secret) throw new Error('Contrôle distant non configuré : Redis REST requis.');
    const response = await fetcher(url, {
      method: 'POST', headers: { Authorization: `Bearer ${secret}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(['EVAL', sessionScript, '1', `kernel:remote:${id}`, op, credential, String(Date.now()), JSON.stringify(data)]),
      signal: AbortSignal.timeout(5000), cache: 'no-store',
    });
    const result = await response.json().catch(() => null);
    if (result?.error) {
      // Upstash returns HTTP 400 for redis.error_reply as well as Redis errors.
      // Only expose our known application errors, never upstream diagnostics.
      const known = ['Session existante', 'Session expiree ou revoquee', 'Acces refuse', 'Navigateur deconnecte', 'Trop de commandes en attente', 'Session expiree'];
      const message = known.find(value => String(result.error).includes(value));
      throw new Error(message || 'Stockage de contrôle indisponible.');
    }
    if (!response.ok || !result) throw new Error('Stockage de contrôle indisponible.');
    return JSON.parse(result.result);
  }
  function parse(key) {
    if (typeof key !== 'string' || !/^[a-f0-9-]{36}\.[a-f0-9]{48}$/.test(key)) throw new Error('Clé de session invalide.');
    const [id, secret] = key.split('.');
    return [id, digest(secret)];
  }
  return {
    async create() {
      const id = randomUUID(), owner = token(), controller = token();
      await run(id, 'create', JSON.stringify({owner:digest(owner), controller:digest(controller), seen:0, state:{}, seq:0, ack:0, queue:[]}));
      return {owner: `${id}.${owner}`, session: `${id}.${controller}`, expiresAt: Date.now() + 900000};
    },
    async call(op, key, data) {
      if (!['exchange', 'close', 'read', 'command'].includes(op)) throw new Error('Opération inconnue.');
      const [id, credential] = parse(key);
      return run(id, op, credential, op === 'command' ? validateCommand(data) : data);
    },
  };
}
