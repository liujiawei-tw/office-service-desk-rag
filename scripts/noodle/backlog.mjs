// Inbox 僅收錄已確認要執行的任務。保留已完成項目，避免重用編號。
import { readFileSync, renameSync, writeFileSync } from 'node:fs';

const [, , op, id] = process.argv;
const path = process.env.NOODLE_TODOS_FILE || 'todos.md';
const lines = readFileSync(path, 'utf8').trimEnd().split(/\r?\n/);
const tasks = new Map();
for (const [index, line] of lines.entries()) {
  if (!line.trim() || line.startsWith('# ') || line === '## Inbox') continue;
  const match = /^([1-9]\d*)\. \[([ xX])\] (.+)$/.exec(line);
  if (!match || tasks.has(match[1]) || !match[3].trim()) throw Error('任務格式或編號錯誤，行 ' + (index + 1));
  tasks.set(match[1], {index, status: match[2] === ' ' ? 'open' : 'done', title: match[3]});
}
if (op === 'sync') {
  for (const [id, {title, status}] of tasks) {
    console.log(JSON.stringify({id, title, status, section: 'Inbox', tags: []}));
  }
  process.exit(0);
}
if (!['add', 'edit', 'done'].includes(op)) throw Error('不支援的操作');
if (op !== 'add' && !tasks.has(id)) throw Error('找不到任務');
const task = tasks.get(id);
if (op === 'done') {
  lines[task.index] = id + '. [x] ' + task.title;
} else {
  const {title, section} = JSON.parse(readFileSync(0, 'utf8'));
  if (section && section !== 'Inbox') throw Error('僅支援 Inbox');
  if (typeof title !== 'string' || !title.trim() || /[\r\n]/.test(title)) throw Error('請使用單行任務標題');
  if (op === 'add') {
    const next = Math.max(0, ...tasks.keys()) + 1;
    lines.push(next + '. [ ] ' + title.trim());
  } else {
    lines[task.index] = lines[task.index].replace(/^(\d+\. \[.\] ).*$/, (_, prefix) => prefix + title.trim());
  }
}
const temp = path + '.' + process.pid + '.tmp';
writeFileSync(temp, lines.join('\n') + '\n', {flag: 'wx'});
renameSync(temp, path);
if (op === 'add') console.log(lines.at(-1).split('.')[0]);
