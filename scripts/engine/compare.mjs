// Blind comparison. Same model, same decisions, different systems. People score answers without knowing the source.
//   node --experimental-strip-types scripts/engine/compare.mjs run [--out DIR] [--runs 1] [--case ID] [--add NAME=answers.json]
//   node --experimental-strip-types scripts/engine/compare.mjs score --out DIR
// Needs ANTHROPIC_API_KEY. --add brings in answers from another product, as {"case-id": "answer text"}.
// Fill in the `score` column (1 to 10) of sheet.csv, leave key.json closed until everyone is done, then run `score`.
import fs from 'node:fs';
import path from 'node:path';
import { buildFacts, stressTest, optionsText, framePrompt, frameSchema } from '../../src/lib/decisions/engine.ts';
import { decisionSettings, completeText, SONNET_MODEL } from '../../src/lib/ai/model.ts';
import all from './cases.mjs';

const [mode, ...rest] = process.argv.slice(2);
const arg = (n, d) => { const i = rest.indexOf('--' + n); return i < 0 ? d : rest[i + 1]; };
const out = arg('out', '/tmp/vantage-compare');
const q = (v) => `"${String(v).replace(/"/g, '""')}"`;
function parseCsv(t) { const rows = [[]]; let c = '', inq = false; for (let i = 0; i < t.length; i++) { const ch = t[i];
  if (inq) { if (ch === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else inq = false; } else c += ch; }
  else if (ch === '"') inq = true; else if (ch === ',') { rows.at(-1).push(c); c = ''; } else if (ch === '\n') { rows.at(-1).push(c); c = ''; rows.push([]); } else if (ch !== '\r') c += ch; }
  if (c || rows.at(-1).length) rows.at(-1).push(c); return rows.filter((r) => r.length > 1); }

if (mode === 'run' || mode === 'diagnose') {
  const { default: Anthropic } = await import('@anthropic-ai/sdk');
  const CLAUDE_MODEL = process.env.ANTHROPIC_MODEL || SONNET_MODEL;
  const { reserveProviderCall, recordProviderUsage } = await import('../../src/lib/ai/provider-budget.ts');
  if (!process.env.PROVIDER_BUDGET_FILE) throw new Error('Set PROVIDER_BUDGET_FILE with a finite call limit before comparing.');
  const budget = JSON.parse(fs.readFileSync(process.env.PROVIDER_BUDGET_FILE, 'utf8'));
  if (!Number.isSafeInteger(budget.limit) || budget.limit < 1 || !Array.isArray(budget.calls)) throw new Error('Invalid call budget');
  const client = new Anthropic({maxRetries:0, timeout:90000});
  async function send(prompt, maxTokens, json = false) {
    const settings = decisionSettings(CLAUDE_MODEL, maxTokens);
    const slot = reserveProviderCall(json ? 'engine' : 'plain', CLAUDE_MODEL, {inputBytes:Buffer.byteLength(prompt), maxTokens:settings.max_tokens});
    const r = await client.messages.create({model:CLAUDE_MODEL, ...settings, messages:[{role:'user',content:prompt}]});
    recordProviderUsage(slot, r.usage, r.model);
    const text = completeText(r);
    return json ? JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}')+1)) : text;
  }
  if (mode === 'diagnose') {
    // One capped request per selected case. No verdict or comparison score.
    const selected = all.filter(c => arg('case')?.split(',').includes(c.id));
    if (!selected.length) throw new Error('Specify test cases using --case');
    for (const c of selected) {
      const frame = frameSchema.parse(await send(framePrompt(c.input,buildFacts(c.input)),2500,true));
      console.log(c.id, frame.problem, 'expected', c.expect.problem);
      if (frame.problem !== c.expect.problem) process.exitCode = 1;
    }
  } else {
  const plain = (c, outside) => {
    const {decision} = c.input;
    const facts = buildFacts(c.input).filter(f => !outside || f.publicInfo);
    const choices = outside ? '' : optionsText(c.input);
    return send(['You are a senior business adviser. Give one clear recommendation, reasons, risks, and the first step.',
      decision.title, decision.goal, choices, ...facts.map(f=>f.text)].filter(Boolean).join('\n'), 1500);
  };
  const show = (r) => r.verdict ? [r.verdict.call, 'Why: ' + r.verdict.why, r.verdict.notThis && 'Avoid: ' + r.verdict.notThis, ...r.blindSpots.map((b) => `Risk: ${b.title}. ${b.what}`), 'First: ' + r.verdict.firstStep, 'Would change this: ' + r.verdict.wouldChange].filter(Boolean).join('\n') : 'Not enough to judge yet. Missing: ' + r.missing.map((m) => m.what).join('; ');
  const systems = {
    'plain-full': (c) => plain(c, false),
    'plain-outside': (c) => plain(c, true),
    vantage: async (c) => { const r = await stressTest(c.input, (p, m) => send(p, m, true)); notes.push({ case: c.id, problem: r.frame.problem, expected: c.expect.problem, status: r.status, ...r.checks }); return show(r); },
  };
  const notes = [], key = {}, rows = [['id', 'case', 'decision', 'look for', 'answer', 'score', 'comment'].map(q).join(',')];
  for (let i = 0; i < rest.length; i++) if (rest[i] === '--add') { const [n, f] = rest[i + 1].split('='); const a = JSON.parse(fs.readFileSync(f, 'utf8')); systems[n] = async (c) => a[c.id] ?? null; }
  let n = 0, failed = 0, incomplete = 0;
  for (const c of all.filter((x) => !arg('case') || arg('case').split(',').includes(x.id))) for (let run = 0; run < Number(arg('runs', 1)); run++) {
    const got = await Promise.all(Object.entries(systems).map(async ([name, f]) => { try { return [name, await f(c)]; } catch (e) { failed++; console.error(c.id, name, e.name, e.status ?? e.cause?.code ?? (e.message?.startsWith('Incomplete model response') ? e.message : 'no result')); return [name, null]; } }));
    if (got.some(([,answer]) => !answer)) {
      console.error(c.id, 'Incomplete group excluded from scoring');
      incomplete++;
      continue;
    }
    const mixed = got.filter(([, a]) => a).map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    for (const [name, answer] of mixed) { const id = 'A' + ++n; key[id] = { system: name, case: c.id }; rows.push([id, c.id, c.input.decision.title, c.expect.mustSee, answer, '', ''].map(q).join(',')); }
    console.log(c.id, 'done');
  }
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'sheet.csv'), rows.join('\n')); fs.writeFileSync(path.join(out, 'key.json'), JSON.stringify(key, null, 1)); fs.writeFileSync(path.join(out, 'engine-notes.json'), JSON.stringify({ model: CLAUDE_MODEL, notes }, null, 1));
  if (failed || incomplete || !n) process.exitCode = 1;
  console.log(`${n} answers in ${out}. ${failed} systems failed. ${incomplete} groups excluded.`);
  }
} else if (mode === 'score') {
  const key = JSON.parse(fs.readFileSync(path.join(out, 'key.json'), 'utf8')), [head, ...rows] = parseCsv(fs.readFileSync(path.join(out, 'sheet.csv'), 'utf8')), at = head.indexOf('score'), by = {}, per = {};
  const ids = new Set(rows.map(r=>r[0]));
  if (!rows.length || ids.size !== rows.length || ids.size !== Object.keys(key).length ||
    rows.some(r => key[r[0]]?.case !== r[1] || !r[at] || !(Number(r[at]) >= 1 && Number(r[at]) <= 10))) {
    throw new Error('Complete every score for the original matched groups before comparing');
  }
  for (const r of rows) { const s = Number(r[at]); if (!r[at] || !(s >= 1 && s <= 10)) continue; const k = key[r[0]]; (by[k.system] ??= []).push(s); ((per[k.case] ??= {})[k.system] ??= []).push(s); }
  const avg = (a) => a?.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length * 10) / 10 : null;
  console.table(Object.fromEntries(Object.entries(by).map(([k, v]) => [k, { average: avg(v), answers: v.length }])));
  // Context lift: does knowing the company help or hurt? Negative means the extra information made the answer worse.
  console.table(Object.fromEntries(Object.entries(per).map(([c, s]) => { const f = (k) => avg(s[k]), d = (a, b) => a == null || b == null ? null : Math.round((a - b) * 10) / 10; return [c, { ...Object.fromEntries(Object.keys(by).map((k) => [k, f(k)])), 'context lift (plain)': d(f('plain-full'), f('plain-outside')), 'engine lift': d(f('vantage'), f('plain-full')) }]; })));
} else { console.log('Use "run", "diagnose" or "score".'); process.exitCode = 1; }
