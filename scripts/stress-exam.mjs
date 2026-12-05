#!/usr/bin/env node
// Máy đối chiếu trâu cho kho đề thi (lược đồ ở src/content/practice-types.ts).
//
// Cách dùng:
//   node scripts/stress-exam.mjs <id> [<id> ...] | --all
//        [--tests N] [--seed S] [--root <thư mục nội dung>] [--jobs J]
//        [--time-limit MS] [--keep] [--strict]
//
// Mỗi đề <root>/exams/<id>.json cần thư mục phụ trợ <root>/exams/<id>/ gồm:
//   brute.cpp    lời giải vét cạn đúng hiển nhiên (đọc stdin, in stdout);
//   gen.cpp      sinh test: `gen <chỉ số subtask từ 1> <seed>`, in test ra stdout,
//                test phải nằm trong ràng buộc của subtask đó;
//   checker.cpp  (tùy chọn, khi đáp án không duy nhất):
//                `checker <input> <output chuẩn> <output thí sinh>`, thoát 0 nếu đúng.
// Lời giải của từng subtask lấy từ `subtasks[k].solution.code`.
//
// Với subtask k (từ 1): sinh N test bằng gen(k, seed + i), i = 0..N-1; chạy brute,
// lời giải subtask k và lời giải đầy đủ (subtask cuối); không chạy lời giải các
// subtask ở giữa vì miền subtask không nhất thiết lồng nhau; so output sau khi bỏ khoảng trắng cuối dòng, hoặc gọi
// checker. Gặp sai thì in phản ví dụ có chỉ số nhỏ nhất (gen nên sinh test nhỏ để
// phản ví dụ dễ đọc).
//
// Giới hạn thời gian: lời giải dùng --time-limit, nếu không có thì `limits.timeMs`
// của đề, nếu không có nữa thì 5000 ms; gen, brute, checker được max(5000, 2 × mức đó).
// Mặc định chạy song song (--jobs, mặc định min(12, số lõi)); lời giải vượt giới hạn
// khi song song được chạy lại một mình với giới hạn thật rồi mới báo quá thời gian.
// --jobs 1 để chạy tuần tự, đo thời gian chặt như trước.
// Mọi file biên dịch nằm trong thư mục tạm của hệ điều hành, xóa khi xong (trừ --keep).
//
// Mã thoát: 0 nếu không đề nào sai; 1 nếu có đề sai, lỗi biên dịch hoặc lỗi dữ liệu;
// đề thiếu brute.cpp/gen.cpp được báo "CHƯA KIỂM" và chỉ làm thất bại khi có --strict
// hoặc khi đề tự khai `verification: "doi-chieu-trau"`.
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  EXE,
  clip,
  compileCpp,
  firstFailure,
  normalizeOutput,
  runProgram,
} from './lib/stress-run.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_TIME_MS = 5000;

/** Đọc tham số dòng lệnh. */
function parseArgs(argv) {
  const opts = {
    ids: [],
    all: false,
    tests: 300,
    seed: 1,
    root: path.join(ROOT, 'src', 'content'),
    // Trên Windows mỗi lần tạo tiến trình tốn ~55 ms nhưng phần lớn là chờ, nên
    // chạy song song nhanh gấp ~4-5 lần. Thời gian đo khi song song bị phồng, nên
    // test vượt giới hạn được chạy lại một mình trước khi kết luận quá thời gian.
    jobs: Math.max(1, Math.min(12, os.availableParallelism())),
    timeLimit: undefined,
    keep: false,
    strict: false,
  };
  const num = (name, v) => {
    const n = Number(v);
    if (!Number.isInteger(n) || n < 0) throw new Error(`${name} phải là số nguyên >= 0.`);
    return n;
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const val = () => {
      if (i + 1 >= argv.length) throw new Error(`${a} thiếu giá trị.`);
      return argv[++i];
    };
    if (a === '--all') opts.all = true;
    else if (a === '--tests') opts.tests = num(a, val());
    else if (a === '--seed') opts.seed = num(a, val());
    else if (a === '--root') opts.root = path.resolve(val());
    else if (a === '--jobs') opts.jobs = Math.max(1, num(a, val()));
    else if (a === '--time-limit') opts.timeLimit = num(a, val());
    else if (a === '--keep') opts.keep = true;
    else if (a === '--strict') opts.strict = true;
    else if (a.startsWith('--')) throw new Error(`không hiểu tham số ${a}.`);
    else opts.ids.push(a.replace(/\.json$/, ''));
  }
  if (!opts.all && opts.ids.length === 0)
    throw new Error('cần id đề hoặc --all. Ví dụ: node scripts/stress-exam.mjs tong-doan');
  return opts;
}

/**
 * Chuẩn bị một đề: đọc JSON, kiểm file phụ trợ, biên dịch.
 * @returns {Promise<{ status: 'ready'|'unchecked'|'error', reason?: string, ... }>}
 */
async function prepareExam(examsDir, id, workDir) {
  const file = path.join(examsDir, `${id}.json`);
  if (!existsSync(file)) return { status: 'error', reason: `không thấy ${file}.` };
  let exam;
  try {
    exam = JSON.parse(readFileSync(file, 'utf8').replace(/^﻿/, ''));
  } catch (e) {
    return { status: 'error', reason: `JSON không hợp lệ (${e.message}).` };
  }
  const subtasks = Array.isArray(exam?.subtasks) ? exam.subtasks : [];
  if (subtasks.length === 0) return { status: 'error', exam, reason: 'đề không có subtask.' };
  const noCode = subtasks.findIndex((st) => typeof st?.solution?.code !== 'string' || !st.solution.code.trim());
  if (noCode >= 0)
    return { status: 'error', exam, reason: `subtask ${subtasks[noCode]?.id ?? noCode + 1} thiếu solution.code.` };

  const aux = path.join(examsDir, id);
  const missing = ['brute.cpp', 'gen.cpp'].filter((f) => !existsSync(path.join(aux, f)));
  if (missing.length)
    return {
      status: 'unchecked',
      exam,
      reason: `thiếu ${missing.join(', ')} trong ${path.relative(ROOT, aux) || aux}.`,
    };

  // Biên dịch song song: brute, gen, checker (nếu có), lời giải từng subtask
  const dir = mkdtempSync(path.join(workDir, `${id}-`));
  const units = [
    { name: 'brute.cpp', src: path.join(aux, 'brute.cpp'), exe: path.join(dir, `brute${EXE}`) },
    { name: 'gen.cpp', src: path.join(aux, 'gen.cpp'), exe: path.join(dir, `gen${EXE}`) },
  ];
  const hasChecker = existsSync(path.join(aux, 'checker.cpp'));
  if (hasChecker)
    units.push({ name: 'checker.cpp', src: path.join(aux, 'checker.cpp'), exe: path.join(dir, `checker${EXE}`) });
  subtasks.forEach((st, k) => {
    const src = path.join(dir, `sol${k + 1}.cpp`);
    writeFileSync(src, st.solution.code);
    units.push({ name: `lời giải ${st.id}`, src, exe: path.join(dir, `sol${k + 1}${EXE}`) });
  });
  const results = await Promise.all(units.map((u) => compileCpp(u.src, u.exe)));
  const bad = results.findIndex((r) => !r.ok);
  if (bad >= 0)
    return { status: 'error', exam, reason: `lỗi biên dịch ${units[bad].name}:\n${clip(results[bad].log, 1500)}` };

  const exe = Object.fromEntries(units.map((u) => [u.name, u.exe]));
  return {
    status: 'ready',
    exam,
    dir,
    brute: exe['brute.cpp'],
    gen: exe['gen.cpp'],
    checker: hasChecker ? exe['checker.cpp'] : undefined,
    sols: subtasks.map((st, k) => ({ id: st.id, exe: path.join(dir, `sol${k + 1}${EXE}`) })),
  };
}

/** So một output thí sinh với output chuẩn; trả về null nếu đúng, ngược lại lý do. */
async function judge(prep, caseTag, input, expected, got, auxMs) {
  if (!prep.checker)
    return normalizeOutput(expected) === normalizeOutput(got) ? null : 'sai output';
  const base = path.join(prep.dir, caseTag);
  writeFileSync(`${base}.in`, input);
  writeFileSync(`${base}.ans`, expected);
  writeFileSync(`${base}.out`, got);
  const r = await runProgram(prep.checker, [`${base}.in`, `${base}.ans`, `${base}.out`], { timeMs: auxMs });
  rmSync(`${base}.in`, { force: true });
  rmSync(`${base}.ans`, { force: true });
  rmSync(`${base}.out`, { force: true });
  if (r.status === 'ok') return null;
  if (r.status === 'tle') return 'checker quá thời gian';
  return `checker báo sai${r.stdout || r.stderr ? `: ${clip((r.stdout + r.stderr).trim(), 300)}` : ''}`;
}

/**
 * Lời giải được chạy trên test của subtask k (từ 0): lời giải của chính subtask
 * đó và lời giải đầy đủ (subtask cuối). Không chạy các subtask ở giữa vì miền
 * subtask không nhất thiết lồng nhau: lời giải subtask 3 có thể dựa vào tính chất
 * riêng của subtask 3 và sai đúng cách trên test subtask 2.
 */
function solutionsFor(prep, k) {
  const own = prep.sols[k];
  const full = prep.sols.at(-1);
  return own === full ? [own] : [own, full];
}

/**
 * Kiểm subtask k (từ 0) trên N test. Trả về phản ví dụ đầu tiên hoặc undefined.
 */
async function stressSubtask(prep, k, opts, solMs, auxMs) {
  const sols = solutionsFor(prep, k);
  // Chạy song song thì thời gian thực bị phồng (tạo tiến trình trên Windows tốn
  // 50+ ms và tranh CPU), nên khi song song chỉ giết ở mức nới rộng; test nào
  // vượt solMs bị coi là "nghi quá thời gian" và được chạy lại một mình bên dưới.
  const par = opts.jobs > 1;
  const killSol = par ? 3 * solMs + 2000 : solMs;
  const killAux = par ? 2 * auxMs : auxMs;
  const task = async (i) => {
    const seed = opts.seed + i;
    const g = await runProgram(prep.gen, [String(k + 1), String(seed)], { timeMs: killAux });
    if (g.status !== 'ok')
      return { seed, who: 'gen', reason: g.status === 'tle' ? 'quá thời gian' : `thoát mã ${g.code}`, input: '', detail: g.stderr };
    const input = g.stdout;
    // brute và các lời giải độc lập nhau: chạy cùng lúc rồi mới so
    const pBrute = runProgram(prep.brute, [], { input, timeMs: killAux });
    const pSols = sols.map((s) => runProgram(s.exe, [], { input, timeMs: killSol }));
    const b = await pBrute;
    const runs = await Promise.all(pSols);
    if (b.status !== 'ok')
      return { seed, who: 'brute', reason: b.status === 'tle' ? 'quá thời gian' : `thoát mã ${b.code}`, input, detail: b.stderr };
    for (let j = 0; j < sols.length; j++) {
      const r = runs[j];
      const who = `lời giải ${sols[j].id}`;
      if (r.status === 'tle' || r.ms > solMs)
        return { seed, who, reason: `quá thời gian (> ${solMs} ms)`, input, expected: b.stdout, suspect: j, ms: r.ms };
      if (r.status === 're')
        return { seed, who, reason: `lỗi chạy, thoát mã ${r.code}`, input, expected: b.stdout, got: r.stdout, detail: r.stderr };
      const verdict = await judge(prep, `case-${k + 1}-${i}-${j}`, input, b.stdout, r.stdout, auxMs);
      if (verdict) return { seed, who, reason: verdict, input, expected: b.stdout, got: r.stdout };
    }
    return undefined;
  };

  let start = 0;
  while (start < opts.tests) {
    const fail = await firstFailure(opts.tests - start, opts.jobs, (i) => task(start + i));
    if (!fail) return undefined;
    const index = start + fail.index;
    const f = fail.value;
    if (f.suspect === undefined || !par) return { index, value: f };
    // Lúc này không còn tiến trình nào khác: chạy lại một mình với giới hạn thật,
    // rồi kiểm tiếp các lời giải còn lại của test đó.
    let again;
    for (let j = f.suspect; j < sols.length && !again; j++) {
      const r = await runProgram(sols[j].exe, [], { input: f.input, timeMs: solMs });
      const who = `lời giải ${sols[j].id}`;
      if (r.status === 'tle')
        again = { seed: f.seed, who, reason: `quá thời gian (> ${solMs} ms, đã chạy lại một mình)`, input: f.input, expected: f.expected };
      else if (r.status === 're')
        again = { seed: f.seed, who, reason: `lỗi chạy, thoát mã ${r.code}`, input: f.input, expected: f.expected, got: r.stdout, detail: r.stderr };
      else {
        const verdict = await judge(prep, `re-${k + 1}-${index}-${j}`, f.input, f.expected, r.stdout, auxMs);
        if (verdict) again = { seed: f.seed, who, reason: verdict, input: f.input, expected: f.expected, got: r.stdout };
      }
    }
    if (again) return { index, value: again };
    start = index + 1;
  }
  return undefined;
}

/** In một phản ví dụ. */
function printCounterexample(id, st, k, fail) {
  const { index, value: f } = fail;
  console.log(`\n=== PHẢN VÍ DỤ: đề ${id}, subtask ${st.id} (k = ${k + 1}), test #${index + 1}, seed ${f.seed}`);
  console.log(`Nguồn lỗi: ${f.who}: ${f.reason}.`);
  console.log(`Tạo lại test: gen ${k + 1} ${f.seed}`);
  console.log('--- input');
  console.log(clip(f.input || '(trống)').trimEnd());
  if (f.expected !== undefined) {
    console.log('--- output mong đợi (brute)');
    console.log(clip(f.expected).trimEnd() || '(trống)');
  }
  if (f.got !== undefined) {
    console.log(`--- output nhận được (${f.who})`);
    console.log(clip(f.got).trimEnd() || '(trống)');
  }
  if (f.detail && f.detail.trim()) {
    console.log('--- stderr');
    console.log(clip(f.detail, 800).trimEnd());
  }
  console.log('===');
}

/** In bảng tổng kết dạng cột thẳng hàng. */
function printTable(rows) {
  const head = ['Đề', 'Subtask', 'Số test', 'Kết quả'];
  const all = [head, ...rows.map((r) => [r.exam, r.subtask, r.tests, r.result])];
  const width = head.map((_, c) => Math.max(...all.map((r) => String(r[c]).length)));
  const line = (r) => r.map((cell, c) => String(cell).padEnd(width[c])).join(' | ').trimEnd();
  console.log(`\n${line(head)}`);
  console.log(width.map((w) => '-'.repeat(w)).join('-+-'));
  for (const r of all.slice(1)) console.log(line(r));
}

async function main(argv) {
  let opts;
  try {
    opts = parseArgs(argv);
  } catch (e) {
    console.log(`LỖI: ${e.message}`);
    return 1;
  }
  const examsDir = path.join(opts.root, 'exams');
  let ids = opts.ids;
  if (opts.all) {
    ids = existsSync(examsDir)
      ? readdirSync(examsDir).filter((f) => f.endsWith('.json')).map((f) => f.replace(/\.json$/, '')).sort()
      : [];
    if (ids.length === 0) {
      console.log(`Chưa có đề nào trong ${examsDir}.`);
      return 0;
    }
  }

  const workDir = mkdtempSync(path.join(os.tmpdir(), 'stress-exam-'));
  const t0 = performance.now();
  const rows = [];
  let failed = false;
  console.log(`Đối chiếu trâu: ${ids.length} đề, ${opts.tests} test/subtask, seed ${opts.seed}, ${opts.jobs} luồng.`);
  try {
    for (const id of ids) {
      const prep = await prepareExam(examsDir, id, workDir);
      const strict = opts.strict || prep.exam?.verification === 'doi-chieu-trau';
      if (prep.status === 'error') {
        console.log(`\n[${id}] LỖI: ${prep.reason}`);
        rows.push({ exam: id, subtask: '-', tests: 0, result: 'LỖI (xem trên)' });
        failed = true;
        continue;
      }
      if (prep.status === 'unchecked') {
        console.log(`\n[${id}] CHƯA KIỂM: ${prep.reason}`);
        if (prep.exam?.verification === 'doi-chieu-trau')
          console.log(`[${id}] đề khai verification "doi-chieu-trau" nhưng không có trâu để kiểm.`);
        rows.push({ exam: id, subtask: '-', tests: 0, result: 'CHƯA KIỂM (thiếu brute/gen)' });
        if (strict) failed = true;
        continue;
      }
      const solMs = opts.timeLimit ?? prep.exam.limits?.timeMs ?? DEFAULT_TIME_MS;
      const auxMs = Math.max(DEFAULT_TIME_MS, 2 * solMs);
      const subtasks = prep.exam.subtasks;
      for (let k = 0; k < subtasks.length; k++) {
        const st = subtasks[k];
        const ts = performance.now();
        const fail = await stressSubtask(prep, k, opts, solMs, auxMs);
        const sec = ((performance.now() - ts) / 1000).toFixed(1);
        const checked = solutionsFor(prep, k).map((s) => s.id).join(', ');
        if (fail) {
          failed = true;
          printCounterexample(id, st, k, fail);
          rows.push({
            exam: id,
            subtask: st.id,
            tests: fail.index + 1,
            result: `SAI: ${fail.value.who} (test #${fail.index + 1}, seed ${fail.value.seed})`,
          });
        } else {
          rows.push({ exam: id, subtask: st.id, tests: opts.tests, result: `OK [${checked}] ${sec}s` });
        }
      }
    }
  } finally {
    if (opts.keep) console.log(`\nGiữ thư mục tạm: ${workDir}`);
    else rmSync(workDir, { recursive: true, force: true });
  }

  printTable(rows);
  const total = ((performance.now() - t0) / 1000).toFixed(1);
  console.log(`\n[toàn bộ] ${ids.length} đề, ${total}s: ${failed ? 'CÓ LỖI.' : 'OK.'}`);
  return failed ? 1 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = await main(process.argv.slice(2));
}
