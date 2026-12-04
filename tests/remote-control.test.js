const {test} = require('node:test');
const assert = require('node:assert/strict');

test('validation des commandes des deux jeux et des coordonnées',async()=>{
  const {validateCommand}=await import('../lib/remote-control.mjs');
  for(const game of ['casse','canon']) assert.equal(validateCommand({game,action:'start'}).game,game);
  for(const command of [
    {game:'casse',action:'fire'}, {game:'canon',action:'pulse'},
    {game:'casse',action:'aim',x:NaN}, {game:'canon',action:'aim',x:.5},
    {game:'canon',action:'scroll',y:2}, {game:'canon',action:'weapon',weapon:'unknown'},
  ]) assert.throws(()=>validateCommand(command));
  assert.deepEqual(validateCommand({game:'canon',action:'aim',x:.5,y:1,ignored:'x'}),{game:'canon',action:'aim',x:.5,y:1});
});

test('session : secrets distincts, stockage haché et opérations validées avant envoi',async()=>{
  const {createRemoteService}=await import('../lib/remote-control.mjs');
  const calls=[];
  const remote=createRemoteService({UPSTASH_REDIS_REST_URL:'https://redis.example',UPSTASH_REDIS_REST_TOKEN:'server-secret'},async(url,options)=>{
    calls.push(JSON.parse(options.body));
    return Response.json({result:'{}'});
  });
  const session=await remote.create();
  assert.notEqual(session.owner,session.session);
  const stored=JSON.parse(calls[0][5]);
  assert.equal(stored.owner.length,64);
  assert.ok(!JSON.stringify(stored).includes(session.owner.split('.')[1]));
  await remote.call('command',session.session,{game:'canon',action:'fire'});
  assert.equal(calls[1][4],'command');
  assert.equal(calls[1][5],stored.controller);
  await remote.call('exchange',session.owner,{ack:0,state:{}});
  assert.equal(calls[2][5],stored.owner);
  await assert.rejects(remote.call('unknown',session.session),/Opération/);
  await assert.rejects(remote.call('read','bad-key'),/Clé/);
  await assert.rejects(remote.call('command',session.session,{game:'canon',action:'aim',x:-1,y:0}),/compris/);
  assert.equal(calls.length,3);
});

test('configuration et erreurs du stockage remontées sans faux succès',async()=>{
  const {createRemoteService}=await import('../lib/remote-control.mjs');
  await assert.rejects(createRemoteService({}).create(),/Redis/);
  const remote=createRemoteService({UPSTASH_REDIS_REST_URL:'https://redis.example',UPSTASH_REDIS_REST_TOKEN:'secret'},async()=>Response.json({error:'ERR Acces refuse'},{status:400}));
  await assert.rejects(remote.create(),/Acces refuse/);
});

test('variables KV de Vercel : URL REST et jeton écriture, jamais le jeton lecture seule',async()=>{
  const {createRemoteService}=await import('../lib/remote-control.mjs');
  const remote=createRemoteService({KV_REST_API_URL:'https://redis.example',KV_REST_API_TOKEN:'write-token',KV_REST_API_READ_ONLY_TOKEN:'read-token'},async(url,options)=>{
    assert.equal(url,'https://redis.example');
    assert.equal(options.headers.Authorization,'Bearer write-token');
    return Response.json({result:'{}'});
  });
  await remote.create();
  await assert.rejects(createRemoteService({KV_REST_API_URL:'https://redis.example',KV_REST_API_READ_ONLY_TOKEN:'read-token'}).create(),/Redis/);
});

test('route REST : origine, format, taille, clé et accusé de réception',async()=>{
  const {POST}=await import('../app/api/remote/route.js');
  const req=(body,headers={})=>new Request('https://museum.example/api/remote',{method:'POST',headers:{'Content-Type':'application/json',...headers},body});
  assert.equal((await POST(req('{}',{origin:'https://other.example'}))).status,403);
  assert.equal((await POST(req('{}',{'Content-Type':'text/plain'}))).status,415);
  assert.equal((await POST(req('x'.repeat(65537)))).status,413);
  assert.equal((await POST(req('{'))).status,400);
  assert.equal((await POST(req(JSON.stringify({op:'exchange',ack:-1,state:{}})))).status,400);
  assert.match((await (await POST(req(JSON.stringify({op:'read'})))).json()).erreur,/Clé/);
});
