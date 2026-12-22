#!/usr/bin/env node
// Document checker of a performance project: finds mechanical defects before the qa-reviewer reads the files.
// Usage: npm run check:docs [-- <feature>]   (default: every folder of qa-runs/ + README.md, CLAUDE.md, docs/)
// Checks (❌ error, exit 1; ⚠️ warning only):
//   1 line endings: CRLF in md / csv / json
//   2 relative markdown links: target exists
//   3 CSV frames: header of nfr.csv and scenarios.csv equal to the frame of tooling-performance-k6.md section 5
//     (one definition: k6/lib/config.js), no row with more columns than the header
//   4 ids: NFR-n and SCN-xx well formed and unique; nfr_ids of scenarios.csv point to existing NFR rows;
//     approved is yes, no or empty (not reviewed yet); every NFR row names its source
//   5 run records: no setup_data, no auth token, mode official, k6 exit code present
//   6 approvals (filled labels, no <…> left): approved NFR rows need "- **Chốt HITL #1**:" in q-and-a.md; official runs
//     need "- **Chốt HITL #2**:" in workload-model.md; an official run of a shape other than smoke needs
//     "- **Duyệt pre-flight**:" in pre-flight.md. run-k6.mjs --official checks the same gates before Docker (gateIssues).
//   7 privacy: e-mail addresses (outside reserved test domains), machine paths of a user folder
//  11 body layout (warning): a placeholder bound to a pipeline step outside "## Lịch sử thay đổi"
//     (doc-standard-core.md section 15; same expression as the kit checker, character for character)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { csv } from '../k6/lib/csv.js';
import { NFR_HEADER, SCN_HEADER, listIds } from '../k6/lib/config.js';

const STEP_PLACEHOLDER = /(?<!\p{L})(?:(?:chờ|đợi|đọc|bổ sung|quan sát|điền|xem lại|cập nhật)(?: lại)? (?:ở |tại |sau |đến |tới )?bước \[?\d|(?:chờ|đợi) (?:đến |tới |sau )?(?:lúc|khi) viết (?:code|script)|sẽ (?:\p{L}+ ){1,3}(?:ở |tại |sau )bước \[?\d)/iu;
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const RESERVED = /@([a-z0-9-]+\.)*(example\.(com|net|org)|test|invalid|example|localhost)$|@users\.noreply\.github\.com$/i;
const MACHINE_PATH = /\b[A-Za-z]:[\\/](Users|Documents and Settings)[\\/][^\\/\s]+|\/(home|Users)\/[a-z][\w.-]*\//;

const labelOf = (root, f, name) => (fs.existsSync(path.join(root, f)) ? fs.readFileSync(path.join(root, f), 'utf8').replace(/\r/g, '').split('\n').find((l) => l.startsWith(`- **${name}**:`)) : null);
const filled = (l) => Boolean(l) && !/<[^>]*>|:\s*$/.test(l);

/** Human gates of a feature (rule 6) as messages; empty = open. Shared by check-docs and run-k6.mjs --official. */
export function gateIssues({ root = process.cwd(), feature, hitl1 = true, hitl2 = false, preflight = false }) {
  const base = `qa-runs/${feature}`;
  const res = [];
  if (hitl1 && !filled(labelOf(root, `${base}/q-and-a.md`, 'Chốt HITL #1'))) res.push(`${base}/q-and-a.md: thiếu nhãn "- **Chốt HITL #1**:" đã điền (ngày, người duyệt)`);
  if (hitl2 && !filled(labelOf(root, `${base}/workload-model.md`, 'Chốt HITL #2'))) res.push(`${base}/workload-model.md: thiếu nhãn "- **Chốt HITL #2**:" đã điền`);
  if (preflight && !filled(labelOf(root, `${base}/pre-flight.md`, 'Duyệt pre-flight'))) res.push(`${base}/pre-flight.md: thiếu nhãn "- **Duyệt pre-flight**:" đã điền (khung ở tooling-performance-k6.md mục 5)`);
  return res;
}

function walk(root, rel, acc = []) {
  const p = path.join(root, rel);
  if (!fs.existsSync(p)) return acc;
  if (fs.statSync(p).isFile()) return [...acc, rel];
  for (const e of fs.readdirSync(p, { withFileTypes: true })) {
    if (e.name === 'node_modules' || e.name === '.git') continue;
    const q = rel ? `${rel}/${e.name}` : e.name;
    if (e.isDirectory()) walk(root, q, acc); else acc.push(q);
  }
  return acc;
}

export function checkDocs({ root = process.cwd(), feature } = {}) {
  const errors = [], warns = [];
  const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
  const qa = path.join(root, 'qa-runs');
  const features = feature ? [feature] : fs.existsSync(qa) ? fs.readdirSync(qa, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name) : [];
  const repoDocs = feature ? [] : ['README.md', 'CLAUDE.md', ...walk(root, 'docs')].filter((f) => fs.existsSync(path.join(root, f)));
  const files = [...features.flatMap((f) => walk(root, `qa-runs/${f}`)), ...repoDocs];

  for (const f of files.filter((x) => /\.(md|csv|json)$/.test(x))) {
    const t = read(f);
    // 1
    if (t.includes('\r\n')) errors.push(`1 ${f}: CRLF (lưu LF)`);
    const lines = t.replace(/\r/g, '').split('\n');
    // 7
    lines.forEach((l, i) => {
      for (const m of l.matchAll(EMAIL)) if (!RESERVED.test(m[0])) errors.push(`7 ${f}:${i + 1}: email ${m[0]} (riêng tư)`);
      if (MACHINE_PATH.test(l)) errors.push(`7 ${f}:${i + 1}: đường dẫn máy có tên người dùng`);
    });
    if (!f.endsWith('.md')) continue;
    let fence = false, history = false;
    lines.forEach((ln, i) => {
      if (/^\s*(```|~~~)/.test(ln)) { fence = !fence; return; }
      if (fence) return;
      if (/^## /.test(ln)) history = /^## (Lịch sử thay đổi|Change history)/i.test(ln);
      // 2
      for (const m of ln.replace(/`[^`]*`/g, '').matchAll(/\]\(([^)\s#]+)(#[^)]*)?\)/g)) {
        if (/^[a-z]+:/i.test(m[1])) continue;
        if (!fs.existsSync(path.resolve(path.dirname(path.join(root, f)), decodeURIComponent(m[1])))) errors.push(`2 ${f}:${i + 1}: link gãy ${m[1]}`);
      }
      // 11
      const promise = !history && !/^\s*#/.test(ln) && ln.replace(/`[^`]*`/g, '``').match(STEP_PLACEHOLDER);
      if (promise) warns.push(`11 ${f}:${i + 1}: chữ hẹn theo bước "${promise[0]}": ghi trạng thái hiện tại`);
    });
  }

  for (const fe of features) {
    const base = `qa-runs/${fe}`;
    const rows = {};
    for (const [name, head] of [['nfr.csv', NFR_HEADER], ['scenarios.csv', SCN_HEADER]]) {
      const f = `${base}/${name}`;
      if (!fs.existsSync(path.join(root, f))) continue;
      const t = read(f).replace(/^﻿/, '').replace(/\r/g, '');
      const [first, ...rest] = t.split('\n');
      // 3
      if (first.trim() !== head) { errors.push(`3 ${f}: dòng tiêu đề khác khuôn "${head}"`); continue; }
      rows[name] = csv(t);
      csv(`${first},__extra\n${rest.join('\n')}`).forEach((r, i) => { if (r.__extra) errors.push(`3 ${f}: dòng ${i + 2} có hơn ${head.split(',').length} cột`); });
    }
    // 4
    const nfr = rows['nfr.csv'] ?? [], scn = rows['scenarios.csv'] ?? [];
    const dup = (xs) => [...new Set(xs.filter((x, i) => xs.indexOf(x) !== i))];
    for (const r of nfr) {
      if (!/^NFR-\d+$/.test(r.id)) errors.push(`4 ${base}/nfr.csv: mã "${r.id}" sai dạng NFR-n`);
      if (!/^(yes|no|)$/.test(r.approved)) errors.push(`4 ${base}/nfr.csv ${r.id}: approved "${r.approved}" phải là yes, no hay trống (chưa duyệt)`);
      if (!r.source) errors.push(`4 ${base}/nfr.csv ${r.id}: thiếu nguồn của ngưỡng (cột source)`);
    }
    for (const x of dup(nfr.map((r) => r.id))) errors.push(`4 ${base}/nfr.csv: mã ${x} lặp`);
    for (const r of scn) {
      if (!/^SCN-\d{2,}$/.test(r.id)) errors.push(`4 ${base}/scenarios.csv: mã "${r.id}" sai dạng SCN-xx`);
      for (const id of listIds(r.nfr_ids)) if (!nfr.some((n) => n.id === id)) errors.push(`4 ${base}/scenarios.csv ${r.id}: ${id} không có trong nfr.csv`);
    }
    for (const x of dup(scn.map((r) => r.id))) errors.push(`4 ${base}/scenarios.csv: mã ${x} lặp`);
    // 5
    const rr = `${base}/run-results`;
    const records = fs.existsSync(path.join(root, rr)) ? fs.readdirSync(path.join(root, rr)).filter((x) => /^run-.*\.(json|md|log)$/.test(x)) : [];
    let official = 0, nonSmoke = 0;
    for (const x of records) {
      const t = read(`${rr}/${x}`);
      if (/"setup_data"|\bToken [A-Za-z0-9]{16}\b|"token"\s*:\s*"[^"<]/.test(t)) errors.push(`5 ${rr}/${x}: còn setup_data hay token`);
      if (!x.endsWith('.json')) continue;
      let j;
      try { j = JSON.parse(t); } catch { errors.push(`5 ${rr}/${x}: JSON hỏng`); continue; }
      if (j.mode !== 'official') errors.push(`5 ${rr}/${x}: mode "${j.mode}" (lần thử không ghi vào qa-runs/)`);
      else { official++; if (j.scenario?.shape !== 'smoke') nonSmoke++; }
      if (typeof j.k6_exit_code !== 'number') errors.push(`5 ${rr}/${x}: thiếu k6_exit_code`);
    }
    // 6
    for (const g of gateIssues({ root, feature: fe, hitl1: nfr.some((r) => r.approved === 'yes'), hitl2: official > 0, preflight: nonSmoke > 0 })) errors.push(`6 ${g}`);
  }
  return { errors, warns, features };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = process.argv[2];
  if (arg && !fs.existsSync(path.join('qa-runs', arg))) { console.error(`❌ Không có thư mục qa-runs/${arg}`); process.exit(1); }
  const res = checkDocs({ feature: arg });
  for (const e of res.errors) console.log(`❌ ${e}`);
  for (const w of res.warns) console.log(`⚠️  ${w}`);
  console.log(`check-docs: ${res.errors.length} lỗi, ${res.warns.length} cảnh báo (feature: ${res.features.join(', ') || 'chưa có qa-runs/'})`);
  process.exit(res.errors.length ? 1 : 0);
}
