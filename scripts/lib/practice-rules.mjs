// Luật kiểm tra dữ liệu luyện tập (xem src/content/practice-types.ts):
// quizzes.json, hints.json, topic-extras.json và src/content/exams/<id>.json.
// Mỗi hàm nhận dữ liệu trong bộ nhớ, trả về { errors, warnings, stats }.

export const HINT_TIER_KINDS = ['direction', 'key-idea', 'steps'];
export const EXAM_KINDS = ['hsg9', 'hsg12', 'voi'];
export const EXAM_PRIORITIES = ['high', 'medium', 'low'];
export const EXAM_LICENSES = ['cc-by', 'cc-by-sa', 'viet-lai', 'chi-dan-link'];
export const EXAM_VERIFICATIONS = [
  'test-chinh-thuc',
  'oj-chap-nhan',
  'doi-chieu-trau',
  'chua-kiem',
];
const BLOCK_TYPES = ['p', 'math', 'list', 'steps', 'callout', 'table'];
const CALLOUT_TONES = ['tip', 'warn', 'info'];
const ID_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isNonEmptyStr = (v) => typeof v === 'string' && v.trim().length > 0;
const isHttps = (v) => typeof v === 'string' && /^https:\/\/\S+$/.test(v);
const fmt = (v) => JSON.stringify(v);

/**
 * Kiểm sơ bộ định dạng nội dòng: backtick và dấu $ (trừ \$ và $ trong `code`)
 * phải đi theo cặp. Trả về thông điệp lỗi hoặc null.
 */
export function inlineProblem(text) {
  const ticks = (text.match(/`/g) ?? []).length;
  if (ticks % 2) return 'backtick ` không đóng';
  const outside = text.replace(/`[^`]*`/g, '').replace(/\\\$/g, '');
  const dollars = (outside.match(/\$/g) ?? []).length;
  if (dollars % 2) return 'dấu $ không đóng (dùng \\$ cho đô-la thật)';
  return null;
}

/** Chuỗi bắt buộc, không rỗng, định dạng nội dòng hợp lệ. */
function checkText(value, where, errors) {
  if (!isNonEmptyStr(value)) {
    errors.push(`${where}: phải là chuỗi không rỗng.`);
    return;
  }
  const bad = inlineProblem(value);
  if (bad) errors.push(`${where}: ${bad}.`);
}

/** Mảng chuỗi văn bản; `min` là số phần tử tối thiểu. */
function checkTextArray(value, where, errors, min = 0) {
  if (!Array.isArray(value)) return errors.push(`${where}: phải là mảng.`);
  if (value.length < min) errors.push(`${where}: cần ít nhất ${min} phần tử.`);
  value.forEach((s, i) => checkText(s, `${where}[${i}]`, errors));
}

/** Kiểm một câu trắc nghiệm. */
function checkQuestion(q, where, errors) {
  if (!isObj(q)) return errors.push(`${where}: không phải object.`);
  checkText(q.prompt, `${where}.prompt`, errors);
  if (!Array.isArray(q.choices) || q.choices.length < 2 || q.choices.length > 5) {
    errors.push(`${where}.choices: cần 2..5 lựa chọn.`);
  } else {
    q.choices.forEach((c, i) => checkText(c, `${where}.choices[${i}]`, errors));
    const seen = new Set();
    for (const c of q.choices) {
      if (seen.has(c)) errors.push(`${where}.choices: lựa chọn ${fmt(c)} bị trùng.`);
      seen.add(c);
    }
    if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.choices.length)
      errors.push(
        `${where}.answer: phải là số nguyên 0..${q.choices.length - 1} (đang là ${fmt(q.answer)}).`,
      );
  }
  checkText(q.explain, `${where}.explain`, errors);
}

/**
 * Kiểm quizzes.json của một chuyên đề.
 * @param {unknown} doc nội dung file
 * @param {Set<string>} topicIds id chủ đề của chuyên đề
 */
export function checkQuizzes(doc, topicIds) {
  const errors = [];
  const warnings = [];
  const stats = { quizzes: 0, questions: 0 };
  if (!isObj(doc) || !Array.isArray(doc.quizzes)) {
    errors.push('quizzes.json: phải là object { "quizzes": [...] }.');
    return { errors, warnings, stats };
  }
  stats.quizzes = doc.quizzes.length;
  const seen = new Set();
  doc.quizzes.forEach((qz, i) => {
    const where = `quiz[${i}]${isObj(qz) && qz.topic ? ` "${qz.topic}"` : ''}`;
    if (!isObj(qz)) return errors.push(`${where}: không phải object.`);
    if (!topicIds.has(qz.topic))
      errors.push(`${where}: topic ${fmt(qz.topic)} không tồn tại.`);
    else if (seen.has(qz.topic)) errors.push(`${where}: chủ đề đã có bộ câu hỏi khác.`);
    else seen.add(qz.topic);
    if (!Array.isArray(qz.questions)) return errors.push(`${where}.questions: phải là mảng.`);
    if (qz.questions.length < 3 || qz.questions.length > 5)
      errors.push(`${where}.questions: cần 3..5 câu (đang có ${qz.questions.length}).`);
    stats.questions += qz.questions.length;
    qz.questions.forEach((q, j) => checkQuestion(q, `${where}.questions[${j}]`, errors));
  });
  return { errors, warnings, stats };
}

/**
 * Kiểm hints.json của một chuyên đề.
 * @param {unknown} doc nội dung file
 * @param {Set<string>} problemIds id bài tập trong problems.json cùng chuyên đề
 */
export function checkHints(doc, problemIds) {
  const errors = [];
  const warnings = [];
  const stats = { hints: 0 };
  if (!isObj(doc) || !Array.isArray(doc.hints)) {
    errors.push('hints.json: phải là object { "hints": [...] }.');
    return { errors, warnings, stats };
  }
  stats.hints = doc.hints.length;
  const seen = new Set();
  doc.hints.forEach((h, i) => {
    const where = `hint[${i}]${isObj(h) && h.problem ? ` "${h.problem}"` : ''}`;
    if (!isObj(h)) return errors.push(`${where}: không phải object.`);
    if (!problemIds.has(h.problem))
      errors.push(`${where}: problem ${fmt(h.problem)} không có trong problems.json.`);
    else if (seen.has(h.problem)) errors.push(`${where}: bài đã có gợi ý khác.`);
    else seen.add(h.problem);
    if (typeof h.recommended !== 'boolean')
      errors.push(`${where}: recommended phải là true/false.`);
    if (!Array.isArray(h.tiers) || h.tiers.length < 2 || h.tiers.length > 3)
      return errors.push(`${where}.tiers: cần 2..3 tầng.`);
    // Thứ tự tăng ngặt direction → key-idea → steps, không lặp loại tầng.
    let prev = -1;
    h.tiers.forEach((t, j) => {
      const w = `${where}.tiers[${j}]`;
      if (!isObj(t)) return errors.push(`${w}: không phải object.`);
      const rank = HINT_TIER_KINDS.indexOf(t.kind);
      if (rank < 0)
        errors.push(`${w}.kind: phải là ${HINT_TIER_KINDS.join('/')} (đang là ${fmt(t.kind)}).`);
      else if (j === 0 && rank !== 0)
        errors.push(`${w}.kind: tầng đầu phải là "direction" (đang là ${fmt(t.kind)}).`);
      else if (rank <= prev)
        errors.push(`${w}.kind: "${t.kind}" sai thứ tự hoặc bị lặp; thứ tự là ${HINT_TIER_KINDS.join(' → ')}.`);
      else prev = rank;
      checkText(t.text, `${w}.text`, errors);
      if (t.kind === 'direction' && typeof t.text === 'string') {
        for (const why of directionLeaks(t.text)) warnings.push(`${w}.text: ${why}.`);
      }
    });
  });
  return { errors, warnings, stats };
}

/** Độ dài tối đa (ký tự) của tầng direction trước khi bị nghi lộ lời giải. */
export const DIRECTION_MAX_CHARS = 220;

/**
 * Dấu hiệu tầng "hướng đi" lộ lời giải: quá dài, hoặc chứa khối code nhiều
 * dòng (```...``` hay `...` vắt qua nhiều dòng). Trả về danh sách lý do.
 */
export function directionLeaks(text) {
  const out = [];
  const len = [...text].length;
  if (len > DIRECTION_MAX_CHARS)
    out.push(`tầng direction dài ${len} ký tự (> ${DIRECTION_MAX_CHARS}), dễ lộ lời giải`);
  if (/```/.test(text) || /`[^`]*\n[^`]*`/.test(text))
    out.push('tầng direction chứa khối code nhiều dòng, dễ lộ lời giải');
  return out;
}

/**
 * Kiểm topic-extras.json của một chuyên đề.
 * @param {unknown} doc nội dung file
 * @param {Set<string>} topicIds id chủ đề của chuyên đề
 */
export function checkTopicExtras(doc, topicIds) {
  const errors = [];
  const warnings = [];
  const stats = { extras: 0 };
  if (!isObj(doc) || !Array.isArray(doc.topics)) {
    errors.push('topic-extras.json: phải là object { "topics": [...] }.');
    return { errors, warnings, stats };
  }
  stats.extras = doc.topics.length;
  const seen = new Set();
  doc.topics.forEach((t, i) => {
    const where = `extra[${i}]${isObj(t) && t.topic ? ` "${t.topic}"` : ''}`;
    if (!isObj(t)) return errors.push(`${where}: không phải object.`);
    if (!topicIds.has(t.topic))
      errors.push(`${where}: topic ${fmt(t.topic)} không tồn tại.`);
    else if (seen.has(t.topic)) errors.push(`${where}: chủ đề bị khai báo hai lần.`);
    else seen.add(t.topic);
    // estimatedHours tùy chọn: nguồn chính là TopicMeta.estimatedHours (types.ts),
    // chỉ ghi ở đây khi cần ghi đè; nếu có thì phải là số > 0.
    if (
      t.estimatedHours !== undefined &&
      (!Number.isFinite(t.estimatedHours) || t.estimatedHours <= 0)
    )
      errors.push(`${where}: estimatedHours phải là số > 0 (đang là ${fmt(t.estimatedHours)}).`);
    if (!Array.isArray(t.exams)) return errors.push(`${where}.exams: phải là mảng.`);
    const kinds = new Set();
    t.exams.forEach((e, j) => {
      const w = `${where}.exams[${j}]`;
      if (!isObj(e)) return errors.push(`${w}: không phải object.`);
      if (!EXAM_KINDS.includes(e.exam))
        errors.push(`${w}.exam: phải là ${EXAM_KINDS.join('/')} (đang là ${fmt(e.exam)}).`);
      else if (kinds.has(e.exam)) errors.push(`${w}.exam: "${e.exam}" bị lặp.`);
      else kinds.add(e.exam);
      if (!EXAM_PRIORITIES.includes(e.priority))
        errors.push(`${w}.priority: phải là ${EXAM_PRIORITIES.join('/')} (đang là ${fmt(e.priority)}).`);
    });
  });
  // File extras đã có thì nên phủ mọi chủ đề trong roadmap (thiếu chỉ cảnh báo).
  const missing = [...topicIds].filter((id) => !seen.has(id));
  if (missing.length)
    warnings.push(
      `${missing.length} chủ đề trong roadmap chưa có trong topic-extras.json: ${missing.join(', ')}.`,
    );
  return { errors, warnings, stats };
}

/** Kiểm một khối nội dung (Block trong types.ts). */
function checkBlock(b, where, errors) {
  if (!isObj(b) || !BLOCK_TYPES.includes(b.type))
    return errors.push(`${where}: type phải là ${BLOCK_TYPES.join('/')}.`);
  switch (b.type) {
    case 'p':
      return checkText(b.text, `${where}.text`, errors);
    case 'math':
      if (!isNonEmptyStr(b.tex)) errors.push(`${where}.tex: phải là chuỗi không rỗng.`);
      else if (/^\$|\$$/.test(b.tex.trim()))
        errors.push(`${where}.tex: không bao bằng dấu $.`);
      return;
    case 'list':
    case 'steps':
      return checkTextArray(b.items, `${where}.items`, errors, 1);
    case 'callout':
      if (!CALLOUT_TONES.includes(b.tone))
        errors.push(`${where}.tone: phải là ${CALLOUT_TONES.join('/')}.`);
      return checkText(b.text, `${where}.text`, errors);
    case 'table':
      checkTextArray(b.headers, `${where}.headers`, errors, 1);
      if (!Array.isArray(b.rows)) return errors.push(`${where}.rows: phải là mảng.`);
      b.rows.forEach((r, i) => {
        if (!Array.isArray(r) || (Array.isArray(b.headers) && r.length !== b.headers.length))
          errors.push(`${where}.rows[${i}]: số ô phải bằng số cột.`);
      });
  }
}

/** Kiểm một subtask; `earlier` là tập id subtask đứng trước. */
function checkSubtask(st, where, earlier, ctx, errors, warnings) {
  if (!isObj(st)) return errors.push(`${where}: không phải object.`);
  if (!Number.isFinite(st.points) || st.points <= 0)
    errors.push(`${where}.points: phải là số > 0 (đang là ${fmt(st.points)}).`);
  checkText(st.constraints, `${where}.constraints`, errors);
  checkText(st.targetComplexity, `${where}.targetComplexity`, errors);

  const l = st.ladder;
  if (!isObj(l)) errors.push(`${where}.ladder: phải là object.`);
  else {
    checkTextArray(l.hints, `${where}.ladder.hints`, errors, 1);
    if (l.predict !== undefined) checkQuestion(l.predict, `${where}.ladder.predict`, errors);
    checkText(l.keyIdea, `${where}.ladder.keyIdea`, errors);
    checkTextArray(l.pitfalls, `${where}.ladder.pitfalls`, errors);
  }

  const s = st.solution;
  if (!isObj(s)) errors.push(`${where}.solution: phải là object.`);
  else {
    if (!isNonEmptyStr(s.code)) errors.push(`${where}.solution.code: thiếu mã C++.`);
    else if (!/\bmain\s*\(/.test(s.code))
      warnings.push(`${where}.solution.code: không thấy hàm main, kiểm lại mã đầy đủ.`);
    checkText(s.complexity, `${where}.solution.complexity`, errors);
    if (s.diffFrom !== undefined && !earlier.has(s.diffFrom))
      errors.push(`${where}.solution.diffFrom: ${fmt(s.diffFrom)} không phải subtask đứng trước.`);
  }

  if (st.visualization !== undefined) {
    if (!isNonEmptyStr(st.visualization))
      errors.push(`${where}.visualization: phải là id mô phỏng.`);
    else if (ctx.vizIds && !ctx.vizIds.has(st.visualization))
      warnings.push(`${where}.visualization: chưa có mô phỏng "${st.visualization}".`);
  }
  checkTextArray(st.patterns, `${where}.patterns`, errors, 1);
}

/**
 * Kiểm một bài trong kho đề.
 * @param {unknown} exam nội dung file exams/<id>.json
 * @param {{ topicIds: Set<string>, vizIds?: Set<string>, fileId?: string }} ctx
 *   topicIds: id chủ đề của mọi chuyên đề; vizIds: id mô phỏng có sẵn;
 *   fileId: tên file không đuôi, phải trùng id.
 */
export function checkExam(exam, ctx) {
  const errors = [];
  const warnings = [];
  const stats = { subtasks: 0 };
  if (!isObj(exam)) {
    errors.push('đề thi: phải là object.');
    return { errors, warnings, stats };
  }

  if (!isNonEmptyStr(exam.id) || !ID_RE.test(exam.id))
    errors.push(`id: chỉ gồm a-z, 0-9 và dấu '-' (đang là ${fmt(exam.id)}).`);
  else if (ctx.fileId && exam.id !== ctx.fileId)
    errors.push(`id "${exam.id}" khác tên file "${ctx.fileId}.json".`);
  if (!isNonEmptyStr(exam.title)) errors.push('title: thiếu.');

  const c = exam.contest;
  const maxYear = new Date().getFullYear() + 1;
  if (!isObj(c)) errors.push('contest: phải là { kind, region?, year }.');
  else {
    if (!EXAM_KINDS.includes(c.kind))
      errors.push(`contest.kind: phải là ${EXAM_KINDS.join('/')} (đang là ${fmt(c.kind)}).`);
    if (c.region !== undefined && !isNonEmptyStr(c.region))
      errors.push('contest.region: bỏ trường này hoặc ghi tên địa phương.');
    if (c.kind !== 'voi' && c.region === undefined)
      warnings.push('contest.region: kỳ thi cấp tỉnh nên ghi địa phương.');
    if (!Number.isInteger(c.year) || c.year < 1990 || c.year > maxYear)
      errors.push(`contest.year: phải là năm 1990..${maxYear} (đang là ${fmt(c.year)}).`);
  }

  const src = exam.source;
  if (!isObj(src)) errors.push('source: phải là { url, license }.');
  else {
    if (!isHttps(src.url)) errors.push(`source.url: phải bắt đầu bằng https:// (đang là ${fmt(src.url)}).`);
    if (!EXAM_LICENSES.includes(src.license))
      errors.push(`source.license: phải là ${EXAM_LICENSES.join('/')} (đang là ${fmt(src.license)}).`);
    else if (src.license === 'chi-dan-link') {
      if (exam.statement !== undefined)
        errors.push('statement: giấy phép chi-dan-link không được chứa đề, chỉ để link.');
    } else if (!Array.isArray(exam.statement) || exam.statement.length === 0)
      errors.push('statement: cần đề đã viết lại (mảng block, không rỗng).');
  }
  if (Array.isArray(exam.statement))
    exam.statement.forEach((b, i) => checkBlock(b, `statement[${i}]`, errors));
  else if (exam.statement !== undefined) errors.push('statement: phải là mảng block.');

  const lim = exam.limits;
  if (!isObj(lim)) errors.push('limits: phải là { timeMs, memoryMb }.');
  else {
    if (!Number.isFinite(lim.timeMs) || lim.timeMs <= 0)
      errors.push(`limits.timeMs: phải là số > 0 (đang là ${fmt(lim.timeMs)}).`);
    else if (lim.timeMs < 50)
      warnings.push(`limits.timeMs = ${lim.timeMs}: đơn vị là mili giây, kiểm lại.`);
    if (!Number.isFinite(lim.memoryMb) || lim.memoryMb <= 0)
      errors.push(`limits.memoryMb: phải là số > 0 (đang là ${fmt(lim.memoryMb)}).`);
  }

  if (!Array.isArray(exam.submit)) errors.push('submit: phải là mảng [{ oj, url }].');
  else {
    if (exam.submit.length === 0) warnings.push('submit: chưa có link nộp bài.');
    exam.submit.forEach((s, i) => {
      if (!isObj(s) || !isNonEmptyStr(s.oj)) errors.push(`submit[${i}].oj: thiếu tên OJ.`);
      if (!isObj(s) || !isHttps(s.url))
        errors.push(`submit[${i}].url: phải bắt đầu bằng https://.`);
    });
  }

  if (!EXAM_VERIFICATIONS.includes(exam.verification))
    errors.push(`verification: phải là ${EXAM_VERIFICATIONS.join('/')} (đang là ${fmt(exam.verification)}).`);
  else if (exam.verification === 'chua-kiem')
    warnings.push('verification: lời giải chưa được kiểm chứng.');

  if (!Array.isArray(exam.prerequisites)) errors.push('prerequisites: phải là mảng.');
  else
    for (const p of exam.prerequisites)
      if (!ctx.topicIds.has(p)) errors.push(`prerequisites: chủ đề ${fmt(p)} không tồn tại.`);

  // Subtask: id duy nhất, diffFrom trỏ subtask trước, tổng điểm
  const ids = new Set();
  const points = new Map();
  if (!Array.isArray(exam.subtasks) || exam.subtasks.length === 0)
    errors.push('subtasks: cần ít nhất một subtask.');
  else {
    stats.subtasks = exam.subtasks.length;
    exam.subtasks.forEach((st, i) => {
      const where = `subtask[${i}]${isObj(st) && st.id ? ` "${st.id}"` : ''}`;
      const earlier = new Set(ids);
      if (isObj(st)) {
        if (!isNonEmptyStr(st.id)) errors.push(`${where}: thiếu id.`);
        else if (ids.has(st.id)) errors.push(`${where}: id subtask bị trùng.`);
        else {
          ids.add(st.id);
          points.set(st.id, Number.isFinite(st.points) ? st.points : 0);
        }
      }
      checkSubtask(st, where, earlier, ctx, errors, warnings);
    });
    const total = exam.totalPoints ?? 100;
    if (exam.totalPoints !== undefined && (!Number.isFinite(total) || total <= 0))
      errors.push(`totalPoints: phải là số > 0 (đang là ${fmt(exam.totalPoints)}).`);
    else {
      const sum = exam.subtasks.reduce(
        (acc, st) => acc + (isObj(st) && Number.isFinite(st.points) ? st.points : 0),
        0,
      );
      if (sum !== total) errors.push(`subtasks: tổng điểm ${sum} khác ${total}.`);
    }
  }

  // Chiến thuật phòng thi
  const sg = exam.strategy;
  if (!isObj(sg) || !Array.isArray(sg.steps))
    errors.push('strategy: phải là { steps: [{ subtask, minutes }], expectedPoints }.');
  else {
    const used = new Set();
    let reachable = 0;
    sg.steps.forEach((step, i) => {
      const w = `strategy.steps[${i}]`;
      if (!isObj(step)) return errors.push(`${w}: không phải object.`);
      if (!ids.has(step.subtask)) errors.push(`${w}.subtask: ${fmt(step.subtask)} không tồn tại.`);
      else if (used.has(step.subtask)) errors.push(`${w}.subtask: "${step.subtask}" bị lặp.`);
      else {
        used.add(step.subtask);
        reachable += points.get(step.subtask) ?? 0;
      }
      if (!Number.isFinite(step.minutes) || step.minutes <= 0)
        errors.push(`${w}.minutes: phải là số > 0 (đang là ${fmt(step.minutes)}).`);
    });
    if (!Number.isFinite(sg.expectedPoints) || sg.expectedPoints < 0)
      errors.push(`strategy.expectedPoints: phải là số >= 0 (đang là ${fmt(sg.expectedPoints)}).`);
    else if (sg.expectedPoints > reachable)
      errors.push(`strategy.expectedPoints ${sg.expectedPoints} vượt tổng điểm các subtask đã chọn (${reachable}).`);
    if (sg.note !== undefined) checkText(sg.note, 'strategy.note', errors);
  }

  return { errors, warnings, stats };
}

/** In báo cáo gọn theo cùng định dạng validate-content; true nếu không lỗi. */
export function printPracticeReport(label, summary, { errors, warnings }) {
  console.log(`[${label}] ${summary}`);
  for (const w of warnings) console.log(`  CẢNH BÁO: ${w}`);
  for (const e of errors) console.log(`  LỖI: ${e}`);
  if (errors.length) console.log(`[${label}] THẤT BẠI: ${errors.length} lỗi, ${warnings.length} cảnh báo.`);
  else console.log(`[${label}] OK (${warnings.length} cảnh báo).`);
  return errors.length === 0;
}
