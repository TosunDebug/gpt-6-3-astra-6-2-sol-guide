# [Project name]

Only facts an agent cannot work out from the code. Delete lines that do not apply.

## Commands
- Run: `[command]`
- Targeted test: `[command for one file or module]`
- Full check, before delivery only: `[command]`

## Project facts
- [Where the source of truth lives, e.g. schema, API contract, design tokens]
- [Generated or vendored paths that must not be edited]
- [Environment quirk: port, shell, service that must be running]

## Boundaries
- Ask before: [deploy, database migration, sending messages, deleting data, new dependency]
- Never: [read or print secrets in `.env`; other hard limits]
- The user's latest message overrides this file and any skill.

## Sub-agents
- Default: do the work yourself. No sub-agent for a small or sequential task.
- Spawn `explorer` when the question needs searching many files or several independent areas.
- Spawn `implementer` only for a unit with its own file scope and check. One writer per file.
- Spawn `reviewer` once after a change touching [auth, money, data, public API].
- Give each sub-agent: goal, file scope, what not to touch, check to run, report format.
- A sub-agent report is a claim. Read the diff and rerun the check yourself.

## Done means
- Every requested item is delivered or listed as not done, with the reason.
- The targeted check ran after the last edit. Show the command and result.
- Anything not run is reported as NOT_RUN.
