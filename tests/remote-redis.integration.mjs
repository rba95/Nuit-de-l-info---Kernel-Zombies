// Explicit opt-in integration test against the configured Redis REST instance.
import assert from 'node:assert/strict';
import {createRemoteService} from '../lib/remote-control.mjs';
const remote=createRemoteService();
const session=await remote.create();
try {
  await assert.rejects(remote.call('read',session.owner),/Acces refuse/);
  await assert.rejects(remote.call('exchange',session.session,{ack:0,state:{}}),/Acces refuse/);
  await assert.rejects(remote.call('command',session.session,{game:'canon',action:'start'}),/deconnecte/);
  await remote.call('exchange',session.owner,{ack:0,state:{canon:{active:false}}});
  const sent=await Promise.all(Array.from({length:8},()=>remote.call('command',session.session,{game:'canon',action:'fire'})));
  assert.equal(new Set(sent.map(c=>c.commandId)).size,8);
  const pending=await remote.call('exchange',session.owner,{ack:0,state:{canon:{active:true}}});
  assert.equal(pending.commands.length,8);
  assert.deepEqual(pending.commands.map(c=>c.id),[1,2,3,4,5,6,7,8]);
  const repeated=await remote.call('exchange',session.owner,{ack:0,state:{}});
  assert.equal(repeated.commands.length,8);
  const cleared=await remote.call('exchange',session.owner,{ack:8,state:{results:[{id:8,ok:true}]}});
  assert.equal(Object.keys(cleared.commands).length,0);
  assert.equal((await remote.call('read',session.session)).acknowledged,8);
} finally {
  await remote.call('close',session.owner);
}
await assert.rejects(remote.call('read',session.session),/expiree ou revoquee/);
console.log('PASS Redis réel : appairage, rôles, concurrence, livraison, accusés, révocation.');
