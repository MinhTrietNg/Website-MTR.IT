#!/usr/bin/env node
// Kiểm tra dữ liệu luyện tập (lược đồ ở src/content/practice-types.ts):
//   <chuyên đề>/quizzes.json, <chuyên đề>/hints.json, <chuyên đề>/topic-extras.json
//   exams/<id>.json, playbook/<id>.json, diagnostic.json
// Cách dùng: node scripts/validate-practice.mjs [--root <thư mục nội dung>]
// Mặc định --root là src/content. File nào chưa có thì bỏ qua.
// Thoát mã 1 nếu có lỗi; cảnh báo không làm thất bại.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  checkExam,
  checkHints,
  checkQuizzes,
  checkTopicExtras,
  printPracticeReport,
} from './lib/practice-rules.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function readJson(file, errors) {
  try {
    return JSON.parse(readFileSync(file, 'utf8').replace(/^﻿/, ''));
  } catch (err) {
    errors.push(`${path.relative(ROOT, file)}: JSON không hợp lệ (${err.message}).`);
    return undefined;
  }
}

/** Đọc id chủ đề và id bài tập của một chuyên đề (lỗi đã do validate-content báo). */
function loadSubjectIds(dir) {
  const ids = { topics: new Set(), problems: new Set() };
  const sink = [];
  const roadmap = readJson(path.join(dir, 'roadmap.json'), sink);
  for (const t of Array.isArray(roadmap?.topics) ? roadmap.topics : [])
    if (typeof t?.id === 'string') ids.topics.add(t.id);
  const pFile = path.join(dir, 'problems.json');
  const problems = existsSync(pFile) ? readJson(pFile, sink) : undefined;
  for (const p of Array.isArray(problems?.problems) ? problems.problems : [])
    if (typeof p?.id === 'string') ids.problems.add(p.id);
  return ids;
}

const nonEmpty = (v) => typeof v === 'string' && v.trim().length > 0;

/** Mảng chuỗi không rỗng, độ dài trong [min, max]. */
function checkStringList(list, name, min, max, errors) {
  if (!Array.isArray(list)) {
    errors.push(`${name} phải là mảng.`);
    return;
  }
  if (list.length < min || list.length > max)
    errors.push(`${name} có ${list.length} mục (cần ${min === max ? min : `${min}–${max}`}).`);
  list.forEach((x, i) => {
    if (!nonEmpty(x)) errors.push(`${name}[${i}] rỗng hoặc không phải chuỗi.`);
  });
}

/** Cặp chuyên đề/chủ đề có trong roadmap.json. */
function topicExists(topicsBySubject, subject, topic) {
  return topicsBySubject.get(subject)?.has(topic) === true;
}

/** Kiểm một mẫu ăn điểm (PlaybookPattern). */
export function checkPlaybook(doc, { topicsBySubject, fileId }) {
  const errors = [];
  const warnings = [];
  const stats = { examples: 0 };
  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) {
    errors.push('file phải là một đối tượng PlaybookPattern.');
    return { errors, warnings, stats };
  }
  if (!nonEmpty(doc.id)) errors.push('thiếu id.');
  else if (fileId !== undefined && doc.id !== fileId)
    errors.push(`id "${doc.id}" khác tên file "${fileId}.json".`);
  if (!nonEmpty(doc.title)) errors.push('title rỗng.');
  if (!nonEmpty(doc.summary)) errors.push('summary rỗng.');
  checkStringList(doc.signals, 'signals', 2, 4, errors);
  checkStringList(doc.idea, 'idea', 2, 5, errors);
  checkStringList(doc.pitfalls, 'pitfalls', 2, 4, errors);
  if (!Array.isArray(doc.examples) || doc.examples.length === 0) errors.push('cần ít nhất một ví dụ (examples).');
  for (const [i, ex] of (Array.isArray(doc.examples) ? doc.examples : []).entries()) {
    stats.examples++;
    for (const k of ['statement', 'walkthrough', 'code', 'complexity'])
      if (!nonEmpty(ex?.[k])) errors.push(`examples[${i}].${k} rỗng.`);
    if (nonEmpty(ex?.code) && !/\bint\s+main\s*\(/.test(ex.code))
      errors.push(`examples[${i}].code không có hàm int main (cần chương trình đầy đủ).`);
  }
  if (!Array.isArray(doc.topics) || doc.topics.length === 0) errors.push('cần ít nhất một chủ đề liên quan (topics).');
  for (const [i, t] of (Array.isArray(doc.topics) ? doc.topics : []).entries()) {
    if (!nonEmpty(t?.subject) || !nonEmpty(t?.topic)) errors.push(`topics[${i}] thiếu subject hoặc topic.`);
    else if (!topicsBySubject.has(t.subject)) errors.push(`topics[${i}]: không có chuyên đề "${t.subject}".`);
    else if (!topicExists(topicsBySubject, t.subject, t.topic))
      errors.push(`topics[${i}]: chủ đề "${t.subject}/${t.topic}" không có trong roadmap.json.`);
  }
  return { errors, warnings, stats };
}

/** Kiểm bài chẩn đoán (diagnostic.json): đúng 10 câu, mức không giảm. */
export function checkDiagnostic(doc, topicsBySubject) {
  const errors = [];
  const warnings = [];
  const stats = { questions: 0 };
  const qs = doc?.questions;
  if (!Array.isArray(qs)) {
    errors.push('thiếu mảng questions.');
    return { errors, warnings, stats };
  }
  stats.questions = qs.length;
  if (qs.length !== 10) errors.push(`có ${qs.length} câu (cần đúng 10).`);
  const seen = new Set();
  let prevLevel = -Infinity;
  for (const [i, q] of qs.entries()) {
    const w = nonEmpty(q?.id) ? q.id : `questions[${i}]`;
    if (!nonEmpty(q?.id)) errors.push(`${w}: thiếu id.`);
    else if (seen.has(q.id)) errors.push(`${w}: id trùng.`);
    else seen.add(q.id);
    if (!nonEmpty(q?.prompt)) errors.push(`${w}: prompt rỗng.`);
    const ch = q?.choices;
    if (!Array.isArray(ch) || ch.length < 2 || ch.length > 5)
      errors.push(`${w}: cần 2–5 lựa chọn (có ${Array.isArray(ch) ? ch.length : 0}).`);
    else {
      if (ch.some((c) => !nonEmpty(c))) errors.push(`${w}: có lựa chọn rỗng.`);
      if (new Set(ch.map((c) => (typeof c === 'string' ? c.trim() : c))).size !== ch.length)
        errors.push(`${w}: các lựa chọn bị trùng.`);
      if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= ch.length)
        errors.push(`${w}: answer ${JSON.stringify(q.answer)} không phải chỉ số hợp lệ của choices.`);
    }
    if (!nonEmpty(q?.explain)) errors.push(`${w}: explain rỗng.`);
    if (!Number.isInteger(q?.level) || q.level < 1 || q.level > 5)
      errors.push(`${w}: level ${JSON.stringify(q?.level)} phải là số nguyên 1..5.`);
    else {
      if (q.level < prevLevel) errors.push(`${w}: level ${q.level} nhỏ hơn câu trước (${prevLevel}); mức không được giảm.`);
      prevLevel = q.level;
    }
    if (!nonEmpty(q?.subject) || !nonEmpty(q?.topic)) errors.push(`${w}: thiếu subject hoặc topic.`);
    else if (!topicsBySubject.has(q.subject)) errors.push(`${w}: không có chuyên đề "${q.subject}".`);
    else if (!topicExists(topicsBySubject, q.subject, q.topic))
      errors.push(`${w}: chủ đề "${q.subject}/${q.topic}" không có trong roadmap.json.`);
  }
  return { errors, warnings, stats };
}

/** Kiểm một file dữ liệu theo chuyên đề nếu có; trả về { ok, found }. */
function checkFile(file, label, check, summarize) {
  if (!existsSync(file)) return { ok: true, found: false };
  const errors = [];
  const doc = readJson(file, errors);
  const result = errors.length
    ? { errors, warnings: [], stats: {} }
    : check(doc);
  const ok = printPracticeReport(label, summarize(result.stats), result);
  return { ok, found: true };
}

function main(argv) {
  const i = argv.indexOf('--root');
  const contentDir = i >= 0 && argv[i + 1] ? path.resolve(argv[i + 1]) : path.join(ROOT, 'src', 'content');
  if (!existsSync(contentDir)) {
    console.log(`LỖI: không thấy thư mục ${contentDir}.`);
    return 1;
  }
  const subjects = readdirSync(contentDir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && existsSync(path.join(contentDir, d.name, 'roadmap.json')))
    .map((d) => d.name)
    .sort();

  let ok = true;
  let found = 0;
  const allTopics = new Set();
  const topicsBySubject = new Map();
  for (const s of subjects) {
    const dir = path.join(contentDir, s);
    const ids = loadSubjectIds(dir);
    topicsBySubject.set(s, ids.topics);
    for (const t of ids.topics) allTopics.add(t);
    const runs = [
      checkFile(
        path.join(dir, 'quizzes.json'),
        `${s}/quizzes`,
        (doc) => checkQuizzes(doc, ids.topics),
        (st) => `${st.quizzes ?? 0} bộ câu hỏi, ${st.questions ?? 0} câu.`,
      ),
      checkFile(
        path.join(dir, 'hints.json'),
        `${s}/hints`,
        (doc) => checkHints(doc, ids.problems),
        (st) => `${st.hints ?? 0} bài có gợi ý nhiều tầng.`,
      ),
      checkFile(
        path.join(dir, 'topic-extras.json'),
        `${s}/topic-extras`,
        (doc) => checkTopicExtras(doc, ids.topics),
        (st) => `${st.extras ?? 0} chủ đề có dữ liệu bổ sung.`,
      ),
    ];
    for (const r of runs) {
      ok = r.ok && ok;
      if (r.found) found++;
    }
  }

  // Kho đề: mỗi file exams/<id>.json là một bài; id duy nhất nhờ tên file
  const examsDir = path.join(contentDir, 'exams');
  const vizDir = path.join(contentDir, '..', 'visualizer', 'algorithms');
  const vizIds = existsSync(vizDir)
    ? new Set(readdirSync(vizDir).filter((f) => f.endsWith('.ts')).map((f) => f.replace(/\.ts$/, '')))
    : undefined;
  if (existsSync(examsDir)) {
    const seen = new Map();
    for (const f of readdirSync(examsDir).filter((n) => n.endsWith('.json')).sort()) {
      found++;
      const fileId = f.replace(/\.json$/, '');
      const errors = [];
      const exam = readJson(path.join(examsDir, f), errors);
      const result = errors.length
        ? { errors, warnings: [], stats: {} }
        : checkExam(exam, { topicIds: allTopics, vizIds, fileId });
      const id = exam?.id;
      if (typeof id === 'string') {
        if (seen.has(id)) result.errors.push(`id "${id}" trùng với ${seen.get(id)}.`);
        else seen.set(id, f);
      }
      ok = printPracticeReport(`exams/${fileId}`, `${result.stats.subtasks ?? 0} subtask.`, result) && ok;
    }
  }

  // Sổ tay ăn điểm: mỗi file playbook/<id>.json là một mẫu; id = tên file
  const playbookDir = path.join(contentDir, 'playbook');
  if (existsSync(playbookDir)) {
    const seen = new Map();
    for (const f of readdirSync(playbookDir).filter((n) => n.endsWith('.json')).sort()) {
      found++;
      const fileId = f.replace(/\.json$/, '');
      const errors = [];
      const doc = readJson(path.join(playbookDir, f), errors);
      const result = errors.length
        ? { errors, warnings: [], stats: {} }
        : checkPlaybook(doc, { topicsBySubject, fileId });
      const id = doc?.id;
      if (typeof id === 'string') {
        if (seen.has(id)) result.errors.push(`id "${id}" trùng với ${seen.get(id)}.`);
        else seen.set(id, f);
      }
      ok = printPracticeReport(`playbook/${fileId}`, `${result.stats.examples ?? 0} ví dụ.`, result) && ok;
    }
  }

  // Bài chẩn đoán đầu vào
  const diagFile = path.join(contentDir, 'diagnostic.json');
  const diag = checkFile(
    diagFile,
    'diagnostic',
    (doc) => checkDiagnostic(doc, topicsBySubject),
    (st) => `${st.questions ?? 0} câu.`,
  );
  ok = diag.ok && ok;
  if (diag.found) found++;

  if (found === 0) console.log('Chưa có dữ liệu luyện tập nào để kiểm tra.');
  else console.log(`[toàn bộ] ${found} file dữ liệu luyện tập: ${ok ? 'OK.' : 'CÓ LỖI.'}`);
  return ok ? 0 : 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2));
}
