# AGENTS.md — rapid-feedback

Settled facts for agents working in this repo. Feature/install docs live in [README.md](README.md); this file covers what agents keep having to re-derive.

## What is what

- `rapid-feedback.user.js` (repo root) is the shipped Tampermonkey userscript and the single source of truth. The `oxalpha-redesign/`, `luna-redesign/`, and `deepseek-redesign/` one-shot experiments were deleted (#11, #39); their comparisons remain in `.scratch/comparison-oxalpha.md`, `.scratch/comparison.md`, and `.scratch/comparison-deepseek.md`.
- `test/` holds the dev-only Puppeteer harness. `test/run-all.js` discovers every suite matching `test/run*.js` by filename, numeric order (`test/run.js`, `test/run2.js` and up; no `run1.js` — never hardcode the count here, it drifts). Run from the repo root with `npm --prefix test install && npm --prefix test test` (or a `(cd test && npm test)` subshell) — a bare `cd test` can outlive its command, chained in the same call or persisted across calls in runtimes with persistent shells, leaving later git commands inside `test/` with broken repo-root pathspecs (#45); override the browser with `RAPID_FEEDBACK_BROWSER` (`chrome`/`firefox`) or a specific binary with `RAPID_FEEDBACK_EXECUTABLE` (`RAPID_FEEDBACK_CHROME` still works as a last-resort Chrome alias) (`test/common.js`). Tests introspect the closed shadow roots, so the harness force-opens them (`test/common.js`).
- Pattern contracts (placement, focus parking, Escape ladder, transactional commit, picking, FAB machine, data envelope) live in `docs/patterns.md` — update the owning section in the same commit as any behavior change there.
- `.scratch/` is per-agent working space (notes, plans, repro pages). Untracked files anywhere — including `test/repro-h1.js` — may be another agent's in-flight work: read-only until claimed.

## Worktree discipline

- The worktree is shared and often carries another agent's uncommitted WIP. Never write, stash, or reset files you do not own; commit only your own paths, and check `git diff --stat` per file before committing. Which paths are dirty changes as lanes start and stop — always run `git status` first and treat its output as current, not any dated inventory in this file.
- Analyze committed state, not the worktree: `git show HEAD:rapid-feedback.user.js`. A red test run may reflect foreign WIP, not HEAD — establish whether HEAD is green before blaming your change (see issues #1/#22 for a past incident).

## Conventions

- Tickets: `gh -R JavaGT/rapid-feedback`, titles prefixed `[wave YYYY-MM-DD]`. Every material finding (strong, speculative, or evaluate-only) gets an issue; never close a ticket just because a report exists — close on reconciled evidence.
- Decision memos and converged goals live in `.scratch/converged-goal.md`. (The superseded `.scratch/rapid-feedback-v5/` archive was deleted when wave-2026-09-10 landed; `docs/patterns.md` is the architecture map now.)
- Pain journal: when friction costs you time, append one line to `~/.config/opencode/pain-journals/rapid-feedback.md` (`date | area | one line`) without stopping task work.
- Mine the journal before planning: repetition weight = priority signal.
- `rg` skips dot-dirs by default: when verifying references that may live in `.scratch/`, pass `--hidden` — a silent near-miss once shipped a wrong BREAKS claim (2026-09-13).
