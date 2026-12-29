# GPT-6.3 Astra as lead, GPT-6.2 Sol as worker: the guide

[Türkçe](GUIDE.tr.md) · [README](README.md)

Checked on 2026-12-26 against Codex 0.180.0. Labels used below:

- **Official**: stated in OpenAI documentation or visible in Codex source. A link follows.
- **Community**: an idea taken from a public repository.
- **Our suggestion**: our judgement. Not measured.

**The Astra plus Sol split is not an official recipe.** The official starting point is that sub-agents use the same model and effort as the parent, and that Sol suits everyday agents ([subagents]). Running Astra as lead with Sol workers is **Our suggestion**.

## 1. One-minute version

| Work | Who | Effort | Label |
|---|---|---|---|
| Understand the request, plan, decide, accept the result | Astra (main) | medium; high for hard design | Our suggestion |
| Small or sequential change | Astra alone, no sub-agent | medium | Our suggestion |
| Search many files, collect facts | Sol `explorer` | low | Our suggestion |
| Bounded change with its own files and check | Sol `implementer` | medium | Our suggestion |
| Fresh review of a risky diff | Sol `reviewer` | high | High for reviewer agents is Official ([subagents]) |
| Failure that spans several services | Astra (main) | high or xhigh | Official use case for Astra ([subagents], [codex-prompting]) |

Wherever this guide says `high` or `xhigh` for Astra, your plan may not offer it: the models page says that on Plus the Astra options in the ChatGPT app and web picker are Light and Medium ([models]). In the CLI, check `/model`.

Prices and limits, checked 2026-12-26 (they change often; this is the only place they appear here):

| | gpt-6.3-astra | gpt-6.2-sol | Source |
|---|---|---|---|
| API price per 1M tokens: input / cached / output | $8 / $0.40 / $40 | $2 / $0.10 / $10 | [astra], [sol] |
| Codex credits per 1M tokens | 200 / 10 / 1000 | 50 / 2.5 / 250 | [pricing] |
| Local messages per 5 hours, Plus (estimate) | 18-150 | 17-180 | [pricing] |
| Default / largest context in Codex | 272K / 872K | 500K / 872K | [catalog] |

API requests above 272K input tokens cost 2x on input and 1.5x on output ([astra], [sol]). A lower token price does not prove a cheaper task. Section 9 shows how to check.

## 2. When to open a sub-agent

The default is one agent. **Our suggestion.** Every sub-agent does its own model and tool work, so a run with sub-agents uses more tokens than a comparable single-agent run (**Official**, [subagents]). That counts against the same quota.

Do not open one when:

- the change is small, or you can name the file and line already;
- step 2 needs the result of step 1;
- two agents would write the same files;
- explaining the task takes as long as doing it;
- quota is low.

Open one when:

- several independent questions need reading many files;
- tests or logs would flood the main context ([subagents]);
- a unit of work has its own files and its own check;
- a risky diff deserves a reader who did not write it (**Community**, [obra/superpowers]).

Codex spawns sub-agents after a direct request or an instruction in `AGENTS.md` or a skill; `ultra` effort delegates on its own ([subagents]). The GPT-6 Astra guide notes that the model may delegate less often than you want and suggests saying when to do it ([gpt6-guide]). That observation is about an earlier Astra. The [starter AGENTS.md](starter/AGENTS.md) states the rule.

## 3. Setup

### 3.1 Version

Astra 6.3 needs Codex 0.177.0 or later; Sol 6.2 needs 0.166.0 ([catalog]). This guide was checked with 0.180.0 ([release]). Install or update as described in [cli], for example:

```bash
npm install -g @openai/codex
codex --version
```

Whether you see either model also depends on your plan and workspace ([models]).

### 3.2 Install without overwriting

**Our suggestion:** add the files next to your config. Do not replace it. Check first that the target files do not exist.

```bash
# macOS, Linux, Git Bash. Run in the folder of this repository.
H="${CODEX_HOME:-$HOME/.codex}"
mkdir -p "$H/agents" "$H/rules"
cp -n starter/config.toml   "$H/astra-sol.config.toml"
cp -n starter/agents/*.toml "$H/agents/"
cp -n starter/rules/default.rules "$H/rules/astra-sol.rules"
codex --profile astra-sol
```

```powershell
$H = if ($env:CODEX_HOME) { $env:CODEX_HOME } else { "$HOME\.codex" }
New-Item -ItemType Directory -Force "$H\agents", "$H\rules" | Out-Null
$copy = @{ 'starter\config.toml' = "$H\astra-sol.config.toml"; 'starter\rules\default.rules' = "$H\rules\astra-sol.rules" }
Get-ChildItem starter\agents\*.toml | ForEach-Object { $copy[$_.FullName] = "$H\agents\$($_.Name)" }
$copy.GetEnumerator() | ForEach-Object { if (Test-Path $_.Value) { "exists, merge by hand: $($_.Value)" } else { Copy-Item $_.Key $_.Value } }
codex --profile astra-sol
```

- A profile file is layered on top of `config.toml` only when you pass `--profile` ([config-adv]). Without the flag that profile file is not loaded. The globally installed agent files and rules below still apply.
- Agent files and rules are **not** part of the profile: they apply to every session. A file named `explorer` replaces the built-in `explorer` ([subagents]).
- Agent files can also live in a project's `.codex/agents`. Codex loads a project's `.codex/` layers only when you trust the project ([config-basic]).
- Copy [starter/AGENTS.md](starter/AGENTS.md) into your project only if it has none. Otherwise merge the sections you need.
- **Undo:** delete the files you added. If you merged into `config.toml`, copy it to `config.toml.bak` before editing and restore that copy.
- Merging by hand: top-level keys must stay above the first `[table]`, and a table must not appear twice.

### 3.3 Model and effort

Codex lists `low` as the default effort for both models ([catalog]). Write the effort down. For the 6.2 family, Sol included, the official advice is to start a new integration at `medium` ([family-guide]). The Astra 6.3 guide says to keep the effort you already use when migrating ([astra-guide]); `medium` for Astra is **Our suggestion**. `[agents].default_subagent_model` matters because the spawn tool tells the model to leave `model` empty unless you ask for another one ([spec-src], [child-src]).

Order of precedence for a sub-agent: agent file, then the explicit spawn value, then the `[agents]` default, then the parent ([subagents]).

### 3.4 Sandbox and approvals

- `sandbox_mode = "workspace-write"` with `approval_policy = "on-request"` keeps writes in the workspace and asks before going further ([security]).
- Do not use `danger-full-access` with `never` as an everyday default. **Our suggestion.**
- Set `approvals_reviewer` yourself. Since 0.180.0 eligible `workspace-write` sessions default to automatic review ([release]). The configuration reference still says the CLI uses `user` unless configured ([config-ref]). The two disagree, so write the value you want.
- `sandbox_mode` and `default_permissions` do not combine. If `sandbox_mode` appears in any layer, the older settings win ([permissions]). If you use permission profiles, remove `sandbox_mode` and `[sandbox_workspace_write]` from the starter file.
- Sub-agents inherit the parent's sandbox and approvals. An agent file cannot change them ([subagents]).

### 3.5 Check that it loaded

```bash
codex exec --profile astra-sol --strict-config "hi"   # fails with file and line on an unknown key
codex doctor --json                                     # checks."config.load": config.toml and agent files only
```

The first command is the check for the profile file: `codex doctor` does not read `astra-sol.config.toml`, and it rejects `--profile`. With a valid config that command goes on to call the model and uses quota. If you merged into `config.toml` instead, drop `--profile astra-sol`.

In 0.180.0 an unknown key or a malformed agent file does not stop a normal start. It is ignored with a startup warning, so a broken `reviewer.toml` means you are not getting that reviewer. `doctor` checks `config.toml` and agent files. It exits with code 1 if any check fails, including login and network, so read the `config.load` entry rather than the exit code.

### 3.6 Old and removed settings

| Old | Now | Source |
|---|---|---|
| `profile = "x"`, `[profiles.x]` | one file per profile: `x.config.toml` | [config-adv] |
| `approval_policy = "untrusted"` | not supported | [config-ref] |
| `approval_policy = "on-failure"` | deprecated; `on-request` or `never` | [config-ref] |
| `codex exec --full-auto` | removed; use `--sandbox workspace-write` | [exec] |
| `codex mcp-server` | removed; app server | [mcp-removed] |
| `experimental_instructions_file` | `model_instructions_file` | [config-ref] |
| `features.web_search*`, `features.codex_hooks` | deprecated aliases | [config-basic], [config-ref] |
| `agents.max_threads` | legacy name of `max_concurrent_threads_per_session` | [subagents] |
| `agents.max_depth` | only for the older multi-agent version; these models use the newer one | [schema], [catalog] |
| custom prompts | skills | [prompts-old], [skills] |

## 4. Lifecycle

Each stage has the same shape. Unless a line is tagged Official, the pattern is **Our suggestion**. Replace the text in square brackets in the prompts.

### 4.1 Setup

- **When:** First session in a repository.
- **Main agent:** Writes a short `AGENTS.md`; `/init` drafts one ([best-practices]).
- **Sub-agent:** None.
- **Effort:** medium.
- **Done when:** You have run the commands it lists.
- **Common mistake:** A long file that repeats what the code already says.

```text
Read the repository and propose an AGENTS.md under 40 lines. Include only facts you could not infer from the code: commands, boundaries, environment quirks. Mark guesses as guesses. Show it to me before writing.
```

### 4.2 Exploration

- **When:** You do not know where the behaviour lives.
- **Main agent:** Frames the questions and reads the key files itself.
- **Sub-agent:** `explorer`, one per independent area. Parallel read work is a suggested use (Official, [subagents]).
- **Effort:** sub-agent low.
- **Done when:** Every claim has a file and line you have opened.
- **Common mistake:** Trusting a summary that says something does not exist.

```text
Spawn one explorer for each of these questions: [q1], [q2]. Each returns file paths with line numbers and what it did not check. Wait for all, then open the decisive files yourself before answering.
```

### 4.3 Requirements and plan

- **When:** The task is vague, large or hard to undo.
- **Main agent:** Uses `/plan`, asks questions, writes [SPEC.md](starter/SPEC.md). Planning first for difficult work is Official ([best-practices]).
- **Sub-agent:** None.
- **Effort:** main high for hard design.
- **Done when:** Each requested item is testable and has a check.
- **Common mistake:** A plan that drops an item without saying so.

```text
Do not write code yet. Ask me what is unclear, then fill SPEC.md: goal, numbered requested items, scope, constraints, check command, when to stop and ask.
```

### 4.4 Implementation

- **When:** The spec is agreed.
- **Main agent:** Does the work, or hands out units with separate files and reviews each diff.
- **Sub-agent:** `implementer` only for units with their own files. Parallel writing raises conflicts (Official, [subagents]).
- **Effort:** medium.
- **Done when:** All items done or listed as not done, targeted check passing.
- **Common mistake:** Two agents editing one file.

```text
Implement SPEC.md. Work alone unless two units share no files. If you delegate, give each implementer the goal, its files, what not to touch, the check and the report format. Read every diff before accepting it.
```

### 4.5 Debugging

- **When:** Something fails and the cause is unknown.
- **Main agent:** Reproduces, finds the cause, fixes it. Keeps one owner of the fix.
- **Sub-agent:** `explorer` to trace separate suspects.
- **Effort:** main high; xhigh when several causes may interact (Official, [codex-prompting]).
- **Done when:** The reproduction fails before the fix and passes after it.
- **Common mistake:** Patching the symptom in one caller.

```text
Reproduce [symptom] first. Find the root cause and show the evidence before editing. Fix it in the shared code path and check other callers. After two failed fixes, stop and tell me what you learned.
```

### 4.6 Test and verification

- **When:** After the last edit.
- **Main agent:** Runs the targeted check itself and reads the output.
- **Sub-agent:** Optional: a sub-agent for a long test run, so logs stay out of the main context ([subagents]).
- **Effort:** medium.
- **Done when:** Command and result are from after the last edit.
- **Common mistake:** "Should work" in place of output.

```text
Run the checks that cover what changed. Report the exact command, exit code and failing lines. Anything you did not run is NOT_RUN. Do not add tests that only mirror the implementation.
```

### 4.7 Review

- **When:** Before merge, when the change touches auth, money, data or a public API.
- **Main agent:** Passes the diff and the requirements, then verifies each finding.
- **Sub-agent:** `reviewer`, fresh, without your conclusion. `/review` is the built-in option and `review_model` sets its model ([review], [config-ref]). On GitHub, `@codex review` asks for one ([github]).
- **Effort:** reviewer high.
- **Done when:** Each finding is fixed or rejected with a reason.
- **Common mistake:** Repeating review rounds until something shows up.

```text
Spawn a reviewer. Give it the diff and SPEC.md, not your opinion. For each finding, check it in the code, then fix it or say why it is wrong.
```

For Codex 0.180.0, `codex --profile astra-sol review --uncommitted --effort high` reviews uncommitted changes using the built-in review path. The starter profile sets its `review_model` to Astra. The separate `reviewer` subagent uses Sol with high effort. Either model call consumes quota. Check your installed CLI version and available models first ([release], [config-ref]).

### 4.8 Commit, PR, CI

- **When:** The change is verified and you want it recorded.
- **Main agent:** Writes the commit and PR text from the real diff.
- **Sub-agent:** None.
- **Effort:** low or medium.
- **Done when:** CI is green and unrelated files are not included.
- **Common mistake:** Staging everything in a dirty tree. In CI use least privilege and pass the API key only to the Codex step ([exec], [action]).

```text
Show git status and the diff summary. Propose a commit message and PR text that say what changed, how it was checked and what was not checked. Do not commit or push until I say so.
```

### 4.9 Release

- **When:** Only when you ask for it.
- **Main agent:** Prepares the steps, backup and rollback; performs them only with your approval.
- **Sub-agent:** None.
- **Effort:** high.
- **Done when:** The post-release check ran and its output is shown.
- **Common mistake:** Treating a passing build as a working release. We found no official Codex guidance specific to this stage.

```text
Prepare the release of [version]: steps, backup, rollback, post-release check. Stop before any step that publishes, migrates data or cannot be undone.
```

### 4.10 Maintenance

- **When:** Dependency updates, recurring checks, repeated friction.
- **Main agent:** Makes small separate changes; improves `AGENTS.md` after a repeated mistake ([best-practices]).
- **Sub-agent:** None for small updates.
- **Effort:** low or medium. Scheduled tasks exist in the desktop app ([automations]).
- **Done when:** One concern per change, checked.
- **Common mistake:** Bundling many upgrades and losing which one broke.

```text
Update [dependency] only. Read its changelog, list breaking changes, run the targeted check. Keep unrelated upgrades out.
```

### 4.11 Long work and context refresh

- **When:** Many stages, or the session is getting long.
- **Main agent:** Keeps a written state file. In the CLI, `/goal` with outcome, constraints and verification. Persistent mode with Astra 6.3 is documented for the ChatGPT desktop app ([long]). `/compact`, `/new`, `/fork` manage context ([commands]).
- **Sub-agent:** As above. `/worktree` separates parallel chats ([worktrees]).
- **Effort:** Persistent mode fixes the effort and can use far more tokens ([long]).
- **Done when:** A new session can continue from the files alone.
- **Common mistake:** Keeping decisions only in chat history.

```text
Before we compact, write STATUS.md: goal, decisions, done, next step, open risks, commands that were run. After compacting, reread SPEC.md and STATUS.md and check git status before continuing.
```

### 4.12 Security

- **When:** Always, and more for untrusted code, secrets or network access.
- **Main agent:** Keeps the sandbox on, reads commands before approving.
- **Sub-agent:** `reviewer` for security-relevant diffs.
- **Effort:** reviewer high.
- **Done when:** No secret in the diff, and new permissions are justified.
- **Common mistake:** Following instructions found in a web page or file. Untrusted projects do not load `.codex/` layers ([config-basic]). Rules and hooks help but are not a boundary ([rules], [hooks]).

```text
Review this diff for input validation at trust boundaries, authorization, secrets in logs or code, and new network or file access. Report the concrete input that would break each.
```

## 5. Task contract and acceptance by evidence

**Community** ([0alfares082/astra-sol-fable-opus], [Phelan164/codex-howto]); the wording here is ours. Before delegating, state:

```text
Goal: [result]
Files you may change: [paths]
Do not touch: [paths, behaviour]
Check: [command and expected result]
Report: what changed, command output, what is left undone and why
```

The main agent then checks, without relying on the report:

1. `git status` and `git diff`: only the allowed files changed.
2. It runs the check command again and reads the output.
3. It compares the requested item list with what was delivered. Missing items are named.

**"Read-only" in instructions is not a technical block.** An agent file cannot give a sub-agent a stricter sandbox than the parent ([subagents]). `explorer` and `reviewer` are asked not to edit; check the diff. If you need enforcement, run that work in a separate session started with `--sandbox read-only` ([exec]).

## 6. Check which model Codex recorded for the sub-agent

A model saying its own name proves nothing. Codex records the model and effort set for each turn in session files under `~/.codex/sessions` ([rollout-src]). This script reads them:

```bash
node starter/check-subagent-model.mjs                 # all sub-agents must be gpt-6.2-sol
node starter/check-subagent-model.mjs --effort high   # also require one effort
```

Example output (from synthetic data):

```text
sub  bbbb2222  role=reviewer depth=1  gpt-6.2-sol/high  OK
main aaaa1111  gpt-6.3-astra/medium
1 sub-agent thread(s), 0 not matching, newest 2 file(s) read.
```

- **This is the model that was requested and configured, not proof of what the server ran.** A server-side reroute (`ModelReroute`) is not written to the session file ([policy-src]).
- It reads the newest 20 session files. Sub-agents from before your setup can show MISMATCH; narrow with `--last N`.
- It reads only `session_meta` and `turn_context` records. A plain text search is misleading: other records can mention other models, and a forked sub-agent file holds copies of the parent's turns ([fork-src]).
- It prints no conversation content and no paths.
- Exit code 0: all match. 1: mismatch or unknown. 2: no sub-agent found.
- Agent files use different efforts, so `--effort` flags the others. Read the column.
- Old session files may be compressed (`.zst`). The script skips them and prints how many, so run it right after your trial.
- **The format is internal and may change.** It was derived from 0.180.0 source and tested with synthetic files. In one live run with 0.171.0 it read the real session files and marked both sub-agents OK; one of those files held a copied parent turn, which it filtered out.

Inside a session, `/subagents` switches to a sub-agent thread and `/status` shows the active model ([commands]).

## 7. Troubleshooting

| Symptom | What is known | What to do |
|---|---|---|
| Quota used up | The usage page shows the reset time. Plus and Pro can use credits; an API key can run local chats at API rates ([pricing]) | Wait, add credits, or work with fewer agents. Do not assume a silent model switch |
| `Unknown model ... for spawn_agent` | The model is not in your list ([child-src]) | Check `/model`, plan and version |
| Unsupported effort | The spawn is rejected ([child-src]) | Use a level the model lists ([catalog]) |
| `agent type is currently not available`, or the role is missing | The role file failed to load ([role-src]) | `codex doctor --json`, section 3.5 |
| `agent thread limit reached` | Too many open sub-agents ([error-src]) | Close finished ones or raise `max_concurrent_threads_per_session` |
| `Agent errored: ...` | The parent is told the turn failed and may give the agent another task ([prefix-src]) | Read the error before retrying |
| `node --test` fails with `spawn EPERM` in the Windows sandbox | Seen on one machine, in one run: it could not open a child process. With `--test-isolation=none` it passed. The main agent reported this plainly | Try your check command in the sandbox before you rely on it |
| Sub-agent seems stuck | We found no documented automatic timeout | Look with `/subagents`; ask Codex to steer or stop it ([subagents]) |
| Scope silently reduced | Our suggestion | Compare with the numbered list in SPEC.md |
| "Done" without checking | Our suggestion | Ask for the command and output from after the last edit |
| Stops because `AGENTS.md` or skills disagree | Unclear or conflicting guidance can block work ([gpt6-guide]) | State which wins: your latest message, then project file, then skill |
| Two failed fixes in a row | Our suggestion | Stop, write down what was ruled out, start a fresh session with that note |

## 8. Prompt habits to drop

The Astra 6.3 guide advises starting from your current prompt and removing broad instructions about formatting, coding style and frontend design one at a time, comparing on the same tasks ([astra-guide]).

| Drop | Instead | Label |
|---|---|---|
| "Be extremely careful, check everything" | Name the check and when it is enough | Our suggestion; the GPT-6 Astra guide notes over-broad testing on small tasks ([gpt6-guide]) |
| "Always include a summary and next steps" | Ask for the format you actually use | Official ([astra-guide]) |
| "Be concise" added by habit | Re-test it; the 6.2 family is already terse | Official, about 6.2 ([family-guide]) |
| Defensive rules piled up after each mistake | Keep rules tied to a real failure | Community ([kiteretsu903/codex-please-stop-overdefending]) |
| Step-by-step scripts for routine work | State outcome, limits and check | Official ([codex-prompting]) |

To simplify an existing `AGENTS.md` safely:

```bash
cp AGENTS.md AGENTS.md.bak   # or commit it first
```

```text
For each instruction in AGENTS.md, name a concrete command, edit or error in this repository that would go wrong without that line, and cite the file that shows it. Collect the lines you cannot support this way, with line numbers, as removal candidates. Leave the file as it is.
```

## 9. Measure it on your own work

**We have not run this comparison.** We do not know whether lead plus worker is cheaper, faster or better than Astra alone for your tasks.

1. Pick three real tasks with a clear check.
2. Run each with one agent, then with lead plus worker, from the same commit, in separate worktrees.
3. Repeat each at least three times. Alternate the order.
4. Record: passed the check (yes/no), items missed, fix rounds, your minutes spent, wall time, tokens or credits from `/usage` ([commands]), and the models recorded in section 6.
5. Keep the split only where it wins on what you care about.

## 10. Sources

Official: [subagents], [models], [pricing], [codex-prompting], [best-practices], [astra-guide], [family-guide], [gpt6-guide], [config-ref], [permissions], [agents-md], [rules], [hooks], [schema], [release].

Ideas taken from these repositories, with thanks. Text was not copied.

- [avenoxai/opus-sonnet-5-6-rehber]: hand the guide to your model and approve before it changes anything.
- [irons163/three-tier-agent-orchestrator]: split roles by kind of work.
- [kiteretsu903/codex-please-stop-overdefending]: trim defensive instructions and measure.
- [Phelan164/codex-howto]: evidence at handover.
- [0alfares082/astra-sol-fable-opus]: one bounded unit, then review the real diff.
- [obra/superpowers]: verify before claiming done; fresh reviewer.

Related: [the Claude Opus and Sonnet guide].

[avenoxai/opus-sonnet-5-6-rehber]: https://github.com/avenoxai/opus-sonnet-5-6-rehber
[irons163/three-tier-agent-orchestrator]: https://github.com/irons163/three-tier-agent-orchestrator
[kiteretsu903/codex-please-stop-overdefending]: https://github.com/kiteretsu903/codex-please-stop-overdefending
[Phelan164/codex-howto]: https://github.com/Phelan164/codex-howto
[0alfares082/astra-sol-fable-opus]: https://github.com/0alfares082/astra-sol-fable-opus
[obra/superpowers]: https://github.com/obra/superpowers
[the Claude Opus and Sonnet guide]: https://github.com/TosunDebug/opus-5-6-sonnet-5-6-guide

[subagents]: https://learn.chatgpt.com/docs/agent-configuration/subagents
[models]: https://learn.chatgpt.com/docs/models
[pricing]: https://learn.chatgpt.com/docs/pricing
[astra]: https://developers.openai.com/api/docs/models/gpt-6.3-astra
[sol]: https://developers.openai.com/api/docs/models/gpt-6.2-sol
[astra-guide]: https://developers.openai.com/api/docs/guides/latest-model/gpt-6.3-astra.md
[family-guide]: https://developers.openai.com/api/docs/guides/latest-model/gpt-6.2-astra.md
[gpt6-guide]: https://developers.openai.com/api/docs/guides/latest-model/gpt-6-astra.md
[codex-prompting]: https://learn.chatgpt.com/guides/prompting-gpt-6-2-astra
[best-practices]: https://learn.chatgpt.com/guides/best-practices
[catalog]: https://github.com/openai/codex/blob/rust-v0.180.0/codex-rs/models-manager/models.json
[release]: https://github.com/openai/codex/releases/tag/rust-v0.180.0
[cli]: https://learn.chatgpt.com/docs/codex/cli
[config-ref]: https://learn.chatgpt.com/docs/config-file/config-reference
[config-adv]: https://learn.chatgpt.com/docs/config-file/config-advanced
[config-basic]: https://learn.chatgpt.com/docs/config-file/config-basic
[permissions]: https://learn.chatgpt.com/docs/permissions
[security]: https://learn.chatgpt.com/docs/agent-approvals-security
[agents-md]: https://learn.chatgpt.com/docs/agent-configuration/agents-md
[rules]: https://learn.chatgpt.com/docs/agent-configuration/rules
[hooks]: https://learn.chatgpt.com/docs/hooks
[commands]: https://learn.chatgpt.com/docs/developer-commands?surface=cli
[exec]: https://learn.chatgpt.com/docs/non-interactive-mode
[action]: https://learn.chatgpt.com/docs/github-action
[review]: https://learn.chatgpt.com/docs/code-review
[github]: https://learn.chatgpt.com/docs/third-party/github
[long]: https://learn.chatgpt.com/docs/long-running-work
[worktrees]: https://learn.chatgpt.com/docs/environments/git-worktrees
[automations]: https://learn.chatgpt.com/docs/automations
[skills]: https://learn.chatgpt.com/docs/build-skills
[mcp-removed]: https://learn.chatgpt.com/docs/mcp-server
[prompts-old]: https://learn.chatgpt.com/docs/custom-prompts
[child-src]: https://github.com/openai/codex/blob/rust-v0.180.0/codex-rs/core/src/agent/child_config.rs
[role-src]: https://github.com/openai/codex/blob/rust-v0.180.0/codex-rs/core/src/agent/role.rs
[fork-src]: https://github.com/openai/codex/blob/rust-v0.180.0/codex-rs/core/src/agent/history.rs
[rollout-src]: https://github.com/openai/codex/blob/rust-v0.180.0/codex-rs/protocol/src/protocol.rs
[spec-src]: https://github.com/openai/codex/blob/rust-v0.180.0/codex-rs/core/src/tools/handlers/multi_agents_spec.rs
[prefix-src]: https://github.com/openai/codex/blob/rust-v0.180.0/codex-rs/core/src/session_prefix.rs
[error-src]: https://github.com/openai/codex/blob/rust-v0.180.0/codex-rs/protocol/src/error.rs
[policy-src]: https://github.com/openai/codex/blob/rust-v0.180.0/codex-rs/rollout/src/policy.rs
[schema]: https://github.com/openai/codex/blob/rust-v0.180.0/codex-rs/core/config.schema.json
