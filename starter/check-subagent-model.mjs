#!/usr/bin/env node
// Which model and effort did Codex record for each thread? This is the configured
// request; server-side reroutes are not written to the session file.
// Reads only session_meta and turn_context records. Prints no content and no paths.
// Usage: node check-subagent-model.mjs [--model gpt-6.2-sol] [--effort medium] [--last 20] [--home DIR]
// Exit: 0 all sub-agents match, 1 mismatch or unknown, 2 no sub-agent session found.
// The rollout format is internal to Codex (checked against 0.180.0 source) and may change.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { homedir } from 'node:os';
import { parseArgs } from 'node:util';

const { values: opt } = parseArgs({
  options: {
    model: { type: 'string', default: 'gpt-6.2-sol' },
    effort: { type: 'string' },
    last: { type: 'string', default: '20' },
    home: { type: 'string', default: process.env.CODEX_HOME || join(homedir(), '.codex') },
  },
});
const last = Number(opt.last);
if (!Number.isInteger(last) || last < 1) throw new Error('--last must be a positive integer');

const sessions = join(opt.home, 'sessions');
if (!existsSync(sessions)) {
  console.log('No sessions folder found.');
  process.exit(2);
}
const all = readdirSync(sessions, { recursive: true })
  .map((p) => join(sessions, String(p)))
  .filter((p) => /^rollout-.*\.jsonl(\.zst)?$/.test(basename(p)))
  .sort((a, b) => basename(b).localeCompare(basename(a)));
const files = all.filter((p) => p.endsWith('.jsonl'));

function read(file) {
  let meta;
  const turns = [];
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    let rec;
    try { rec = JSON.parse(line); } catch { continue; } // empty or half-written line
    if (rec?.type === 'session_meta') meta ??= rec.payload; // the first one is this thread
    else if (rec?.type === 'turn_context') turns.push({ ...rec.payload, ordinal: rec.ordinal });
  }
  return { meta, turns };
}

let subs = 0;
let bad = 0;
for (const file of files.slice(0, last)) {
  const { meta, turns } = read(file);
  if (!meta?.id) continue;
  const spawn = meta.source?.subagent?.thread_spawn;
  if (meta.source?.subagent && !spawn) continue; // internal review/compaction threads

  // A forked sub-agent file also holds copies of the parent's turns. Drop those.
  let own = turns;
  let note = '';
  if (spawn) {
    const start = meta.subagent_history_start_ordinal;
    if (start != null) own = own.filter((t) => t.ordinal == null || t.ordinal >= start);
    const parent = files.find((p) => p.includes(spawn.parent_thread_id));
    if (parent) {
      const inherited = new Set(read(parent).turns.map((t) => t.turn_id).filter(Boolean));
      own = own.filter((t) => !inherited.has(t.turn_id));
    } else if (meta.forked_from_id && start == null) {
      own = own.slice(-1);
      note = ' (parent file missing, last turn only)';
    }
  }

  const used = [...new Set(own.map((t) => `${t.model}/${t.effort ?? 'unset'}`))];
  const id = String(meta.id).slice(-8);
  if (!spawn) {
    console.log(`main ${id}  ${used.join(', ') || 'no turns'}`);
    continue;
  }
  subs++;
  const ok = own.length > 0 && own.every((t) => t.model === opt.model && (!opt.effort || t.effort === opt.effort));
  if (!ok) bad++;
  const verdict = own.length === 0 ? 'UNKNOWN' : ok ? 'OK' : 'MISMATCH';
  console.log(`sub  ${id}  role=${spawn.agent_role ?? '-'} depth=${spawn.depth}  ${used.join(', ') || 'no own turns'}  ${verdict}${note}`);
}

if (all.length > files.length) console.log(`Skipped ${all.length - files.length} compressed (.zst) file(s).`);
console.log(`${subs} sub-agent thread(s), ${bad} not matching, newest ${Math.min(last, files.length)} file(s) read.`);
process.exit(subs === 0 ? 2 : bad ? 1 : 0);
