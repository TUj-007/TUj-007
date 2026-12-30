# Profile card cleanup design

## Intent

Reduce visual clutter in the generated profile by removing section eyebrows,
unneeded badge pills, excess header spacing, and the colored top bar on project
cards without removing the hero identity chips.

## Scope

- Remove eyebrow configuration and rendering for profile sections.
- Remove section badge text and its pill styling.
- Keep the three hero identity chips.
- Tighten layouts affected by removing eyebrow and badge content.
- Remove the rectangular gradient bar at the top of each project card.
- Update validation to enforce the cleaned-up configuration and rendered output.

Generated README and SVG assets remain build outputs; rebuild them rather than
editing them by hand.

## Non-goals and constraints

- Do not change profile claims, links, project privacy behavior, themes, or data.
- Preserve existing card dimensions and responsive README layout unless a
  directly dependent layout adjustment is needed.
- Keep all generated assets valid and within existing validation budgets.

## Approaches

1. Keep badge labels as plain text, remove their pill backgrounds, and remove
   eyebrows. This preserves badge information but leaves the header text.
2. Remove section badge text and pill backgrounds, remove eyebrows, and keep the
   hero identity chips. This was selected to reduce clutter and remove labels
   the user considers unnecessary.

## Implementation choices

Remove eyebrow fields from `profile.json` and their rendered headings. Remove
section badges rather than converting them to plain text. Adjust directly
related heading spacing and update `scripts/validate.mjs` to assert the intended
config and generated output. Remove the project-card top gradient rectangle and
its now-unused gradient definition.
