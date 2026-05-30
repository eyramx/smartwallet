import type { Category } from "@/lib/TransactionService";

export type RuleMatchMode = "contains" | "starts_with" | "equals";

export interface CategoryRuleRow {
  match_text: string;
  match_mode: RuleMatchMode;
  category_id: string;
  priority: number;
  is_active: boolean;
}

function matches(description: string, rule: CategoryRuleRow): boolean {
  if (!rule.is_active) return false;
  const d = description.trim().toLowerCase();
  const m = rule.match_text.trim().toLowerCase();
  if (!m) return false;
  switch (rule.match_mode) {
    case "equals":
      return d === m;
    case "starts_with":
      return d.startsWith(m);
    case "contains":
    default:
      return d.includes(m);
  }
}

/** Highest priority first; first matching rule wins. */
export function resolveCategoryFromRules(
  description: string,
  rules: CategoryRuleRow[],
  categories: Pick<Category, "id">[],
): string | null {
  const allowed = new Set(categories.map((c) => c.id));
  const sorted = [...rules].sort((a, b) => b.priority - a.priority);
  for (const r of sorted) {
    if (!allowed.has(r.category_id)) continue;
    if (matches(description, r)) return r.category_id;
  }
  return null;
}
