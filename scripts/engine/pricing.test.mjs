import assert from 'node:assert/strict';
import test from 'node:test';
import browser from '../../public/comparison/engine.js';
import {scenarioResult,forClient} from '../../src/lib/workspace/contract.ts';
const input={currentPrice:'1000',newPrice:'800',currentCustomers:'100',newCustomers:'125'};
function both(changes){
  const x={...input,...changes};
  const result=scenarioResult(x);
  assert.deepEqual(browser.scenario(x),result);
  return result;
}
test('revenue and contribution break-even differ after a discount',()=>{
  const r=both({unitCost:'300'});
  assert.equal(r.breakEvenCustomers,125);
  assert.equal(r.contribution.requiredCustomers,140);
  assert.equal(r.contribution.delta,-7500);
  assert.equal(r.annualCurrent,1200000);
  assert.equal(both({currentCustomers:'1'}).annualCurrent,12000);
  assert.equal(both({unitCost:''}).contribution,null);
  assert.equal(both({unitCost:'0'}).contribution.requiredCustomers,125);
});
test('invalid, fractional, overflowing and negative inputs stay unavailable',()=>{
  for(const x of [{unitCost:'-1'},{currentPrice:'1.001'},{newCustomers:'0.5'},{unitCost:'NaN'},{currentCustomers:'1e12'},{newPrice:'10000000000000000'}]) assert.equal(both(x).available,false);
  for(const unitCost of ['800','1100']) assert.equal(both({unitCost}).contribution.requiredCustomers,null);
});
test('decimal break-even uses minor units and server rejects forged client totals',()=>{
  assert.equal(both({currentPrice:'0.1',newPrice:'0.3',currentCustomers:'3'}).breakEvenCustomers,1);
  assert.equal(forClient({scenario:{...input,unitCost:'300',result:{contribution:{requiredCustomers:1}}}}).scenario.result.contribution.requiredCustomers,140);
});

import {normaliseCompanyContext} from '../../src/lib/company-context/context.ts';
import {decisionSettings,completeText,SONNET_MODEL} from '../../src/lib/ai/model.ts';
test('context drops replaced facts and preserves source qualifications in the version',()=>{
 const get=(basis)=>normaliseCompanyContext('fixture',{}, {business_facts:{
   public_facts:[{text:'Custom parts',basis}],constraints:[{status:'superseded',text:'Obsolete'}],
   estimates:[{label:'Margin',unit:'%',value:10,superseded_at:'yesterday'}]}});
 const c=get('unverified');
 assert.equal(c.constraints.length+c.estimates.length,0);
 assert.equal(c.publicFacts[0].basis,'unverified');
 assert.notEqual(c.version,get('quote_matched').version);
});
test('model settings are scoped, partial and refused completions never count as decisions',()=>{
 assert.equal(decisionSettings(SONNET_MODEL,2500).max_tokens,3250);
 assert.deepEqual(decisionSettings('other',100),{max_tokens:100});
 for(const stop_reason of ['max_tokens','refusal',null]) assert.throws(()=>completeText({stop_reason,content:[{type:'text',text:'{}'}]}));
 assert.equal(completeText({stop_reason:'end_turn',content:[{type:'text',text:'a'},{type:'text',text:'b'}]}),'ab');
});
