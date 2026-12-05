#!/usr/bin/env node
// Kiểm tra src/content/<chuyên đề>/roadmap.json và problems.json.
// Cách dùng: node scripts/validate-content.mjs [--subject graph]
// Không có --subject: kiểm tra mọi thư mục chuyên đề có roadmap.json.
// Thoát mã 1 nếu có lỗi; cảnh báo không làm thất bại.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkContent, printReport } from './lib/content-rules.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CONTENT_DIR = path.join(ROOT, 'src', 'content');

function readJson(file, errors) {
  if (!existsSync(file)) {
    errors.push(`Không tìm thấy ${path.relative(ROOT, file)}.`);
    return undefined;
  }
  try {
    return JSON.parse(readFileSync(file, 'utf8').replace(/^﻿/, ''));
  } catch (err) {
    errors.push(`${path.relative(ROOT, file)}: JSON không hợp lệ (${err.message}).`);
    return undefined;
  }
}

/** Kiểm tra một chuyên đề; trả về true nếu không lỗi. */
export function validateSubject(subject) {
  const dir = path.join(CONTENT_DIR, subject);
  const errors = [];
  const roadmap = readJson(path.join(dir, 'roadmap.json'), errors);
  const problems = readJson(path.join(dir, 'problems.json'), errors);
  if (errors.length) {
    return printReport(subject, {
      errors,
      warnings: [],
      stats: { stages: 0, topics: 0, problems: 0 },
    });
  }
  const result = checkContent(roadmap, problems, {
    topicsDir: path.join(dir, 'topics'),
  });
  return printReport(subject, result);
}

/**
 * Id chủ đề phải duy nhất trên mọi chuyên đề vì mô phỏng tra theo id chủ đề.
 * Đồng thời báo mô phỏng không gắn với chủ đề nào.
 */
/** Id mô phỏng được các subtask trong `src/content/exams/*.json` khai báo. */
function examSimIds() {
  const ids = new Set();
  const dir = path.join(CONTENT_DIR, 'exams');
  if (!existsSync(dir)) return ids;
  for (const f of readdirSync(dir).filter((n) => n.endsWith('.json'))) {
    try {
      const exam = JSON.parse(readFileSync(path.join(dir, f), 'utf8'));
      for (const st of Array.isArray(exam.subtasks) ? exam.subtasks : []) {
        if (typeof st?.visualization === 'string') ids.add(st.visualization);
      }
    } catch {
      // File bài hỏng do validate:practice báo; ở đây chỉ cần bỏ qua.
    }
  }
  return ids;
}

function checkGlobalIds(subjects) {
  const owner = new Map();
  let ok = true;
  for (const s of subjects) {
    let topics = [];
    try {
      const doc = JSON.parse(
        readFileSync(path.join(CONTENT_DIR, s, 'roadmap.json'), 'utf8'),
      );
      topics = Array.isArray(doc.topics) ? doc.topics : [];
    } catch {
      continue; // lỗi đọc file đã được báo ở bước kiểm tra từng chuyên đề
    }
    for (const t of topics) {
      if (owner.has(t.id)) {
        console.log(`  LỖI: id "${t.id}" trùng giữa "${owner.get(t.id)}" và "${s}".`);
        ok = false;
      } else owner.set(t.id, s);
    }
  }
  const vizDir = path.join(CONTENT_DIR, '..', 'visualizer', 'algorithms');
  if (existsSync(vizDir)) {
    const examSims = examSimIds();
    for (const f of readdirSync(vizDir)) {
      const id = f.replace(/\.ts$/, '');
      if (!f.endsWith('.ts') || owner.has(id)) continue;
      // Mô phỏng riêng của kho đề (exam-*.ts) không gắn với chủ đề mà gắn với một
      // subtask; chỉ cảnh báo khi không bài nào khai báo nó.
      if (id.startsWith('exam-')) {
        if (!examSims.has(id))
          console.log(`  CẢNH BÁO: mô phỏng "${f}" chưa được subtask nào trong kho đề khai báo.`);
        continue;
      }
      console.log(`  CẢNH BÁO: mô phỏng "${f}" không khớp id chủ đề nào.`);
    }
  }
  console.log(
    `[toàn bộ] ${subjects.length} chuyên đề, ${owner.size} chủ đề: ` +
      (ok ? 'id duy nhất.' : 'CÓ ID TRÙNG.'),
  );
  return ok;
}

function main(argv) {
  const i = argv.indexOf('--subject');
  const subjects =
    i >= 0 && argv[i + 1]
      ? [argv[i + 1]]
      : readdirSync(CONTENT_DIR, { withFileTypes: true })
          .filter((d) => d.isDirectory())
          .map((d) => d.name)
          .filter((name) => existsSync(path.join(CONTENT_DIR, name, 'roadmap.json')))
          .sort();
  if (subjects.length === 0) {
    console.log('Không có chuyên đề nào để kiểm tra.');
    return 0;
  }
  let ok = true;
  for (const s of subjects) ok = validateSubject(s) && ok;
  if (subjects.length > 1) ok = checkGlobalIds(subjects) && ok;
  return ok ? 0 : 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2));
}
