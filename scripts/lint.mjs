#!/usr/bin/env node
// Syntax check without dependencies: `node --check` on every script, k6 module and unit test, plus LF line endings.
// k6 modules are ES modules too (package.json "type": "module"), so Node parses them; k6-only imports are not resolved.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const roots = ['k6', 'scripts', 'tests'];
const files = [];
const walk = (d) => {
  if (!fs.existsSync(d)) return;
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (/\.(m?js)$/.test(e.name)) files.push(p);
  }
};
roots.forEach(walk);
let bad = 0;
for (const f of files) {
  const r = spawnSync(process.execPath, ['--check', f], { encoding: 'utf8' });
  if (r.status !== 0) { bad++; console.log(`❌ ${f}\n${r.stderr.trim()}`); }
  if (fs.readFileSync(f, 'utf8').includes('\r\n')) { bad++; console.log(`❌ ${f}: CRLF (lưu LF)`); }
}
console.log(`lint: ${files.length} file, ${bad} lỗi`);
process.exit(bad ? 1 : 0);
