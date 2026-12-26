// Check explicit metric claims in short clauses. Ambiguous prose is not proof
// of correctness. The scenario is the server calculation, never model output.
export function metricErrors(text, scenario) {
  if (!scenario?.available) return [];
  const errors = [];
  for (const clause of text.split(/[!?;\n]+|\.(?!\d)|\b(?:while|whereas|but|although)\b/i)) {
    const labels = [...clause.matchAll(/\b(revenue|contribution|profit)\b/gi)];
    if (labels.length !== 1) continue;
    const label = labels[0][0].toLowerCase();
    const annual = /\b(annual\w*|year\w*)\b/i.test(clause);
    const metric = label === 'revenue' ? annual ? {current:scenario.annualCurrent,proposed:scenario.annualProposed} : scenario
      : label === 'contribution' && !annual ? scenario.contribution : null;
    const figures = [...clause.matchAll(/([-−])?[$€£₺]?(\d+(?:,\d{3})*(?:\.\d+)?)([km]\b)?/gi)];
    for (const m of figures) {
      const before = clause.slice(0,m.index);
      const after = clause.slice(m.index+m[0].length);
      const value = (m[1] ? -1 : 1)*Number(m[2].replace(/,/g,''))*(m[3] ? m[3].toLowerCase()==='k'?1000:1e6 : 1);
      if (/^\s*(?:%|percent|months?|years?|weeks?|days?)\b/i.test(after) || after.trimStart().startsWith('%')) continue;
      if (/^\s*(?:paying )?customers?\b/i.test(after)) {
        if (/\b(match|maintain|preserve|break[- ]?even|need|requires?)\b/i.test(clause)) {
          const target = label === 'revenue' ? scenario.breakEvenCustomers : label === 'contribution' ? scenario.contribution?.requiredCustomers : null;
          if (target !== value) errors.push(label+' customer target');
        }
        continue;
      }
      if (m.index < labels[0].index || !/^(?:\s|:|,|$|\.)/.test(after)) continue;
      const words = before.slice(labels[0].index+label.length);
      if (!/^(?:[\s:,]|is |was |would |be |will |now |at |stays |remains |from |to |falls |rises |drops |changes |goes |[\d,.$€£₺])+$/i.test(words) && words.trim()) continue;
      const allowed = !metric ? [] : /\b(stays|remains)\b/i.test(words) && metric.current !== metric.proposed ? []
        : /\bto\s*$/i.test(words) ? [metric.proposed] : /\bfrom\s*$/i.test(words) ? [metric.current] : [metric.current,metric.proposed];
      if (!allowed.includes(value)) errors.push(label+' amount');
    }
  }
  return [...new Set(errors)];
}
