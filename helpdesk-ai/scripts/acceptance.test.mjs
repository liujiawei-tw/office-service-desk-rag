import test from 'node:test';
import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {mkdtemp, readFile, rm, access} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

test('驗收題庫的 ID 唯一，引用的知識文件存在', async () => {
  const cases = JSON.parse(await readFile(new URL('../src/test/resources/rag-acceptance-cases.json', import.meta.url)));
  assert.equal(new Set(cases.map(c => c.test_id)).size, cases.length);
  for (const c of cases) {
    for (const source of [...c.expected_documents, ...c.optional_documents]) {
      await access(new URL('../src/main/resources/knowledge/' + source, import.meta.url));
    }
  }
});

test('驗收腳本區分取樣成功、略過、未知 ID 與 API 失敗', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'rag-test-'));
  t.after(() => rm(dir, {recursive: true, force: true}));
  let calls = 0;
  const server = createServer((req, res) => {
    calls++;
    res.writeHead(calls === 1 ? 200 : 503, {'Content-Type': 'application/json'});
    res.end(JSON.stringify({answer: '測試', retrievedChunks: [
      {sourceFile: '01_network_wifi_connection.txt', selectedForContext: true}
    ]}));
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const output = join(dir, 'records.json');
  const run = ids => promisify(execFile)(process.execPath, [
    fileURLToPath(new URL('./run-rag-acceptance.mjs', import.meta.url)),
    '--url', 'http://127.0.0.1:' + server.address().port, '--ids', ids, '--output', output
  ]);
  await run('A01,D20');
  const [ok, skipped] = JSON.parse(await readFile(output));
  assert.deepEqual(ok.retrieval_match.missing_required_documents, []);
  assert.equal(ok.result, 'NOT_TESTED');
  assert.equal(skipped.test_id, 'D20');
  assert.equal(calls, 1);
  await assert.rejects(run('A01,ZZZ'), /ZZZ/);
  assert.equal(calls, 1);
  await assert.rejects(run('A01'), {code: 1});
  assert.match(JSON.parse(await readFile(output))[0].review_note, /503/);
});

test('API 逾時仍保留該題的錯誤紀錄並回傳失敗', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'rag-timeout-'));
  t.after(() => rm(dir, {recursive: true, force: true}));
  const server = createServer((req, res) => {
    const timer = setTimeout(() => res.end('{}'), 3000);
    res.once('close', () => clearTimeout(timer));
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const output = join(dir, 'timeout.json');
  await assert.rejects(promisify(execFile)(process.execPath, [
    fileURLToPath(new URL('./run-rag-acceptance.mjs', import.meta.url)),
    '--url', 'http://127.0.0.1:' + server.address().port,
    '--ids', 'A01', '--timeout-ms', '250', '--output', output
  ], {timeout: 8000}), {code: 1});
  const [record] = JSON.parse(await readFile(output));
  assert.equal(record.test_id, 'A01');
  assert.equal(record.result, 'NOT_TESTED');
  assert.match(record.review_note, /timeout|timed out/i);
});
