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
function ruleLine(s){const m=match(s);return m.length?`<p class="rule-touch"><span>Your rule</span>${esc(m[0].text)}${m.length>1?` <em>and ${m.length-1} more</em>`:''}</p>`:'';}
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
/* ---------- Advisor's first draft ---------- */
(function(){
'use strict';
const drafts={};
const KEY='vantage-draft-asked:';
function asked(id){try{return sessionStorage.getItem(KEY+id)==='1';}catch{return false;}}
function markAsked(id){try{sessionStorage.setItem(KEY+id,'1');}catch{}}
function isEmpty(d){return !String(support(d).goal||'').trim()&&!options(d).length;}
async function fetchDraft(d){drafts[d.id]={status:'loading'};markAsked(d.id);render();
 try{const r=await request('/api/decisions/'+d.id+'/draft','POST',{});drafts[d.id]={status:'ready',draft:r.draft,basis:r.basis};}
 catch(e){drafts[d.id]={status:'error',error:e?.message||'Advisor could not draft this right now.'};}
 if(ui.view==='decisions'&&ui.id===d.id)render();}
function basisLine(b){if(!b)return '';const parts=[];if(b.rules)parts.push('your rules');if(b.signal)parts.push('the linked signal');if(b.past)parts.push(b.past===1?'one past decision':b.past+' past decisions');return 'Built from your company context'+(parts.length?', '+parts.join(', ').replace(/, ([^,]*)$/,' and $1'):'')+'.';}
function panel(d){
 if(!d||d.status!=='open')return '';const st=drafts[d.id];
 if(!st&&isEmpty(d)&&!asked(d.id)){setTimeout(()=>fetchDraft(d),0);return `<section class="draft-panel" aria-live="polite"><p class="draft-label">Advisor</p><p class="draft-wait">Drafting a first pass from your company context…</p></section>`;}
 if(!st)return isEmpty(d)?`<section class="draft-panel draft-quiet"><p>Start from a draft.</p>${button('Draft with Advisor','draft-run',d.id,'small')}</section>`:'';
 if(st.status==='loading')return `<section class="draft-panel" aria-live="polite"><p class="draft-label">Advisor</p><p class="draft-wait">Drafting a first pass from your company context…</p></section>`;
 if(st.status==='error')return `<section class="draft-panel" role="alert"><p class="draft-label">Advisor</p><p>${esc(st.error)}</p>${button('Try again','draft-run',d.id,'small')}</section>`;
 if(st.status!=='ready')return '';const x=st.draft;
 return `<section class="draft-panel" aria-labelledby="draft-h-${esc(d.id)}"><p class="draft-label">Advisor’s first draft</p><h2 id="draft-h-${esc(d.id)}">A starting point, ready to edit.</h2><p class="draft-basis">${esc(basisLine(st.basis))} Nothing is saved until you use it.</p>
 <dl class="draft-frame"><div><dt>Good outcome</dt><dd>${esc(x.goal)}</dd></div>${x.limit?`<div><dt>Keep within</dt><dd>${esc(x.limit)}${x.limitFromRule?' <span class="draft-note">Your rule</span>':''}</dd></div>`:''}</dl>
 <div class="draft-options">${x.options.map(o=>`<article><h3>${esc(o.title)}</h3><p><span>Gain</span>${esc(o.gain)}</p><p><span>Give up</span>${esc(o.giveUp)}</p><p class="draft-meta">${o.reversibility==='hard'?'Hard to undo':'Easy to undo'} · ${o.fit==='within'?'Within your limit':o.fit==='outside'?'Outside your limit':'Limit not checked'}</p></article>`).join('')}</div>
 <dl class="draft-frame"><div><dt>Could be wrong</dt><dd>${esc(x.assumption)}</dd></div><div><dt>Check this week</dt><dd><strong>${esc(x.check.question)}</strong> ${esc(x.check.how)}</dd></div></dl>
 <div class="draft-actions">${button('Use this draft','draft-use',d.id,'primary')}${button('Dismiss','draft-dismiss',d.id,'ghost')}</div></section>`;
}
async function use(d){const st=drafts[d.id];if(st?.status!=='ready')return;const x=st.draft,s=support(d);
 if(!String(s.goal||'').trim())s.goal=x.goal;if(!String(s.limit||'').trim()&&x.limit)s.limit=x.limit;
 d.alternatives_considered=[...options(d),...x.options.map(o=>({id:uuid(),title:o.title,description:o.title,detail:'',expected:o.gain,reasonRejected:o.giveUp,effort:'',fit:o.fit,reversibility:o.reversibility,next:'',suggested:true}))];
 s.evidence=[...(s.evidence||[]),{id:uuid(),kind:'assumption',claim:x.assumption,source:'Advisor draft',url:'',date:'',limit:'A suggestion. Check it against your own numbers.',decisive:true}];
 if(!s.learning)s.learning={question:x.check.question,check:x.check.how,trigger:'',date:''};
 await saveLocal();delete drafts[d.id];render();toast('Draft added. Edit anything that doesn’t fit.');}
document.addEventListener('click',e=>{const b=e.target.closest('[data-action]');if(!b)return;const a=b.dataset.action,d=decision(b.dataset.id);if(!d)return;
 if(a==='draft-run'){fetchDraft(d);return;}
 if(a==='draft-use'){run(()=>use(d));return;}
 if(a==='draft-dismiss'){drafts[d.id]={status:'dismissed'};render();return;}
});
window.VantageDraft=Object.freeze({panel});
})();

// After a Polar checkout, /app?paid=1 confirms the payment once and cleans the address bar.
(function paidNotice(){
  try{
    const q=new URLSearchParams(location.search);
    if(q.get('paid')!=='1')return;
    history.replaceState(null,'',location.pathname+location.hash);
    let tries=0;
    const show=()=>{if(document.querySelector('#toast')&&typeof toast==='function'){toast('Payment received. Thank you, your VANTAGE plan is active.');return;}if(++tries<40)setTimeout(show,250);};
    show();
  }catch{}
})();
/* ---------- Stress test: the decision engine's result on an open decision ---------- */
(function(){
'use strict';
const runs={};
const LEVEL={critical:'Critical',important:'Important',minor:'Worth knowing'};
const SOURCE={decision:'You wrote',company:'Company page',rule:'Your rule',outside:'Outside change',past:'Past decision',note:'Your notes'};
function savedSpots(d){return (Array.isArray(d.blind_spots)?d.blind_spots:[]).filter(b=>b&&typeof b==='object'&&b.title);}
function spot(b){const what=b.what||b.description||'',ev=Array.isArray(b.evidence)?b.evidence:[];
 return `<li class="stress-spot stress-${b.severity==='critical'?'critical':'other'}"><p class="stress-level">${LEVEL[b.severity]||'Worth knowing'}${b.alreadyKnown?' · you already noted this':''}</p><h4>${esc(b.title)}</h4><p>${esc(what)}</p>${b.check?`<p class="small"><strong>Check this week:</strong> ${esc(b.check)}</p>`:''}${ev.length?`<details class="stress-why"><summary>What this rests on</summary><ul>${ev.map(e=>`<li><span>${esc(SOURCE[e.source]||'Source')}${e.date?' · '+esc(dateText(e.date)):''}</span>${esc(e.text)}</li>`).join('')}</ul></details>`:'<p class="small muted">An outside view. No saved fact supports it yet.</p>'}</li>`;}
function spots(items){return items.length?`<ul class="stress-list">${items.map(spot).join('')}</ul>`:'';}
function missing(items){return items&&items.length?`<h3>What we don’t know yet</h3><ul class="stress-missing">${items.map(m=>`<li><strong>${esc(m.what)}</strong>${m.changes?' '+esc(m.changes):''}${m.getIt?`<br><span class="small muted">How to find out: ${esc(m.getIt)}</span>`:''}</li>`).join('')}</ul>`:'';}
function causes(items){const side=(l,x)=>x.length?`<br><span class="small muted">${l}: ${esc(x.join(' · '))}</span>`:'';return items&&items.length?`<details class="disclosure"><summary>Other ways to explain it</summary><div class="inside"><ul class="stress-missing">${items.map(c=>`<li><strong>${esc(c.cause)}</strong>${side('For',c.for)}${side('Against',c.against)}${c.tell?`<br><span class="small muted">You would see: ${esc(c.tell)}</span>`:''}</li>`).join('')}</ul></div></details>`:'';}
function resultView(d,r){const v=r.verdict,k=r.checks,critical=r.blindSpots.filter(b=>b.severity==='critical').length;
 if(r.status==='need_more')return `<h2>Not enough to judge this yet.</h2><p>We’d be guessing, so there is no answer here. These would change that.</p>${missing(r.missing)}<div class="draft-actions">${button('Run again','stress-run',d.id,'primary')}</div>`;
 return `<h2>${esc(v.call)}</h2><p>${esc(v.why)}</p><p class="draft-basis">Confidence: ${esc(v.confidence)}. The choice is still yours; nothing has been selected.</p>
 <dl class="draft-frame"><div><dt>The real question</dt><dd>${esc(r.frame.question)}</dd></div>${v.cause?`<div><dt>Likely behind it</dt><dd>${esc(v.cause)}</dd></div>`:''}${v.notThis?`<div><dt>Avoid</dt><dd>${esc(v.notThis)}</dd></div>`:''}<div><dt>Would change this</dt><dd>${esc(v.wouldChange)}</dd></div><div><dt>Do first</dt><dd>${esc(v.firstStep)}</dd></div></dl>
 <h3>${critical?(critical===1?'One critical blind spot':critical+' critical blind spots'):'No critical blind spot found'}</h3>${spots(r.blindSpots)||'<p>Nothing here that you had not already covered.</p>'}
 ${(v.knockOn||[]).length?`<h3>What this sets off</h3><ul class="stress-missing">${v.knockOn.map(k=>`<li>${esc(k.then)}${k.watch?`<br><span class="small muted">Watch for: ${esc(k.watch)}</span>`:''}</li>`).join('')}</ul>`:''}
 ${missing(r.missing)}
 ${causes(r.causes)}
 <details class="disclosure"><summary>How this was reached</summary><div class="inside"><dl class="draft-frame">${[['From outside',r.views.outside],['From inside',r.views.inside],['The case against',r.views.against]].filter(x=>x[1]).map(([k,t])=>`<div><dt>${k}</dt><dd>${esc(t)}</dd></div>`).join('')}${v.disagreement?`<div><dt>What settled it</dt><dd>${esc(v.disagreement)}</dd></div>`:''}</dl><p>Treated as: ${esc(r.frame.label)}. Used ${k.factsUsed} of ${k.factsKnown} saved facts.${k.findingsRemoved?` Removed ${k.findingsRemoved} finding${k.findingsRemoved===1?'':'s'} that did not pass our checks.`:''}</p>${r.leftOut.length?`<h4>Left out on purpose</h4><ul>${r.leftOut.map(l=>`<li>${esc(l.text)} <span class="muted">${esc(l.why)}</span></li>`).join('')}</ul>`:''}</div></details>
 <div class="draft-actions">${!support(d).learning?button('Add the first step to my plan','stress-plan',d.id,'primary'):''}${button('Run again','stress-run',d.id)}</div>`;}
function panel(d){if(!d)return '';const st=runs[d.id],old=savedSpots(d),wrap=(b,x='')=>`<section class="draft-panel stress-panel" ${x}><p class="draft-label">Stress test</p>${b}</section>`;
 if(d.status!=='open')return old.length?wrap(`<h2>Blind spots found before you decided</h2>${spots(old)}`):'';
 if(st?.status==='loading')return wrap('<p class="draft-wait">Reading it from outside, from inside and from the other side. This can take a minute or two.</p>','aria-live="polite"');
 if(st?.status==='error')return wrap(`<p>${esc(st.error)}</p>${button('Try again','stress-run',d.id,'small')}`,'role="alert"');
 if(st?.status==='ready')return wrap(resultView(d,st.result)+(st.result.status!=='need_more'&&!st.saved?'<p class="form-help">These blind spots could not be saved to the decision.</p>':''));
 if(old.length)return wrap(`<h2>Blind spots from the last run</h2>${spots(old)}<div class="draft-actions">${button('Run again','stress-run',d.id)}</div>`);
 return `<section class="draft-panel draft-quiet stress-panel"><p>See what you might be missing before you commit.</p>${button('Stress-test this decision','stress-run',d.id,'primary')}</section>`;}
async function start(d){if(runs[d.id]?.status==='loading')return;runs[d.id]={status:'loading'};render();
 try{const r=await request('/api/decisions/'+d.id+'/stress-test','POST',{});runs[d.id]={status:'ready',result:r.result,saved:r.saved};
  // The saved record has a new version now. Refresh so the next edit does not read as a conflict.
  if(r.saved)await load().catch(()=>{});}
 catch(e){runs[d.id]={status:'error',error:e?.message||'The stress test could not finish. Try again in a minute.'};}
 if(ui.view==='decisions'&&ui.id===d.id&&!dialog.open)render();}
async function plan(d){const r=runs[d.id]?.result,s=support(d);if(!r?.verdict||s.learning)return;
 s.learning={question:'Is this the right call? '+r.verdict.call,check:r.verdict.firstStep,trigger:r.verdict.wouldChange,date:''};await saveLocal();render();toast('Added to your next useful check.');}
document.addEventListener('click',e=>{const b=e.target.closest('[data-action]');if(!b)return;const a=b.dataset.action;if(a!=='stress-run'&&a!=='stress-plan')return;const d=decision(b.dataset.id);if(!d)return;
 if(a==='stress-run')start(d);else run(()=>plan(d));});
window.VantageStress=Object.freeze({panel});
})();
