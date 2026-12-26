// Keep fallback rules separate from imported constraints. A later migration
// can introduce an empty native column, so keep using the original store.
export function ruleStore(row: Record<string, unknown>) {
  const facts = row.business_facts
  if (facts != null && (typeof facts !== 'object' || Array.isArray(facts))) return null
  const data = (facts ?? {}) as Record<string, unknown>
  const fallback = 'workspace_rules' in data || !('decision_rules' in row)
  if (fallback && !('business_facts' in row)) return null
  const rules = fallback ? data.workspace_rules : row.decision_rules
  if (rules != null && !Array.isArray(rules)) return null
  return {
    rules: rules ?? [],
    patch: (next: unknown[]) => fallback
      ? { business_facts: { ...data, workspace_rules: next } }
      : { decision_rules: next },
  }
}
