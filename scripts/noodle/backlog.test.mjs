import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

test('待辦支援中文、特殊字元、完成狀態與唯一編號', t => {
  const dir = mkdtempSync(join(tmpdir(), 'office-noodle-'));
  t.after(() => rmSync(dir, {recursive: true, force: true}));
  const path = join(dir, 'todos.md');
  writeFileSync(path, '# Test\n\n## Inbox\n');
  const run = (op, args = [], payload = {}) => execFileSync(
    fileURLToPath(new URL('./backlog-' + op, import.meta.url)), args,
    {env: {...process.env, NOODLE_TODOS_FILE: path}, input: JSON.stringify(payload),
      encoding: 'utf8', stdio: 'pipe'}).trim();
  assert.equal(run('sync'), '');
  assert.equal(run('add', [], {title: '測試'}), '1');
  const title = '測試 "A/B" & $1';
  run('edit', ['1'], {title});
  assert.equal(JSON.parse(run('sync')).title, title);
  run('done', ['1']);
  assert.equal(JSON.parse(run('sync')).status, 'done');
  assert.equal(run('add', [], {title: '第二筆'}), '2');
  assert.throws(() => run('edit', ['2'], {title: '錯誤\n3. [ ] 新增'}));
  assert.throws(() => run('done', ['99']));
  assert.equal(run('sync').split('\n').length, 2);
});
