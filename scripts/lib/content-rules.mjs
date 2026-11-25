// Luật kiểm tra dữ liệu roadmap/problems, dùng chung cho validate và import.
import { existsSync } from 'node:fs';
import path from 'node:path';

export const HSG_RELEVANCE = ['core', 'important', 'advanced'];
export const PROBLEM_DIFFICULTY = ['easy', 'medium', 'hard'];

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isNonEmptyStr = (v) => typeof v === 'string' && v.trim().length > 0;

/**
 * Kiểm tra roadmap + problems trong bộ nhớ.
 * @param {unknown} roadmap
 * @param {unknown} problemsDoc
 * @param {{ topicsDir?: string }} [opts] thư mục topics/ để cảnh báo thiếu file
 * @returns {{ errors: string[], warnings: string[], stats: object }}
 */
export function checkContent(roadmap, problemsDoc, opts = {}) {
  const errors = [];
  const warnings = [];
  const stats = { stages: 0, topics: 0, problems: 0 };

  if (!isObj(roadmap)) {
    errors.push('roadmap: phải là object { stages, topics }.');
    return { errors, warnings, stats };
  }
  const stages = Array.isArray(roadmap.stages) ? roadmap.stages : null;
  const topics = Array.isArray(roadmap.topics) ? roadmap.topics : null;
  if (!stages) errors.push('roadmap.stages: phải là mảng.');
  if (!topics) errors.push('roadmap.topics: phải là mảng.');
  if (!stages || !topics) return { errors, warnings, stats };
  stats.stages = stages.length;
  stats.topics = topics.length;

  // Stage
  const stageIds = new Set();
  stages.forEach((s, i) => {
    const where = `stage[${i}]${isObj(s) && s.id ? ` "${s.id}"` : ''}`;
    if (!isObj(s)) return errors.push(`${where}: không phải object.`);
    if (!isNonEmptyStr(s.id)) errors.push(`${where}: thiếu id.`);
    else if (stageIds.has(s.id)) errors.push(`${where}: id stage bị trùng.`);
    else stageIds.add(s.id);
    if (!isNonEmptyStr(s.title)) errors.push(`${where}: thiếu title.`);
    if (!Number.isFinite(s.order)) errors.push(`${where}: order phải là số.`);
  });

  // Topic
  const topicIds = new Set();
  topics.forEach((t, i) => {
    const where = `topic[${i}]${isObj(t) && t.id ? ` "${t.id}"` : ''}`;
    if (!isObj(t)) return errors.push(`${where}: không phải object.`);
    if (!isNonEmptyStr(t.id)) errors.push(`${where}: thiếu id.`);
    else if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(t.id))
      errors.push(`${where}: id chỉ gồm a-z, 0-9 và dấu '-'.`);
    else if (topicIds.has(t.id)) errors.push(`${where}: id topic bị trùng.`);
    else topicIds.add(t.id);
    if (!isNonEmptyStr(t.title)) errors.push(`${where}: thiếu title.`);
    if (!stageIds.has(t.stage))
      errors.push(`${where}: stage "${t.stage}" không tồn tại.`);
    if (!Number.isFinite(t.order)) errors.push(`${where}: order phải là số.`);
    if (!Number.isInteger(t.difficulty) || t.difficulty < 1 || t.difficulty > 5)
      errors.push(`${where}: difficulty phải là số nguyên 1..5 (đang là ${JSON.stringify(t.difficulty)}).`);
    if (!HSG_RELEVANCE.includes(t.hsgRelevance))
      errors.push(`${where}: hsgRelevance phải là ${HSG_RELEVANCE.join('/')} (đang là ${JSON.stringify(t.hsgRelevance)}).`);
    if (!Array.isArray(t.prerequisites))
      errors.push(`${where}: prerequisites phải là mảng.`);
    for (const key of ['keyIdeas', 'pitfalls', 'references']) {
      if (t[key] !== undefined && !Array.isArray(t[key]))
        errors.push(`${where}: ${key} phải là mảng.`);
    }
    if (!isObj(t.complexity))
      errors.push(`${where}: complexity phải là { time, space }.`);
    if (Array.isArray(t.references)) {
      t.references.forEach((r, j) => {
        if (!isObj(r) || typeof r.url !== 'string' || !r.url.startsWith('https://'))
          errors.push(`${where}: references[${j}].url phải bắt đầu bằng https://.`);
      });
    }
  });

  // Prerequisites: tham chiếu tồn tại
  const graph = new Map();
  for (const t of topics) {
    if (!isObj(t) || !isNonEmptyStr(t.id) || !Array.isArray(t.prerequisites)) continue;
    const deps = [];
    for (const p of t.prerequisites) {
      if (p === t.id) errors.push(`topic "${t.id}": tự làm tiên quyết của chính nó.`);
      else if (!topicIds.has(p))
        errors.push(`topic "${t.id}": prerequisite "${p}" không tồn tại.`);
      else deps.push(p);
    }
    graph.set(t.id, deps);
  }
  // Prerequisites: không có chu trình (DFS ba màu)
  const color = new Map();
  const stack = [];
  const reported = new Set();
  const visit = (u) => {
    color.set(u, 1);
    stack.push(u);
    for (const v of graph.get(u) ?? []) {
      const c = color.get(v) ?? 0;
      if (c === 0) visit(v);
      else if (c === 1) {
        const cycle = stack.slice(stack.indexOf(v)).concat(v);
        const key = [...cycle].sort().join('|');
        if (!reported.has(key)) {
          reported.add(key);
          errors.push(`prerequisites có chu trình: ${cycle.join(' -> ')}`);
        }
      }
    }
    stack.pop();
    color.set(u, 2);
  };
  for (const id of graph.keys()) if (!color.get(id)) visit(id);

  // Problems
  const problems = isObj(problemsDoc) && Array.isArray(problemsDoc.problems)
    ? problemsDoc.problems
    : null;
  if (!problems) {
    errors.push('problems.json: phải là object { "problems": [...] }.');
  } else {
    stats.problems = problems.length;
    const pIds = new Set();
    const urls = new Map();
    problems.forEach((p, i) => {
      const where = `problem[${i}]${isObj(p) && p.id ? ` "${p.id}"` : ''}`;
      if (!isObj(p)) return errors.push(`${where}: không phải object.`);
      if (!isNonEmptyStr(p.id)) errors.push(`${where}: thiếu id.`);
      else if (pIds.has(p.id)) errors.push(`${where}: id problem bị trùng.`);
      else pIds.add(p.id);
      if (!isNonEmptyStr(p.title)) errors.push(`${where}: thiếu title.`);
      if (!isNonEmptyStr(p.source)) errors.push(`${where}: thiếu source.`);
      if (typeof p.url !== 'string' || !p.url.startsWith('https://'))
        errors.push(`${where}: url phải bắt đầu bằng https:// (đang là ${JSON.stringify(p.url)}).`);
      else if (urls.has(p.url))
        warnings.push(`${where}: trùng URL với "${urls.get(p.url)}".`);
      else urls.set(p.url, p.id);
      if (!topicIds.has(p.topic))
        errors.push(`${where}: topic "${p.topic}" không tồn tại.`);
      if (!PROBLEM_DIFFICULTY.includes(p.difficulty))
        errors.push(`${where}: difficulty phải là ${PROBLEM_DIFFICULTY.join('/')}.`);
      if (typeof p.verified !== 'boolean')
        errors.push(`${where}: verified phải là true/false.`);
    });

    // Cảnh báo: topic chưa có bài tập
    const withProblems = new Set(problems.filter(isObj).map((p) => p.topic));
    const noProblems = [...topicIds].filter((id) => !withProblems.has(id));
    if (noProblems.length)
      warnings.push(`${noProblems.length} topic chưa có bài tập: ${noProblems.join(', ')}`);
  }

  // Cảnh báo: topic chưa có file nội dung chi tiết
  if (opts.topicsDir) {
    const missing = [...topicIds].filter(
      (id) => !existsSync(path.join(opts.topicsDir, `${id}.ts`)),
    );
    if (missing.length)
      warnings.push(`${missing.length} topic chưa có file topics/<id>.ts: ${missing.join(', ')}`);
  }

  return { errors, warnings, stats };
}

/** In báo cáo gọn; trả về true nếu không có lỗi. */
export function printReport(label, { errors, warnings, stats }) {
  console.log(
    `[${label}] ${stats.stages} stage, ${stats.topics} topic, ${stats.problems} bài tập.`,
  );
  for (const w of warnings) console.log(`  CẢNH BÁO: ${w}`);
  for (const e of errors) console.log(`  LỖI: ${e}`);
  if (errors.length) console.log(`[${label}] THẤT BẠI: ${errors.length} lỗi, ${warnings.length} cảnh báo.`);
  else console.log(`[${label}] OK (${warnings.length} cảnh báo).`);
  return errors.length === 0;
}
