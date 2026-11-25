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
  return ok ? 0 : 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2));
}
