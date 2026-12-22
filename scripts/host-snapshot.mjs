#!/usr/bin/env node
// One-line snapshot of every running container on the Docker host (CPU %, memory), taken before and after an official
// run, to record load from containers outside the project (risk "container khác trên máy", Q5 ý h). Reads Docker only,
// sends no request to the system under test. Docker is called without a shell (Windows-safe); context from DOCKER_CONTEXT.
// Usage: node scripts/host-snapshot.mjs [label]
import { spawnSync } from 'node:child_process';

const r = spawnSync('docker', ['stats', '--no-stream', '--format', '{{.Name}}={{.CPUPerc}}/{{.MemUsage}}'], { encoding: 'utf8' });
if (r.status !== 0) {
  console.error(`docker stats lỗi: ${String(r.stderr ?? r.error?.message ?? '').trim()}`);
  process.exit(3);
}
const rows = r.stdout.trim().split('\n').filter(Boolean).map((l) => l.replace(/\s*\/\s*[\d.]+[KMG]i?B$/, ''));
console.log(`${new Date().toISOString()} ${process.argv[2] ?? ''} containers ${rows.length}: ${rows.join('; ')}`);
