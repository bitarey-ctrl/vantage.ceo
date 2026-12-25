// Exercise the actual route handlers against memory-only fakes. No keys or external requests.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

let actor, rows, prompt, reply;
const db = {
  auth: { getUser: async () => ({data:{user:actor}}) },
  from(table) {
    assert.ok(Object.hasOwn(rows,table), 'unexpected table '+table);
    const q = {
      select(){return q}, order(){return q}, in(){return q},
      eq(column,value){assert.equal(value,actor.id);return q},
      single(){return rows[table]}, maybeSingle(){return rows[table]}, limit(){return rows[table]}
    };
    return q;
  }
};
globalThis.fixture = {
  db,
  stream(input) {
    prompt=input.system;
    return {on(event,fn){fn('test answer')},finalMessage:async()=>({content:[{type:'text',text:'test answer'}]})};
  },
  analyze(input) {prompt=input;return reply}
};
const modules = new Map([
  ['@/lib/supabase/server','export const createClient=()=>globalThis.fixture.db, createAdminClient=createClient;'],
  ['@/lib/advisor/apply-memory','export const isMemoryField=()=>false, applyMemory=()=>{throw Error("unexpected write")};'],
  ['@/lib/ai/claude','export const CLAUDE_MODEL="fake",callClaude=globalThis.fixture.analyze;'],
  ['@anthropic-ai/sdk','export default class Anthropic { messages={stream:globalThis.fixture.stream} }'],
  ['next/server','export const NextResponse=Response,NextRequest=Request;']
]);
registerHooks({resolve(name,context,next) {
  if(modules.has(name))return {shortCircuit:true,url:'data:text/javascript,'+encodeURIComponent(modules.get(name))};
  return next(name,context);
}});
const advisor=await import('../../src/app/api/advisor/chat/route.ts');
const signals=await import('../../src/app/api/signals/raw/route.ts');
const blind=await import('../../src/lib/decisions/blind-spots.ts');
const ask=()=>advisor.POST({json:async()=>({messages:[{role:'user',content:'Should we lower prices?'}]})});
test('unsigned requests are refused before lookup',async()=>{
  actor=null;
  assert.equal((await ask()).status,401);
  assert.equal((await signals.GET()).status,401);
});
test('failed scoped signal lookup returns no rows',async()=>{
  actor={id:'fixture'};
  rows={signal_triages:{error:{code:'test'},data:[{signal:{id:'wrong'}}]}};
  const r=await signals.GET();
  assert.equal(r.status,503);
  assert.doesNotMatch(await r.text(),/wrong/);
});
test('Advisor streams across sectors and keeps matching history and active limits',async()=>{
  actor={id:'fixture'};
  for(const product of ['Custom shelving','Inventory software']) {
    rows={profiles:{data:{}},ceo_context:{data:{product_description:product,arr_band:'pre_1m',business_facts:{constraints:[{strength:'hard',text:'No blanket discounts'}]}}},
      strategies:{data:[]},consequences:{data:[]},decisions:{data:[{title:'Price experiment'},{title:'Office move'}]}};
    const body=await (await ask()).text();
    assert.match(body,/test answer/);
    assert.match(body,/DONE/);
    assert.ok(prompt.includes(product));
    assert.match(prompt,/No blanket discounts/);
    assert.match(prompt,/Price experiment/);
    assert.doesNotMatch(prompt,/Office move/);
    assert.match(prompt,/Silence before exposure/);
    rows.ceo_context={error:{code:'test'}};
    assert.equal((await ask()).status,503);
  }
});
test('an honest empty scan is different from a refusal',async()=>{
  reply={analyzable:true,blind_spots:[]};
  const r=await blind.analyzeBlindSpots({title:'Lower prices?',confidence:'torn',business:{},rules:['Protect margin']});
  assert.deepEqual(r,{analyzable:true,blindSpots:[]});
  assert.match(prompt,/Protect margin/);
  assert.match(prompt,/Silence before exposure/);
});
