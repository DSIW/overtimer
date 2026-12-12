## Agent skills

### Issue tracker

Issues are tracked in GitHub Issues for DSIW/overtimer via the `gh` CLI; external PRs are also pulled into the triage queue as a request surface. See `docs/agents/issue-tracker.md`.

### Triage labels

Default label vocabulary (needs-triage, needs-info, ready-for-agent, ready-for-human, wontfix) — `wontfix` already matches your existing repo label. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context layout: `CONTEXT.md` + `docs/adr/` at the repo root. See `docs/agents/domain.md`.

## Allium spec

The behaviour of the app is specified in `specs/overtimer.allium`. Spec and code must always stay in sync: every change that adds, removes or alters behaviour (rules, entities, surfaces, statistics, validation) updates the spec in the same PR.

- **Change the spec first.** Use the `allium:tend` agent (or `allium:elicit` for new features) to update the spec, then implement against it. Do not hand-edit the spec without running `allium check specs/overtimer.allium`.
- **Derive tests from the spec.** Use `allium:propagate` to generate or check tests against the spec's obligations.
- **Verify alignment before finishing.** Run `allium:weed` to find spec/code drift for the changed area and resolve every divergence (change the code or the spec, or record an `open question`). Behaviour the spec can't express yet belongs in an `open question`, not silently in the code.
- **Reverse direction.** When code changes without a spec update (e.g. a bug fix that alters behaviour), update the spec with `allium:distill`/`allium:tend` before merging.
- CI runs `allium check` and `allium analyse` on spec changes (`.github/workflows/allium.yml`); errors fail the build.

Pure refactors, dependency bumps and styling changes that do not alter behaviour don't need a spec change.
