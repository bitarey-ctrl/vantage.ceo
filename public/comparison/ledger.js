/* VANTAGE rules, Pre-mortem export and 90-day review helpers for the main app.
 * Classic script, loaded after client.js: uses its globals (state, show, close, esc, command, load,
 * render, run, toast, decision, options, title, dateText, button, support, icon, block).
 * Rule matching is local metadata only: a signal "touches" a rule when its category is one the rule
 * covers, or it shares a specific word with the rule. It never claims a computed breach. */
(function(){
'use strict';
const CATEGORIES=[
 ['margin','Margin & costs',['cost_base','pricing']],
 ['pricing','Pricing',['pricing','competition']],
 ['customers','Customers & competitors',['competition']],
 ['regulation','Regulation & trade',['compliance']],
 ['cash','Cash & funding',['capital']],
];
const STOP=new Set(['never','below','above','under','price','prices','within','without','should','their','there','about','other','every','which','while','where','month','months','years','total','change','changes']);
const label=k=>(CATEGORIES.find(c=>c[0]===k)||[k,k])[1];
function list(){const r=state?.context?.decision_rules;return Array.isArray(r)?r.filter(x=>x&&x.text):[];}
function words(t){return String(t||'').toLowerCase().match(/[a-z]{5,}/g)?.filter(w=>!STOP.has(w))||[];}
function match(s){
 const rules=list();if(!rules.length||!s)return [];
 const cat=String(s.category||'').toLowerCase(),hay=(s.title+' '+(s.what_happened||s.content||'')+' '+(s.why_it_matters||'')).toLowerCase();
 return rules.filter(r=>{const c=CATEGORIES.find(x=>x[0]===r.category);if(c&&c[2].includes(cat))return true;return words(r.text).some(w=>hay.includes(w));});
}
function ruleLine(s){const m=match(s);return m.length?`<span class="rule-touch">${icon('signal')}Touches your rule · ${esc(m[0].text)}${m.length>1?` · +${m.length-1} more`:''}</span>`:'';}
function rulesSection(){
 const rules=list(),ready=state?.context&&'decision_rules' in state.context;
 return `<section class="reader-section rules-section" id="rules"><div class="section-heading"><h2>Your rules</h2>${ready?button(rules.length?'Edit rules':'Add rules','rules-edit','','ghost small'):''}</div>${!ready?'<p>Rules need a one-time account update before they can be saved. Check back soon.</p>':rules.length?`<ul class="rules-list">${rules.map(r=>`<li><span>${esc(label(r.category))}</span><strong>${esc(r.text)}</strong></li>`).join('')}</ul><p class="small muted">Signals that touch one of these rules come first on Today and in Signals.</p>`:'<p>Write the lines you won’t cross, like “Gross margin never below 18%” or “No price changes inside signed contracts”. VANTAGE puts the changes that touch them first.</p>'}</section>`;
}
function rulesForm(){
 const rules=list(),rows=[...rules,...Array(Math.max(2,3-rules.length)).fill({})].slice(0,8);
 show('Your rules',`<form data-form="rules" class="form-stack"><p class="form-help">The lines you won’t cross. Leave a row empty to skip it. Up to 8; save to get more rows.</p>${rows.map((r,i)=>`<div class="rule-row"><label><span class="sr-only">Area for rule ${i+1}</span><select name="category-${i}">${CATEGORIES.map(([k,l])=>`<option value="${k}" ${r.category===k?'selected':''}>${esc(l)}</option>`).join('')}</select></label><label><span class="sr-only">Rule ${i+1}</span><input name="text-${i}" maxlength="200" value="${esc(r.text||'')}" placeholder="${i===0?'Gross margin never below 18%':i===1?'No price changes inside signed contracts':'Another rule'}"></label></div>`).join('')}<div class="form-actions">${button('Cancel','close')}<button type="submit" class="btn primary">Save rules</button></div></form>`);
}
/* ---------- Pre-mortem ---------- */
function premortemModel(d){
 const s=support(d),opts=options(d),snap=s.snapshot;
 const assumptions=(s.evidence||[]).filter(e=>['assumption','unknown'].includes(e.kind)).map(e=>e.claim).filter(Boolean);
 const blind=(Array.isArray(d.blind_spots)?d.blind_spots:[]).map(b=>typeof b==='string'?b:(b?.question||b?.description||b?.text||b?.title||'')).filter(Boolean);
 const trade=opts.map(o=>({name:title(o),gain:o.expected||'',cost:o.reasonRejected||'',rev:o.reversibility||'unknown',fit:o.fit||'unknown',picked:snap?.optionId===o.id}));
 return {d,s,snap,assumptions,blind,trade};
}
function premortemText(m){
 const L=[],{d,s,snap}=m;L.push('PRE-MORTEM · '+d.title,(state.profile?.company_name||'')+' · '+dateText(new Date().toISOString()),'');
 L.push('Imagine it is six months from now and this decision went badly. Here is what would most likely have caused it.','');
 if(s.goal)L.push('Good outcome: '+s.goal);if(s.limit)L.push('Keep within: '+s.limit);if(snap)L.push('Chosen: '+snap.optionTitle+(snap.why?' — '+snap.why:''));L.push('');
 L.push('ASSUMPTIONS THAT COULD BE WRONG');(m.assumptions.length||m.blind.length?[...m.assumptions,...m.blind]:['None written down yet.']).forEach(a=>L.push('- '+a));L.push('');
 L.push('TRADE-OFFS');(m.trade.length?m.trade:[{name:'No responses written down yet.'}]).forEach(t=>L.push('- '+t.name+(t.picked?' (chosen)':'')+(t.gain?' | Gain: '+t.gain:'')+(t.cost?' | Give up: '+t.cost:'')));L.push('');
 const hard=m.trade.filter(t=>t.rev==='hard').map(t=>t.name),easy=m.trade.filter(t=>t.rev==='easy').map(t=>t.name);
 L.push('REVERSIBLE VS IRREVERSIBLE');L.push('- Hard to undo: '+(hard.join('; ')||'none marked'));L.push('- Easy to undo: '+(easy.join('; ')||'none marked'));L.push('');
 if(snap?.condition)L.push('What would change our mind: '+snap.condition);if(snap?.review)L.push('Review date: '+dateText(snap.review));
 L.push('','Prepared with VANTAGE · vantage.ceo');return L.join('\n');
}
function premortemView(d){
 const m=premortemModel(d),{s,snap}=m,li=x=>`<li>${esc(x)}</li>`;
 const hard=m.trade.filter(t=>t.rev==='hard'),easy=m.trade.filter(t=>t.rev==='easy'),unknown=m.trade.filter(t=>t.rev!=='hard'&&t.rev!=='easy');
 show('Pre-mortem',`<article class="premortem" id="premortem-sheet"><header><span class="premortem-kicker">Pre-mortem · ${esc(state.profile?.company_name||'')} · ${esc(dateText(new Date().toISOString()))}</span><h2>${esc(d.title)}</h2><p>Imagine it is six months from now and this decision went badly. Here is what would most likely have caused it.</p></header>
 <dl class="premortem-frame">${s.goal?`<div><dt>Good outcome</dt><dd>${esc(s.goal)}</dd></div>`:''}${s.limit?`<div><dt>Keep within</dt><dd>${esc(s.limit)}</dd></div>`:''}${snap?`<div><dt>Chosen</dt><dd>${esc(snap.optionTitle)}${snap.why?' · '+esc(snap.why):''}</dd></div>`:''}</dl>
 <section><h3>Assumptions that could be wrong</h3>${m.assumptions.length||m.blind.length?`<ul>${[...m.assumptions,...m.blind].map(li).join('')}</ul>`:'<p class="muted">None written down yet. Mark evidence as an assumption to see it here.</p>'}</section>
 <section><h3>Trade-offs</h3>${m.trade.length?`<table><thead><tr><th>Response</th><th>What you gain</th><th>What you give up</th></tr></thead><tbody>${m.trade.map(t=>`<tr><td>${esc(t.name)}${t.picked?' <em>(chosen)</em>':''}</td><td>${esc(t.gain||'Not assessed')}</td><td>${esc(t.cost||'Not assessed')}</td></tr>`).join('')}</tbody></table>`:'<p class="muted">No responses written down yet.</p>'}</section>
 <section><h3>Reversible vs irreversible</h3><div class="premortem-rev"><div><strong>Hard to undo</strong><ul>${hard.map(t=>li(t.name)).join('')||'<li class="muted">None marked</li>'}</ul></div><div><strong>Easy to undo</strong><ul>${easy.map(t=>li(t.name)).join('')||'<li class="muted">None marked</li>'}</ul></div></div>${unknown.length?`<p class="small muted">Not yet assessed: ${unknown.map(t=>esc(t.name)).join('; ')}</p>`:''}</section>
 ${snap?.condition||snap?.review?`<section><h3>Keeping it honest</h3>${snap.condition?`<p><strong>What would change our mind:</strong> ${esc(snap.condition)}</p>`:''}${snap.review?`<p><strong>Review date:</strong> ${esc(dateText(snap.review))}</p>`:''}</section>`:''}
 <footer>Prepared with VANTAGE · vantage.ceo</footer></article><div class="form-actions premortem-actions">${button('Copy as text','premortem-copy',d.id)}${button('Print or save as PDF','premortem-print',d.id,'primary')}</div>`);
}
/* ---------- events ---------- */
document.addEventListener('click',e=>{const b=e.target.closest('[data-action]');if(!b)return;const a=b.dataset.action;
 if(a==='rules-edit'){rulesForm();return;}
 if(a==='premortem'){const d=decision(b.dataset.id);if(d)premortemView(d);return;}
 if(a==='premortem-copy'){const d=decision(b.dataset.id);if(!d)return;navigator.clipboard?.writeText(premortemText(premortemModel(d))).then(()=>toast('Pre-mortem copied. Paste it into your deck or Slack.'),()=>toast('Copy failed. Select the text and copy it instead.'));return;}
 if(a==='premortem-print'){document.documentElement.classList.add('printing-premortem');window.print();setTimeout(()=>document.documentElement.classList.remove('printing-premortem'),500);return;}
});
document.addEventListener('submit',e=>{const f=e.target;if(!(f instanceof HTMLFormElement)||f.dataset.form!=='rules')return;e.preventDefault();e.stopImmediatePropagation();
 const data=new FormData(f),rules=[];for(let i=0;i<f.querySelectorAll('.rule-row').length;i++){const t=String(data.get('text-'+i)||'').trim();if(t)rules.push({id:'r'+i+'-'+Date.now().toString(36),category:String(data.get('category-'+i)||'margin'),text:t.slice(0,200)});}
 run(async()=>{await command('rules',{rules});close();await load();render();toast(rules.length?'Rules saved. Changes that touch them now come first.':'Rules cleared.');});
},true);
window.VantageRules=Object.freeze({list,match,ruleLine,rulesSection,label});
window.VantagePremortem=Object.freeze({view:premortemView,text:d=>premortemText(premortemModel(d))});
})();
