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

## Releases

**Never release or deploy without explicit human confirmation.** Merging the release-please PR (`chore(main): release overtimer x.y.z`) publishes a GitHub release and deploys production, so agents must not merge it on their own. An instruction such as "merge all PRs" does not cover it.

Before asking for that confirmation, check every changed UI in a real browser, at desktop and phone width, against a production build with realistic data, and report what you saw.

## Screenshots in pull requests

A pull request that changes the UI shows before and after screenshots in its description. Once the change is committed and the pull request exists, run `npm run screenshots -- <PR number>`. Don't write one-off screenshot scripts.

The script builds the merge base and `HEAD`, takes both pages at phone and desktop width with fixed sample data (never real user data: the repository is public), reports overflow and console errors, adds the changed images to the `pr-screenshots` branch and updates the pull request description. Never delete or rewrite that branch, because pull requests link to it. If a new page or state matters for the change, add it to the script.
