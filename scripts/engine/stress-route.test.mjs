import {registerHooks} from 'node:module';
import assert from 'node:assert/strict';
import test from 'node:test';

const id='00000000-0000-4000-8000-000000000001';
const actor='fictional';
const state={};
const db={
  auth:{getUser:async()=>({data:{user:{id:actor}}})},
  from(table){
    const filters={};
    let write;
    const result=()=>{
      const tableKey=table==='profiles'?'id':'profile_id';
      assert.equal(filters[tableKey],actor);
      if(state.error===table)return {error:{code:'fixture'}};
      if(table==='profiles')return {data:{plan:'pro'}};
      if(table==='feature_events')return {count:state.count};
      if(table==='decision_workspaces')return {data:{support:state.support}};
      if(table==='ceo_context')return {data:state.ctx};
      if(table==='decisions'&&filters.id){
        assert.equal(filters.id,id);
        if(write){
          assert.equal(filters.status,'open');
          assert.equal(filters.updated_at,'original');
          if(state.conflict)return {data:null};
          state.writes.push(write);
          return {data:{id}};
        }
        return {data:{title:'Should we discount?',updated_at:'original',status:state.status}};
      }
      return {data:[]};
    };
    const q={select(){return q},update(value){write=value;return q},eq(k,v){filters[k]=v;return q},
      order(){return q},neq(){return q},maybeSingle:result,limit:result,gte:result};
    return q;
  }
};
globalThis.stressFixture={
  db,
  ask:async(prompt,options)=>{
    state.prompts.push(prompt);
    assert.ok(options.signal);
    state.mutate?.();
    return {question:'Should we discount?',objective:'Grow',problem:'pricing_offer',enough:false};
  }
};
const mocks=new Map([
  ['@/lib/supabase/server','export const createClient=()=>globalThis.stressFixture.db, createAdminClient=createClient;'],
  ['@/lib/analytics/log-event','export const EVENTS={blind_spot_scan:"test"}, logEvent=async()=>{};'],
  ['@/lib/ai/claude','export const callClaude=globalThis.stressFixture.ask;'],
  ['next/server','export const NextResponse=Response;']
]);
registerHooks({resolve(name,context,next){
  return mocks.has(name)?{shortCircuit:true,url:'data:text/javascript,'+encodeURIComponent(mocks.get(name))}:next(name,context);
}});
const {POST}=await import('../../src/app/api/decisions/[id]/stress-test/route.ts');
function reset(){
  Object.assign(state,{ctx:{product_description:'Shelving'},status:'open',count:0,error:null,
    support:{},mutate:null,writes:[],prompts:[],conflict:false});
}
const run=()=>POST(new Request('https://example.test',{method:'POST'}),{params:Promise.resolve({id})});
test('missing usage, unreadable inputs and closed decisions stop before model work',async()=>{
  for(const [change,status] of [[{count:null},503],[{count:10},429],[{error:'ceo_context'},502],
    [{error:'feature_events'},503],[{error:'signal_triages'},502],[{error:'decision_workspaces'},502],
    [{support:{evidence:42}},422],[{status:'decided'},409]]){
    reset();Object.assign(state,change);
    assert.equal((await run()).status,status);
    assert.equal(state.prompts.length+state.writes.length,0);
  }
});
test('an inconclusive scan clears old findings and prompts for discriminating evidence',async()=>{
  reset();
  state.support={scenario:{currentPrice:'1000',currentCustomers:'100',newPrice:'800',newCustomers:'125',unitCost:'300'},
    evidence:[{id:'one',claim:'No replies',kind:'business',source:'Outreach log',limit:'Price not sent',decisive:true}]};
  const response=await run();
  assert.equal(response.status,200);
  const {result}=await response.json();
  assert.equal(result.status,'need_more');
  assert.ok(result.missing.length);
  assert.deepEqual(state.writes,[{blind_spots:[]}]);
  assert.match(state.prompts[0],/Customers to match contribution: 140/);
  assert.match(state.prompts[0],/Source: Outreach log.*Caveat: Price not sent/);
});
test('stale evidence, changed rules or a concurrent decision edit prevent saving',async()=>{
  for(const mutate of [()=>state.support={goal:'New objective'},()=>state.ctx={decision_rules:[{text:'Protect margin'}]},
    ()=>state.ctx={product_description:'Hardware'},()=>state.conflict=true]){
    reset();state.mutate=mutate;
    assert.equal((await run()).status,409);
    assert.deepEqual(state.writes,[]);
  }
});
