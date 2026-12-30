# Profile Card Cleanup Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove section eyebrows, section badge pills/text, excess heading space, and the project-card top bar while preserving hero identity chips.

**Architecture:** Keep `profile.json` as the source for rendered content. Update shared and static SVG renderers to remove the targeted UI, then make `validate.mjs` enforce the clean configuration and generated output; regenerate committed assets and README from the normal build.

**Tech Stack:** Node.js 20+, ES modules, generated SVG assets, `npm run build`, `npm run validate`.

**Spec:** `docs/superpowers/specs/2026-12-30-profile-card-cleanup-design.md`

## Global Constraints

- Preserve profile claims, links, project privacy behavior, themes, and data.
- Keep the three hero identity chips.
- Preserve existing card dimensions and responsive README layout unless a directly dependent layout adjustment is needed.
- Rebuild generated README and SVG assets rather than hand-editing them.
- Keep generated assets valid and within existing validation budgets.

## Review Focus

- Section eyebrow or badge config must not remain in generated content; Task 1 checks config and rendered SVGs.
- Hero identity labels must remain after section-pill removal; Task 1 checks all three labels in both hero assets.
- Project titles and privacy/link behavior must remain intact after removing the top bar; Task 1 retains the existing project checks and adds a top-bar assertion.
- Header spacing must remain inside existing card dimensions and keep content visible; Task 1 runs the full build and validator.
- Generated README references must stay synchronized with regenerated SVGs; Task 1 runs validation, including asset hashes and README ordering.

---

### Task 1: Remove section clutter and validate regenerated profile

**Files:**
- Modify: `profile.json`
- Modify: `scripts/render/static.mjs`
- Modify: `scripts/render/live.mjs`
- Modify: `scripts/render/svg.mjs`
- Modify: `scripts/validate.mjs`
- Regenerate: `README.md` and the generated `assets/*.svg`
- Include: `docs/superpowers/specs/2026-12-30-profile-card-cleanup-design.md`
- Include: `docs/superpowers/plans/2026-12-30-profile-card-cleanup.md`

**Interfaces:**
- `sectionHeading` in `scripts/render/svg.mjs` is shared by live sections and will retain its existing title, theme, x, and y inputs; it will no longer render `eyebrow` or `badge`.
- `profile.json` remains the renderer input; remove section `eyebrow` fields, section `badge` fields, and the stack subtitle used only for the count pill.

- [ ] **Step 1: Add focused validation checks**

Update `scripts/validate.mjs` to fail when any profile section retains `eyebrow`, `badge`, or the stack `subtitle` field; verify section SVGs do not show those removed labels; verify all three hero identity labels remain; and verify project SVGs do not contain the top gradient bar.

- [ ] **Step 2: Run validation and confirm the new checks fail**

Run: `npm run validate`
Expected: FAIL on the newly added cleanup checks against the current profile and generated assets.

- [ ] **Step 3: Remove unused section content and update SVG rendering**

Remove `eyebrow` fields from section objects and the badge/subtitle fields from `profile.json`. Update `sectionHeading` and static section headings to omit eyebrow/badge UI and reclaim its header space. Remove the stack subtitle pill. Remove the project top-bar rectangle and its now-unused line gradient from `projectSection`.

- [ ] **Step 4: Regenerate and verify**

Run: `npm run build:offline`
Expected: README and generated light/dark SVGs are rewritten from the updated source.

Run: `npm run validate`
Expected: all config, SVG, content, data, README, and privacy checks pass.

- [ ] **Step 5: Review the diff and commit only task files**

Inspect `git diff --check` and `git status --short`; confirm no unrelated files are included. Stage the source, docs, and regenerated outputs, then commit with message `Clean up profile section cards`.
