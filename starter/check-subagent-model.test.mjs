// Synthetic fixtures only. Run: node check-subagent-model.test.mjs
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('./check-subagent-model.mjs', import.meta.url));
const home = mkdtempSync(join(tmpdir(), 'rollout-test-'));
const dir = join(home, 'sessions', '2026', '01', '01');
mkdirSync(dir, { recursive: true });

const meta = (id, source, extra = {}) => ({ type: 'session_meta', payload: { id, source, ...extra } });
const turn = (turn_id, model, effort) => ({ type: 'turn_context', payload: { turn_id, model, effort } });
const noise = { type: 'response_item', payload: { model: 'some-other-model', text: 'SECRET' } };
const write = (name, records) =>
  writeFileSync(join(dir, `rollout-${name}.jsonl`), records.map((r) => JSON.stringify(r)).join('\n') + '\n{broken');
const sub = { subagent: { thread_spawn: { parent_thread_id: 'aaaa-main', depth: 1, agent_role: 'reviewer' } } };
const run = (...args) => spawnSync(process.execPath, [script, '--home', home, ...args], { encoding: 'utf8' });

try {
  assert.equal(run().status, 2, 'no sessions');
  write('2026-01-01T00-00-00-aaaa-main', [meta('aaaa-main', 'cli'), turn('t1', 'gpt-6.3-astra', 'medium'), noise]);
  write('2026-01-01T00-01-00-bbbb-sub', [
    meta('bbbb-sub', sub, { forked_from_id: 'aaaa-main' }),
    meta('aaaa-main', 'cli'), // copied parent records
    turn('t1', 'gpt-6.3-astra', 'medium'),
    noise,
    turn('t2', 'gpt-6.2-sol', 'high'),
  ]);
  let r = run('--effort', 'high');
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /role=reviewer depth=1 {2}gpt-6\.2-sol\/high {2}OK/);
  assert.doesNotMatch(r.stdout, /SECRET|some-other-model|rollout-/);
  assert.equal(run('--effort', 'low').status, 1, 'wrong effort');
  assert.equal(run('--model', 'gpt-6.3-astra').status, 1, 'inherited turn must not count');
  console.log('PASS');
} finally {
  rmSync(home, { recursive: true, force: true });
}
