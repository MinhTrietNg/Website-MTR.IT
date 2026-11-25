#!/usr/bin/env node
// Nhập dữ liệu roadmap + bài tập từ file nguồn vào src/content/<chuyên đề>/.
//
// Cách dùng:
//   node scripts/import-content.mjs <roadmap.json> <problems.json> [tùy chọn]
// Tùy chọn:
//   --subject <id>  thư mục đích trong src/content (mặc định: graph)
//   --dry-run       chỉ chuẩn hoá và báo cáo, không ghi file
//   --force         vẫn ghi file dù dữ liệu sau chuẩn hoá còn lỗi
//
// Chuẩn hoá: cắt khoảng trắng mọi chuỗi; http:// -> https://; bỏ phần tử
// trùng trong prerequisites; sắp xếp ổn định (stage theo order, topic theo
// stage rồi order, bài tập theo thứ tự topic rồi độ khó); bỏ bài trùng URL;
// bỏ bài có topic không tồn tại. Mặc định KHÔNG ghi nếu còn lỗi.
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkContent, printReport, PROBLEM_DIFFICULTY } from './lib/content-rules.mjs';
import { validateSubject } from './validate-content.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const STAGE_KEYS = ['id', 'title', 'goal', 'order'];
const TOPIC_KEYS = [
  'id', 'title', 'stage', 'order', 'prerequisites', 'difficulty',
  'hsgRelevance', 'estimatedHours', 'summary', 'intuition', 'keyIdeas',
  'complexity', 'pitfalls', 'visualizationIdea', 'references',
];
const PROBLEM_KEYS = [
  'id', 'title', 'source', 'url', 'topic', 'difficulty', 'summaryVi',
  'hintVi', 'verified',
];

const warnings = [];
const warn = (msg) => warnings.push(msg);

function fail(msg) {
  console.error(`LỖI: ${msg}`);
  process.exit(1);
}

function parseArgs(argv) {
  const opts = { subject: 'graph', dryRun: false, force: false, files: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--subject') opts.subject = argv[++i];
    else if (a === '--dry-run') opts.dryRun = true;
    else if (a === '--force') opts.force = true;
    else if (a === '-h' || a === '--help') opts.help = true;
    else if (a.startsWith('--')) fail(`Tùy chọn không hợp lệ: ${a}`);
    else opts.files.push(a);
  }
  return opts;
}

function readJson(file) {
  const abs = path.resolve(file);
  if (!existsSync(abs)) fail(`Không tìm thấy file ${file}`);
  try {
    return JSON.parse(readFileSync(abs, 'utf8').replace(/^﻿/, ''));
  } catch (err) {
    fail(`${file}: JSON không hợp lệ (${err.message})`);
  }
}

/** Cắt khoảng trắng mọi chuỗi, đệ quy. */
function trimDeep(v) {
  if (typeof v === 'string') return v.trim();
  if (Array.isArray(v)) return v.map(trimDeep);
  if (v && typeof v === 'object') {
    const out = {};
    for (const [k, val] of Object.entries(v)) out[k.trim()] = trimDeep(val);
    return out;
  }
  return v;
}

/** Sắp xếp khoá theo thứ tự chuẩn, khoá lạ giữ ở cuối. */
function orderKeys(obj, keys) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return obj;
  const out = {};
  for (const k of keys) if (k in obj) out[k] = obj[k];
  for (const k of Object.keys(obj)) if (!(k in out)) out[k] = obj[k];
  return out;
}

function toNumber(v) {
  if (typeof v === 'string' && v !== '' && Number.isFinite(Number(v))) return Number(v);
  return v;
}

function fixUrl(url, where) {
  if (typeof url !== 'string') return url;
  if (url.startsWith('http://')) {
    warn(`${where}: đổi http:// thành https://.`);
    return `https://${url.slice('http://'.length)}`;
  }
  return url;
}

/** Khoá so trùng URL: bỏ fragment, '/' cuối và chữ hoa ở host. */
function urlKey(url) {
  try {
    const u = new URL(url);
    u.hash = '';
    u.hostname = u.hostname.toLowerCase().replace(/^www\./, '');
    return u.toString().replace(/\/$/, '');
  } catch {
    return url;
  }
}

function normalizeRoadmap(raw) {
  const src = trimDeep(raw);
  if (!src || typeof src !== 'object' || Array.isArray(src))
    fail('roadmap nguồn phải là object { stages, topics }.');
  if (!Array.isArray(src.stages) || !Array.isArray(src.topics))
    fail('roadmap nguồn phải có mảng stages và topics.');

  const stages = src.stages
    .map((s) => orderKeys({ ...s, order: toNumber(s.order), goal: s.goal ?? '' }, STAGE_KEYS))
    .map((s, i) => ({ s, i }))
    .sort((a, b) => (a.s.order ?? 0) - (b.s.order ?? 0) || a.i - b.i)
    .map(({ s }) => s);
  const stageOrder = new Map(stages.map((s) => [s.id, s.order]));

  const topics = src.topics
    .map((t) => {
      const where = `topic "${t.id}"`;
      const prereq = Array.isArray(t.prerequisites) ? t.prerequisites : [];
      const uniq = [...new Set(prereq.filter((p) => typeof p === 'string' && p))];
      if (uniq.length !== prereq.length) warn(`${where}: bỏ prerequisite trùng/rỗng.`);
      const references = Array.isArray(t.references)
        ? t.references.map((r, j) =>
            orderKeys({ ...r, url: fixUrl(r?.url, `${where} references[${j}]`) }, ['label', 'url']),
          )
        : [];
      return orderKeys(
        {
          ...t,
          order: toNumber(t.order),
          difficulty: toNumber(t.difficulty),
          estimatedHours: toNumber(t.estimatedHours),
          prerequisites: uniq,
          keyIdeas: t.keyIdeas ?? [],
          pitfalls: t.pitfalls ?? [],
          references,
        },
        TOPIC_KEYS,
      );
    })
    .map((t, i) => ({ t, i }))
    .sort(
      (a, b) =>
        (stageOrder.get(a.t.stage) ?? Infinity) - (stageOrder.get(b.t.stage) ?? Infinity) ||
        (a.t.order ?? 0) - (b.t.order ?? 0) ||
        a.i - b.i,
    )
    .map(({ t }) => t);

  return { stages, topics };
}

function normalizeProblems(raw, roadmap) {
  const src = trimDeep(raw);
  const list = Array.isArray(src) ? src : src?.problems;
  if (!Array.isArray(list))
    fail('problems nguồn phải là mảng hoặc object { "problems": [...] }.');

  const topicRank = new Map(roadmap.topics.map((t, i) => [t.id, i]));
  const seenUrl = new Map();
  const usedIds = new Set();
  const kept = [];
  let droppedDup = 0;
  let droppedTopic = 0;

  list.forEach((p0, i) => {
    if (!p0 || typeof p0 !== 'object') {
      warn(`problem[${i}]: không phải object, bỏ qua.`);
      return;
    }
    const label = p0.id || p0.title || `#${i}`;
    const where = `problem "${label}"`;
    const p = { ...p0, url: fixUrl(p0.url, where) };

    if (!topicRank.has(p.topic)) {
      warn(`${where}: topic "${p.topic}" không tồn tại, bỏ bài.`);
      droppedTopic++;
      return;
    }
    const key = urlKey(p.url);
    if (seenUrl.has(key)) {
      warn(`${where}: trùng URL với "${seenUrl.get(key)}", bỏ bài.`);
      droppedDup++;
      return;
    }
    if (typeof p.difficulty === 'string') p.difficulty = p.difficulty.toLowerCase();
    if (p.verified === undefined) p.verified = false;
    else if (p.verified === 'true' || p.verified === 'false') p.verified = p.verified === 'true';

    // id trùng nhưng URL khác: thêm hậu tố để giữ cả hai bài
    if (typeof p.id === 'string' && p.id && usedIds.has(p.id)) {
      let n = 2;
      while (usedIds.has(`${p.id}-${n}`)) n++;
      warn(`${where}: id trùng, đổi thành "${p.id}-${n}".`);
      p.id = `${p.id}-${n}`;
    }
    if (typeof p.id === 'string' && p.id) usedIds.add(p.id);

    seenUrl.set(key, p.id || label);
    kept.push({ p: orderKeys(p, PROBLEM_KEYS), i });
  });

  const diffRank = (d) => {
    const r = PROBLEM_DIFFICULTY.indexOf(d);
    return r < 0 ? PROBLEM_DIFFICULTY.length : r;
  };
  kept.sort(
    (a, b) =>
      topicRank.get(a.p.topic) - topicRank.get(b.p.topic) ||
      diffRank(a.p.difficulty) - diffRank(b.p.difficulty) ||
      a.i - b.i,
  );
  return {
    doc: { problems: kept.map(({ p }) => p) },
    total: list.length,
    droppedDup,
    droppedTopic,
  };
}

/** Ghi qua file tạm rồi đổi tên để không để lại file ghi dở. */
function writeJsonAtomic(file, data) {
  const tmp = `${file}.tmp`;
  writeFileSync(tmp, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
  renameSync(tmp, file);
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help || opts.files.length !== 2) {
    console.log(
      'Cách dùng: node scripts/import-content.mjs <roadmap.json> <problems.json>' +
        ' [--subject graph] [--dry-run] [--force]',
    );
    process.exit(opts.help ? 0 : 1);
  }
  if (!/^[a-z0-9-]+$/.test(opts.subject)) fail(`--subject không hợp lệ: ${opts.subject}`);
  const destDir = path.join(ROOT, 'src', 'content', opts.subject);
  if (!existsSync(destDir)) fail(`Không có thư mục ${path.relative(ROOT, destDir)}`);

  const [roadmapFile, problemsFile] = opts.files;
  const roadmap = normalizeRoadmap(readJson(roadmapFile));
  const { doc: problems, total, droppedDup, droppedTopic } = normalizeProblems(
    readJson(problemsFile),
    roadmap,
  );

  console.log(`Nguồn: ${roadmap.stages.length} stage, ${roadmap.topics.length} topic, ${total} bài tập.`);
  console.log(
    `Giữ ${problems.problems.length} bài; bỏ ${droppedDup} bài trùng URL, ` +
      `${droppedTopic} bài có topic không tồn tại.`,
  );
  for (const w of warnings) console.log(`  CẢNH BÁO: ${w}`);

  const check = checkContent(roadmap, problems, { topicsDir: path.join(destDir, 'topics') });
  const ok = printReport('kiểm tra trước khi ghi', check);

  if (opts.dryRun) {
    console.log('--dry-run: không ghi file.');
    process.exit(ok ? 0 : 1);
  }
  if (!ok && !opts.force) {
    console.log('Không ghi file vì còn lỗi. Sửa dữ liệu nguồn hoặc dùng --force.');
    process.exit(1);
  }

  writeJsonAtomic(path.join(destDir, 'roadmap.json'), roadmap);
  writeJsonAtomic(path.join(destDir, 'problems.json'), problems);
  console.log(`Đã ghi ${path.relative(ROOT, destDir)}/roadmap.json và problems.json.`);

  // Kiểm tra lại đúng file đã ghi trên đĩa
  process.exit(validateSubject(opts.subject) ? 0 : 1);
}

main();
