# GPT-6.3 Astra lead, GPT-6.2 Sol worker: a Codex guide

[Türkçe](README.tr.md)

How to run Codex with GPT-6.3 Astra as the main agent and GPT-6.2 Sol as sub-agents: when to delegate, which effort, how to accept the result, and how to check which model Codex recorded for each one. This split is our suggestion, not an official OpenAI recipe.

**Needs Codex 0.177.0 or later.** Last checked: 2026-12-26 with 0.180.0.

## Three ways to use it

1. **Read it:** [GUIDE.md](GUIDE.md).
2. **Give it to your model:** attach `GUIDE.md` or the repository link and paste the prompt below.
3. **Copy the files:** [starter/](starter/), following [section 3 of the guide](GUIDE.md#3-setup).

```text
I want to adopt parts of https://github.com/TosunDebug/gpt-6-3-astra-6-2-sol-guide
Start by measuring my setup with its own checks: the version requirement in section 3,
and the model check in section 6 if I have past sub-agent runs. Ask before any command
that calls a model.
Then walk through starter/ one file at a time against my counterpart. Where they
differ, write out the exact patch you would apply and what would behave differently.
Number the patches and let me pick. Until I pick, write nothing and keep secrets
off the screen. For the ones I pick, save the original first, add to my values
instead of replacing them, and end with the command that restores each file.
Take project rules from my repository and from me, not from the guide's sample text.
```

## What was and was not tested

Tested on Windows with Codex 0.180.0 and an empty Codex home, without model calls:

- with the starter installed as `config.toml` plus agent files, `codex doctor --json` reports `config.load` ok, and it reports unknown keys and a broken agent file;
- `codex exec --profile astra-sol --strict-config` rejects a misspelled key in the profile file (`doctor` does not read that file);
- `codex execpolicy check` gives the expected decision for the sample rules;
- the model check script passes its test on synthetic files ([starter/check-subagent-model.test.mjs](starter/check-subagent-model.test.mjs));
- the bash and PowerShell copy commands of section 3.2, without overwriting existing files.

One live run on Windows with Codex 0.171.0: `codex exec --sandbox workspace-write` in a temporary repository, agent files in its `.codex/agents`, default sub-agent model passed with `-c`. The main agent was gpt-6.2-astra at low effort, because 0.171.0 does not support Astra 6.3.

- `explorer` started as gpt-6.2-sol/low and `implementer` as gpt-6.2-sol/medium;
- the model check script read the real session files, marked both OK and exited with 0;
- `implementer` prepared the patch and sent it to the main agent, which wrote it to the file itself; `src/cart.mjs` was the only file changed.

Not tested:

- anything with Astra 6.3;
- model calls with 0.180.0;
- a live session started with the profile file;
- the `reviewer` agent;
- the effect of the rules in a live session;
- macOS and Linux;
- any cost, speed or quality comparison. We did not measure one.

## Contents

| File | What it is |
|---|---|
| [GUIDE.md](GUIDE.md) / [GUIDE.tr.md](GUIDE.tr.md) | The guide, English and Turkish |
| [starter/config.toml](starter/config.toml) | Profile: models, effort, sandbox, sub-agent defaults |
| [starter/agents/](starter/agents/) | `explorer`, `implementer`, `reviewer` |
| [starter/rules/default.rules](starter/rules/default.rules) | Sample command rules |
| [starter/AGENTS.md](starter/AGENTS.md) / [AGENTS.tr.md](starter/AGENTS.tr.md) | Short project instruction template |
| [starter/SPEC.md](starter/SPEC.md) | Task and acceptance template |
| [starter/check-subagent-model.mjs](starter/check-subagent-model.mjs) | Which model and effort each sub-agent used (Node, no dependencies) |

## Sources and thanks

Facts link to their sources inside the guide. Ideas from community repositories are credited in [section 10](GUIDE.md#10-sources).

Related: [Claude Opus 5.6 and Sonnet 5.6 guide](https://github.com/TosunDebug/opus-5-6-sonnet-5-6-guide).

This guide was prepared with AI assistance.

## Paid companion

[Codex Audit](https://tools.webboss.com.tr/tools/codex-audit) is a separate paid product. Load your AGENTS.md, config.toml, agents and skills. See conflicting rules, dead paths, broad permissions and token cost line by line. Sales are not open yet. This repository stays free under the MIT license.

## License

[MIT](LICENSE)
