#!/usr/bin/env node
// Kiểm tra dữ liệu luyện tập (lược đồ ở src/content/practice-types.ts):
//   <chuyên đề>/quizzes.json, <chuyên đề>/hints.json, <chuyên đề>/topic-extras.json
//   exams/<id>.json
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
  for (const s of subjects) {
    const dir = path.join(contentDir, s);
    const ids = loadSubjectIds(dir);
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

  if (found === 0) console.log('Chưa có dữ liệu luyện tập nào để kiểm tra.');
  else console.log(`[toàn bộ] ${found} file dữ liệu luyện tập: ${ok ? 'OK.' : 'CÓ LỖI.'}`);
  return ok ? 0 : 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2));
}
