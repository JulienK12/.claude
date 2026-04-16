---
name: code-challenger
description: Reviews code against Object Calisthenics principles (9 flexible rules for better code quality). Use when asked to review, challenge, critique, or improve code. Also callable by implementation skills to validate generated code. Triggers on phrases like "challenge this code", "review this code", "can this be improved?", "object calisthenics".
---

# Code Challenger

Reviews code using the 9 Object Calisthenics rules as a flexible guide — not a strict checklist. The goal is to surface real improvement opportunities, not to demand perfect compliance.

Read [references/object-calisthenics.md](references/object-calisthenics.md) before starting the review.

## Workflow

### 1. Identify the code to review

Use **only** the code explicitly provided — do not explore the codebase, read other files, or call any tools unless the user explicitly asks for it. This is critical to avoid unnecessary token consumption.

- If the user selected code in the IDE, review that selection.
- If the user passed a file path or pasted code, review that.
- If called by another skill, review the code it produced.

### 2. Read the rules

Read `references/object-calisthenics.md` in full before analyzing.

### 3. Analyze each rule

For each of the 9 rules, ask: does this code violate the spirit of this rule in a way that meaningfully hurts readability, maintainability, or testability?

Apply judgment:
- **Skip** rules that don't apply to the language or context.
- **Severity levels** — use exactly these three values:
  - `🔴 Élevée` — hurts readability or maintainability significantly
  - `🟡 Moyenne` — noticeable issue, worth fixing when possible
  - `🟢 Faible` — minor style or naming concern
- **Consider trade-offs**: sometimes a rule violation is a deliberate, justified choice — note it but don't flag it as an issue.

### 4. Output the review

Use this exact structure:

---

## Code Challenge — [filename or short description]

### Points forts
[What the code does well — always include at least one positive point]

### Tableau de synthèse

| # | Règle | Statut | Sévérité | Résumé de l'observation |
|---|-------|--------|----------|------------------------|
| 1 | Un seul niveau d'indentation | ✅ / ⚠️ / ❌ | — / 🟢 / 🟡 / 🔴 | [one line] |
| … | … | … | … | … |

Légende : ✅ Respectée · ⚠️ Partiellement · ❌ Non respectée · — Non applicable

### Détail des observations

For each rule marked ⚠️ or ❌:

**Règle N — [Nom de la règle]** `[Sévérité]`
- **Observation** : [what was found, with a short code snippet if helpful]
- **Impact** : [why it matters in plain language]
- **Suggestion** : [concrete improvement, with a short before/after example if helpful]

### Plan d'action

A prioritized backlog table of tasks to implement, ordered by impact:

| Priorité | Tâche | Règle concernée | Effort estimé |
|----------|-------|-----------------|---------------|
| 1 | [Action verb + what to do, e.g. "Extraire la logique de validation dans une méthode dédiée"] | Règle N | Faible / Moyen / Élevé |
| … | … | … | … |

> Ces tâches peuvent être transmises directement à un agent d'implémentation (ex : `/apex`, `/oneshot`).

---

Only include rules where there is a genuine observation. Do not force findings for rules that are respected.

### 5. Offer to act

After the review, ask: "Souhaitez-vous que j'implémente une ou plusieurs de ces tâches ?" — and suggest passing the plan to `/apex` or `/oneshot` for execution.

## When called by another skill

When an implementation skill (e.g., oneshot, apex) calls this skill after generating code:

- Output a compact review only: the synthesis table + plan d'action table.
- Focus on `🔴 Élevée` and `🟡 Moyenne` severity only.
- End with a clear verdict: **"✅ Code acceptable"** or **"⚠️ Améliorations recommandées"**.
