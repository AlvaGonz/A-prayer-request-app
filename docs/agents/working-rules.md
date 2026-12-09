# Working Rules

How an agent should work in this repository. `AGENTS.md` points here so the rules survive without loading on every turn.

## Delivering work

- **When asked to apply a skill, deliver the applied change, not an audit report.** Reviews are evidence for the change, never the deliverable.
  Why: a review leaves the product unchanged.
  <!-- 2026-12-09: "I didnt ask for a review I asked you to animate and apply the regarding skills" -->

- **In an unsupervised or autoaccepted run, proceed through implementation, merge and deploy without approval stops, and report at the end.** Stop only for a genuine blocker or a destructive action nobody authorized.
  Why: approval stops stall work nobody is watching.
  <!-- 2026-12-09: "all autoaccepted" · "as I wont be supervising for a while" -->

## Subagents

- **A subagent that has not reported for ~15 minutes gets checked, not silently waited on.** Inspect its worktree or output file and report what it found. Do not take over its work unless it has clearly failed.
  Why: silent waiting burns the session; the owner asked to just check at 15 minutes.
  <!-- 2026-12-09: "check on the subagents, seem to be stuck" (twice) -->

- **Delegate mechanical or parallel minor work to subagents on `freellmapi/auto`.** Keep design judgment, consolidation and final verification in the main agent.
  Why: cost and parallelism, without handing taste to a weaker model.
  <!-- 2026-12-09: "Delegate every minor task to subagents with freellmapi" · scope confirmed as mechanical only -->

- **Split cross-discipline reviews by domain into isolated subagents, then consolidate in the main agent.**
  Why: each domain gets an independent read, and one owner reconciles the conflicts.
  <!-- 2026-12-09: "use all the @better-* skills in subagents that you take charge to divide the work" -->

## Verification and evidence

- **After UI changes, run `verify-prayer-board`.** Fix defects through the documented spec → tickets → implementation workflow.
  Why: verification is the quality gate; the workflow keeps every fix traceable.
  <!-- 2026-12-09: "run @verify-prayer-board, if you find anything that needs fixing you are allowed to fix it based on documentation gated with the workflow" -->

- **Cite documented evidence for decisions.** When context is missing, research (official docs, source, measurements) instead of guessing.
  Why: undocumented guesses produced the wrong assumptions earlier in the project.
  <!-- 2026-12-09: "base your decisions on documentation proof only, if you need extra context you are allowed to do more @research" -->

- **Read the proof before the picture.** For verification, read `wall-proof.json` and the ARIA snapshot first; open at most one screenshot per check.

## Context and sessions

- **One fresh session per ticket** for long specs. The spec and tickets are the durable memory; a single mega-session exhausts context and degrades decisions.

## Shell

- **PowerShell treats native stderr as an error.** Set `$PSNativeCommandUseErrorActionPreference = $false` in your PowerShell profile so successful `git`, `npm` and `gh` commands do not print `RemoteException` walls. This machine had no profile file as of 2026-12-09, so it is a documented preference, not a configured setting.
