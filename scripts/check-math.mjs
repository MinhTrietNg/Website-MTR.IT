// Kiểm tra cách trình bày toán học và văn phong của nội dung.
//
// Cách dùng:
//   node scripts/check-math.mjs                      kiểm tra mọi chuyên đề, kho đề
//                                                    (exams/), sổ tay (playbook/) và
//                                                    diagnostic.json
//   node scripts/check-math.mjs <file> [<file>...]   chỉ kiểm tra các file nêu ra
//   node scripts/check-math.mjs --write-snapshot f   ghi dấu vân tay code mẫu vào f
//   node scripts/check-math.mjs --snapshot f         báo lỗi nếu code mẫu khác bản ghi f
//   node scripts/check-math.mjs --style              in thêm thống kê văn phong; khi
//                                                    không nêu file thì quét cả chuỗi
//                                                    của mô phỏng và subjects.ts
//
// Quy ước nội dung: công thức nội dòng viết giữa hai dấu $...$ (LaTeX), công thức
// đứng riêng là block { type: 'math', tex }. Dấu $ thật viết là \$. Cú pháp nội
// dòng lấy từ src/content/inline-tokens.ts, đúng module mà giao diện dùng.
//
// LỖI làm script thoát mã 1. CẢNH BÁO cần người xem từng chỗ; cảnh báo "công thức
// ngoài $" phải về 0 trước khi gửi thay đổi.
//
// Số mục trong chú thích và thông báo trỏ tới docs/quy-uoc-trinh-bay.md.
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import katex from 'katex';
import { build } from 'esbuild';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CONTENT = path.join(ROOT, 'src', 'content');
const argv = process.argv.slice(2);
const flag = (name) => {
  const i = argv.indexOf(name);
  if (i < 0) return undefined;
  const v = argv[i + 1];
  argv.splice(i, v && !v.startsWith('--') ? 2 : 1);
  return v && !v.startsWith('--') ? v : true;
};
const writeSnapshot = flag('--write-snapshot');
const snapshotFile = flag('--snapshot');
const showStyle = flag('--style');
const targets = argv.map((f) => path.resolve(f));

/* ------------------------------------------------------------------ */
/* Bảng quy tắc                                                        */
/* ------------------------------------------------------------------ */

// Tên lệnh LaTeX mà nếu xuất hiện trần (không có \) thì gần như chắc chắn là quên gạch chéo.
const BARE = /(^|[^\\A-Za-z])(log|min|max|gcd|lcm|sum|prod|cdot|times|leq|geq|neq|sqrt|frac|binom|lfloor|rfloor|lceil|rceil|infty|ldots|cdots|bmod|pmod|equiv|oplus)(?![A-Za-z])/;
// Lệnh bị cấm trong công thức (mục 3, 7A.4, 7C(a)).
const FORBIDDEN_CMD = /\\(text|mathrm|textrm|mbox|leq|geq|neq|tag)(?![A-Za-z])/;
const FORBIDDEN_NAME = /\\mathit\{(pi|phi|mu)\}/;
// Lệnh làm cao dòng, cấm trong công thức nội dòng (3B) và ở summary/intuition/complexity (3E).
const TALL = /\\(frac|dfrac|tfrac|sum|prod|binom|begin)(?![A-Za-z])/;
// Nội dòng (3B): cấm \frac, \sum, \prod, môi trường; \binom nội dòng không làm cao
// dòng (đo 27,2px như dòng thường) nên được dùng.
const INLINE_TALL = /\\(frac|dfrac|tfrac|sum|prod|begin)(?![A-Za-z])/;
// Ký hiệu mục 3D: summary và intuition hiện trước phần lý thuyết nên phải nói bằng lời.
const HEAD_FORBIDDEN = /\\(lfloor|rfloor|lceil|rceil|bmod|pmod|equiv|mid|nmid|sum|prod|binom|oplus|lvert|rvert|ln)(?![A-Za-z])|!/;
const MAX_INLINE = 36;
// Mảnh công thức nội dòng không ngắt được (mục 16): tối đa 30 ký tự cỡ thường,
// khoảng 282px; ký tự chỉ số tính 0,7.
const MAX_NOBREAK = 30;

// Cụm phải về 0 (mục 5 và 7A.1).
const BANNED_TERMS = [
  ['không chỉ', /không chỉ/giu],
  ['đóng vai trò', /đóng vai trò/giu],
  ['Điều quan trọng', /điều quan trọng/giu],
  ['then chốt', /then chốt/giu],
  ['mấu chốt', /mấu chốt/giu],
  ['thần chú', /thần chú/giu],
  ['chìa khóa', /chìa kh[oó]a|chìa khoá/giu],
  ['Hãy coi/hình dung/tưởng tượng', /hãy (coi|hình dung|tưởng tượng|tin)/giu],
  // "bạn" chỉ người đọc; "các bạn", "hai bạn"... là người trong đề thì giữ.
  ['bạn (gọi người đọc)', /(?<!(các|hai|ba|bốn|năm|mấy|những|người|nhóm|mỗi|một|từng) )(?<!\p{L})bạn(?!\p{L})/giu],
];
// Cụm chỉ đếm, ghi số trước và sau (7A.1).
const COUNT_TERMS = [
  'thay vì', 'chính là', 'chắc chắn', 'Đây là', 'kinh điển', 'Hãy', 'rất', 'cực kỳ',
  'hoàn toàn', 'thực sự', 'Lưu ý rằng', 'Tóm lại', 'Nhìn chung', 'Nói cách khác',
  'Có thể nói', 'Đáng chú ý', 'Cần lưu ý', 'Hãy cùng',
];
// Chính tả (mục 4): kiểu "hóa, tọa, xóa"; giữ "ký, kỹ, lý".
const SPELL_TONE = /\p{L}*(?:o[áàảãạéèẻẽẹ]|u[ýỳỷỹỵ])(?!\p{L})/giu;
const SPELL_I = /(?<!\p{L})(?:lí|kĩ|kí)(?!\p{L})/giu;

// 7A.3: dấu hiệu công thức hay code còn nằm trần trong văn xuôi.
const LETTER_WHITELIST = [
  /C\+\+/g,
  /y (hệt|như|nguyên)/g,
  /(bài|câu|subtask|cách|bước|loại|nhóm|đội|điểm|đỉnh|tập|Bài|Câu|Subtask|Cách|Bước|Loại|Nhóm|Đội|Điểm|Đỉnh|Tập) [A-Z](?![\p{L}\p{N}_])/gu,
  /[hH]àm Z|Z-function|[tT]huật toán Z|A\*/g,
  // Tên bài có số La Mã: Monster Game I, Coin Combinations I, Nim Game II.
  /(?<![\p{L}\p{N}_])(?:Game|Games|Combinations|Paths|Queries|Sum|Sums|Grid) (?:I{1,3}|IV)(?![\p{L}\p{N}_])/gu,
  /ngôn ngữ C(?![\p{L}\p{N}_])/gu,
];
const LOOSE_RULES = [
  ['chữ cái đơn ngoài $', /(?<![\p{L}\p{N}_])[A-Za-z](?![\p{L}\p{N}_+])/u],
  ['O(...) ngoài $', /(?<![\p{L}])O\(/u],
  ['^ hoặc * giữa toán hạng', /[\w)\]]\s*[\^*]\s*[\w(]/u],
  ['log, gcd, mod, n! trần', /(?<!\p{L})(log|gcd|mod)(?!\p{L})|\b\w!/u],
  ['min/max dùng như hàm', /(?<!\p{L})(min|max)\s*\(/u],
  ['toán tử C++ trần', /\|=|<<|>>|==|!=|\+\+|\+=|<=|>=/u],
  ['ký hiệu Unicode thay cho TeX', /[≤≥≠≡×·²³√≈−]/u],
  ['số từ năm chữ số', /(?<![\p{L}\p{N}.,])\d{5,}|\d{1,3}(?:[ .]\d{3}){1,}(?![\p{N}])/u],
];

/* ------------------------------------------------------------------ */
/* Trạng thái                                                          */
/* ------------------------------------------------------------------ */

const errors = [];
const warnings = [];
const styleLines = [];
const counts = new Map();
const quotes = [];
const openers = new Map();
const grams = new Map();
let mathCount = 0;
let stringCount = 0;

const tmp = mkdtempSync(path.join(tmpdir(), 'mtr-math-'));
let seq = 0;
async function loadModule(file) {
  const out = path.join(tmp, `t${seq++}.mjs`);
  await build({ entryPoints: [file], bundle: true, format: 'esm', outfile: out, logLevel: 'silent' });
  return import(pathToFileURL(out).href);
}
const { tokenizeInline, displayLength } = await loadModule(path.join(CONTENT, 'inline-tokens.ts'));
const { keepBracketsTogether, breakChunks, chunkWidths } = await loadModule(
  path.join(ROOT, 'src', 'lib', 'katex-nobreak.ts'),
);

/**
 * Mảnh công thức nội dòng giữa hai chỗ ngắt dòng, đúng như giao diện dựng
 * (src/lib/math.ts gói phần trong ngoặc để không gãy giữa ngoặc).
 */
const inlineHtml = (tex) =>
  keepBracketsTogether(katex.renderToString(tex, { output: 'htmlAndMathml', throwOnError: false }));
const inlineChunks = (tex) => breakChunks(inlineHtml(tex));

// Ca thử của bộ chống ngắt trong ngoặc (mục 16): trong cột hẹp, chỉ số [k+1] và
// đối số của \min không bị xé đôi; chỉ được ngắt sau phép toán ở mức ngoài cùng.
const NOBREAK_CASES = [
  [String.raw`\min_k (\mathit{dp}[l][k] + \mathit{dp}[k+1][r]) + S(l, r)`, ['mink(dp[l][k]+dp[k+1][r])+', 'S(l,r)']],
  [String.raw`1 + \min(\mathit{dp}[l+1][r], \mathit{dp}[l][r-1])`, ['1+', 'min(dp[l+1][r],dp[l][r−1])']],
  [String.raw`\mathit{dp}[3] = \min(0 + 36,\ 6 + 25,\ 14 + 9) + 5 = 28`, ['dp[3]=', 'min(0+36,6+25,14+9)+', '5=', '28']],
  [String.raw`\lfloor n/2 \rfloor + 1`, ['⌊n/2⌋+', '1']],
];
for (const [tex, want] of NOBREAK_CASES) {
  const got = inlineChunks(tex);
  if (JSON.stringify(got) !== JSON.stringify(want))
    errors.push(`ca thử chống ngắt trong ngoặc sai: ${JSON.stringify(tex)} cho ${JSON.stringify(got)}, cần ${JSON.stringify(want)}`);
}

/* ------------------------------------------------------------------ */
/* Công thức                                                           */
/* ------------------------------------------------------------------ */

const RELATION_CMD = /^\\(equiv|le|ge|ne|approx|Rightarrow|Leftrightarrow|to|quad|qquad|pmod|implies|iff)(?![A-Za-z])/;

/** `\bmod`: vế có +, -, \cdot ở cùng mức ngoặc thì phải có ngoặc (mục 3). */
function bmodProblem(tex) {
  const s = tex.replace(/\\[,;!: ]/g, ' ');
  const re = /\\bmod(?![A-Za-z])/g;
  let m;
  while ((m = re.exec(s)) !== null) {
    // Vế trái.
    let depth = 0;
    for (let i = m.index - 1; i >= 0; i--) {
      const c = s[i];
      if (')]}'.includes(c)) depth++;
      else if ('([{'.includes(c)) {
        if (depth === 0) break;
        depth--;
      } else if (depth === 0) {
        if ('=<>,'.includes(c)) break;
        const before = s.slice(0, i + 1);
        if (/\\(equiv|le|ge|ne|approx|Rightarrow|Leftrightarrow|to)$/.test(before)) break;
        if (c === '+' || c === '-' || /\\cdot$/.test(before)) return 'vế trái của \\bmod';
      }
    }
    // Vế phải.
    depth = 0;
    for (let i = re.lastIndex; i < s.length; i++) {
      const c = s[i];
      if ('([{'.includes(c)) depth++;
      else if (')]}'.includes(c)) {
        if (depth === 0) break;
        depth--;
      } else if (depth === 0) {
        if ('=<>,'.includes(c)) break;
        if (c === '\\' && RELATION_CMD.test(s.slice(i))) break;
        if (c === '+' || c === '-' || s.startsWith('\\cdot', i)) return 'vế phải của \\bmod';
      }
    }
  }
  return null;
}

/**
 * Kiểm một công thức. `ctx.kind`: 'inline' hoặc 'block'; `ctx.field`: tên trường để
 * áp ngưỡng (p thì LỖI khi dài quá, nơi khác CẢNH BÁO).
 */
function checkTex(tex, where, ctx = { kind: 'inline', field: '' }) {
  mathCount++;
  const err = (msg) => errors.push(`${where}: ${msg} ${JSON.stringify(tex)}`);
  if (/[\u0000-\u001f]/.test(tex)) err('công thức chứa ký tự điều khiển, tab hoặc xuống dòng (thiếu \\\\ trước lệnh LaTeX?):');
  if (/[^\x20-\x7e]/.test(tex)) err('công thức có ký tự ngoài ASCII (chữ Việt, ≤, ×...):');
  const bare = BARE.exec(tex);
  if (bare) err(`"${bare[2]}" thiếu dấu \\ trong công thức`);
  const fc = FORBIDDEN_CMD.exec(tex);
  if (fc) err(`lệnh \\${fc[1]} bị cấm (dùng \\le \\ge \\ne; không chữ trong công thức):`);
  if (FORBIDDEN_NAME.test(tex)) err('mảng chữ Hy Lạp viết \\pi[i], \\varphi[i], \\mu[i], không \\mathit{pi}:');
  // 7C(a): còn dãy chữ cái liền nhau sau khi bỏ lệnh và tên trong \mathit{}, \operatorname{}.
  const stripped = tex
    .replace(/\\(begin|end)\{[^}]*\}/g, ' ')
    .replace(/\\(mathit|operatorname|pmod)\{[^}]*\}/g, ' ')
    .replace(/\\[A-Za-z]+/g, ' ');
  const run = /[A-Za-z]{2,}/.exec(stripped);
  if (run) err(`dãy chữ "${run[0]}" liền nhau: tên nhiều chữ cần \\mathit{} hoặc \\operatorname{}, tích hai biến cách một dấu cách:`);
  const bm = bmodProblem(tex);
  if (bm) err(`${bm} có +, -, \\cdot mà thiếu ngoặc:`);
  const env = /\\begin\{(cases|aligned|pmatrix|bmatrix|matrix|array)\}/.exec(tex);
  if (env && !/\\\\/.test(tex)) err(`môi trường ${env[1]} không có \\\\ (thiếu một dấu \\ khi escape?):`);
  if (/(^|[^\\])\.\.\./.test(tex) || tex.includes('…')) err('ba chấm trong công thức viết \\dots hoặc \\cdots:');
  if (ctx.kind === 'inline') {
    if (INLINE_TALL.test(tex)) err('công thức nội dòng không dùng \\frac, \\sum, \\prod, môi trường; đưa ra block math:');
    const n = displayLength(tex);
    if (n > MAX_INLINE) {
      const msg = `${where}: công thức nội dòng ${n} ký tự hiển thị (> ${MAX_INLINE}) ${JSON.stringify(tex)}`;
      if (ctx.field === 'p') errors.push(`${msg}: đưa ra block math.`);
      else warnings.push(`${msg}: đặt tên trước hoặc nói bằng lời.`);
    }
    // Mảnh không ngắt được (phần trong ngoặc giữ trọn một dòng) phải vừa khung
    // callout ở màn 375px (308px, khoảng 9,4px mỗi ký tự).
    const widest = chunkWidths(inlineHtml(tex)).reduce((a, c) => (c.width > a.width ? c : a), { text: '', width: 0 });
    if (widest.width > MAX_NOBREAK)
      warnings.push(`${where}: công thức nội dòng có mảnh không ngắt được rộng khoảng ${widest.width} ký tự (> ${MAX_NOBREAK}, sẽ tràn khung 375px) "${widest.text}": ${JSON.stringify(tex)}`);
  } else {
    const body = tex.replace(/\\(begin|end)\{[^}]*\}/g, '');
    for (const line of body.split(/\\\\/)) {
      const n = displayLength(line);
      if (n > MAX_INLINE)
        warnings.push(`${where}: một dòng của block math dài ${n} ký tự hiển thị (> ${MAX_INLINE}), tách bằng aligned: ${JSON.stringify(line.trim())}`);
    }
  }
  try {
    katex.renderToString(tex, { throwOnError: true, strict: 'error', displayMode: ctx.kind === 'block' });
  } catch (e) {
    errors.push(`${where}: KaTeX không dựng được ${JSON.stringify(tex)}: ${String(e.message).slice(0, 140)}`);
  }
}

/* ------------------------------------------------------------------ */
/* Văn bản                                                             */
/* ------------------------------------------------------------------ */

/** Văn bản đã thay mỗi đoạn code và công thức bằng một tiếng "X". */
function flatten(tokens, keep = 'X') {
  const leaf = (l) => (l.kind === 'text' ? l.value : ` ${keep} `);
  return tokens
    .map((t) => (t.kind === 'strong' ? t.children.map(leaf).join('') : leaf(t)))
    .join('');
}

function sentences(text) {
  return text
    .split(/(?<=[.!?])\s+(?=[\p{Lu}])/u)
    .map((s) => s.trim())
    .filter(Boolean);
}

const words = (s) => s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w));

function countTerms(text) {
  for (const t of COUNT_TERMS) {
    const n = text.split(t).length - 1;
    if (n) counts.set(t, (counts.get(t) ?? 0) + n);
  }
}

/** Đếm mở câu hai tiếng và cụm năm tiếng lặp, theo chủ đề. */
function collectPhrases(text, topicKey) {
  for (const s of sentences(text)) {
    const w = words(s).map((x) => x.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''));
    if (w.length >= 2) {
      const k = `${w[0]} ${w[1]}`;
      openers.set(k, (openers.get(k) ?? 0) + 1);
    }
    for (let i = 0; i + 5 <= w.length; i++) {
      const g = w.slice(i, i + 5).join(' ');
      if (g.includes('x')) continue;
      if (!grams.has(g)) grams.set(g, new Set());
      grams.get(g).add(topicKey);
    }
  }
}

/**
 * Kiểm một chuỗi nội dung.
 * opts.field: tên trường ('p', 'list', 'steps', 'callout', 'table', 'explain',
 *   'keyIdeas', 'pitfalls', 'summary', 'intuition', 'complexity', 'summaryVi', 'hintVi',
 *   'caption', 'plain').
 * opts.subject, opts.strict (câu tối đa 30 tiếng thay vì 40), opts.topicKey.
 */
function checkString(text, where, opts = {}) {
  if (typeof text !== 'string' || !text) return;
  const field = opts.field ?? 'p';
  stringCount++;
  if (/[\u0000-\u0008\u000b-\u001f]/.test(text.replace(/\n/g, '')))
    errors.push(`${where}: chuỗi chứa ký tự điều khiển (escape sai trong file nguồn?): ${JSON.stringify(text.slice(0, 80))}`);

  // Spelling and dashes apply to every field.
  const nfc = text.normalize('NFC');
  const sp = [...nfc.matchAll(SPELL_TONE)]
    .map((m) => m[0])
    .filter((w) => !/^qu/i.test(w));
  const sp2 = [...nfc.matchAll(SPELL_I)].map((m) => m[0]);
  if (sp.length || sp2.length)
    errors.push(`${where}: chính tả theo kiểu "hóa, tọa, xóa" và "ký, kỹ, lý": ${[...sp, ...sp2].join(', ')}`);
  const dashOk = (field === 'table' || field === 'complexity') && text.trim() === '—';
  if (!dashOk && /[—–]/.test(text))
    errors.push(`${where}: gạch dài "—" hoặc "–" trong câu (tách câu hoặc dùng từ nối): ${JSON.stringify(text.slice(0, 90))}`);

  if (field === 'plain') {
    if (/(?<!\\)\$|`/.test(text))
      errors.push(`${where}: trường thuần (tiêu đề, goal, caption của callout...) không được có $ hay backtick: ${JSON.stringify(text)}`);
    if (/\*\*/.test(text)) errors.push(`${where}: trường thuần không in đậm: ${JSON.stringify(text)}`);
    if (/\^|<=|>=|!=|\.\.|\d+e\d+|\bC\(\w+, ?\w+\)/.test(text))
      warnings.push(`${where}: trường thuần viết theo mục 3C (n², ≤, "từ 1 đến n", 10⁹): ${JSON.stringify(text)}`);
    return;
  }

  const { tokens, issues } = tokenizeInline(text);
  if (issues.unclosedDollar)
    errors.push(`${where}: dấu $ lẻ, không đóng được công thức (dấu đô-la thật viết \\$): ${JSON.stringify(text.slice(0, 100))}`);
  if (issues.oddBold) errors.push(`${where}: số dấu ** lẻ: ${JSON.stringify(text.slice(0, 100))}`);
  if (issues.boldOnlyMath) errors.push(`${where}: cụm đậm chỉ gồm công thức: ${JSON.stringify(text.slice(0, 100))}`);
  if (issues.emptyBold) errors.push(`${where}: cụm đậm rỗng: ${JSON.stringify(text.slice(0, 100))}`);
  const bolds = tokens.filter((t) => t.kind === 'strong');
  if (bolds.length > 1 && field !== 'table')
    errors.push(`${where}: ${bolds.length} cụm đậm trong một chuỗi (tối đa 1): ${JSON.stringify(text.slice(0, 100))}`);
  for (const b of bolds) {
    const plain = b.children.map((c) => (c.kind === 'text' ? c.value : 'X')).join('').trim();
    if (field !== 'table' && /^[\d\s.,]+$/.test(plain))
      warnings.push(`${where}: không in đậm số: ${JSON.stringify(text.slice(0, 90))}`);
  }

  const leaves = tokens.flatMap((t) => (t.kind === 'strong' ? t.children : [t]));
  const maths = leaves.filter((l) => l.kind === 'math').map((l) => l.value);
  const codes = leaves.filter((l) => l.kind === 'code').map((l) => l.value);
  for (const tex of maths) checkTex(tex, where, { kind: 'inline', field });

  // 3E: trường đầu trang.
  if (field === 'summary' || field === 'intuition' || field === 'complexity') {
    for (const tex of maths) {
      if (TALL.test(tex) || /\\begin/.test(tex))
        errors.push(`${where}: ${field} không dùng lệnh cao dòng (\\frac, \\binom, \\sum, \\prod, môi trường): ${JSON.stringify(tex)}`);
      if (field !== 'complexity' && HEAD_FORBIDDEN.test(tex))
        errors.push(`${where}: ${field} hiện trước lý thuyết, ký hiệu này phải nói bằng lời (mục 3E): ${JSON.stringify(tex)}`);
    }
  }
  if (field === 'intuition' && sentences(flatten(tokens)).length > 3)
    warnings.push(`${where}: intuition quá 3 câu.`);

  // Một tên, một kiểu chữ: code không phải câu lệnh chứa X[ cùng với \mathit{X}.
  const isStatement = (c) => /(?<![=!<>])=(?!=)|\+=|-=|\+\+|--|;/.test(c);
  for (const name of new Set(maths.flatMap((t) => [...t.matchAll(/\\mathit\{(\w+)\}/g)].map((m) => m[1])))) {
    const clash = codes.find((c) => !isStatement(c) && new RegExp(`(?<![\\w])${name}\\[`).test(c));
    if (clash)
      warnings.push(`${where}: "${name}" vừa là code \`${clash}\` vừa là công thức \\mathit{${name}} trong cùng chuỗi.`);
  }

  const prose = flatten(tokens, 'X');
  for (const [label, re] of BANNED_TERMS) {
    if (field === 'summaryVi' && label.startsWith('bạn')) continue;
    const m = prose.match(re);
    if (m) errors.push(`${where}: cụm sáo rỗng "${label}" (mục 5): ${JSON.stringify(text.slice(0, 90))}`);
  }
  if (opts.subject && !['cpp-basics', 'algo-basics'].includes(opts.subject) && /(?<!\p{L})em(?!\p{L})/iu.test(prose))
    errors.push(`${where}: gọi người đọc là "em" chỉ dùng ở cpp-basics và algo-basics: ${JSON.stringify(text.slice(0, 90))}`);
  countTerms(prose);
  for (const q of prose.matchAll(/"[^"]{1,60}"|“[^”]{1,60}”/g)) quotes.push(`${where}: ${q[0]}`);

  // 7A.3: công thức hoặc code còn trần trong văn xuôi.
  let loose = flatten(tokens, ' ');
  for (const w of LETTER_WHITELIST) loose = loose.replace(w, ' ');
  for (const [label, re] of LOOSE_RULES) {
    const m = re.exec(loose);
    if (m) warnings.push(`${where}: có vẻ còn công thức ngoài $ (${label}: "${m[0].trim()}"): ${JSON.stringify(loose.trim().slice(0, 90))}`);
  }
  if (opts.subject !== 'cpp-basics' && field !== 'table') {
    // Lời giải thích code mẫu nêu tên có trong chính code đó là câu đối chiếu tên
    // với code (7A.3(d)), không phải biến toán viết nhầm.
    const inSource = (c) =>
      typeof opts.codeSource === 'string' && new RegExp(`(?<![\\w])${c}(?![\\w])`).test(opts.codeSource);
    const single = codes.find((c) => /^[A-Za-z]$/.test(c) && !inSource(c));
    if (single)
      warnings.push(`${where}: \`${single}\` là biến một chữ cái trong ô code; viết $${single}$ trừ khi đang đối chiếu tên với code.`);
  }

  // Độ dài câu và đoạn (mục 4).
  if (field !== 'table' && field !== 'complexity' && field !== 'caption') {
    const limit = opts.strict ? 30 : 40;
    const ss = sentences(flatten(tokens));
    for (const s of ss) {
      const n = words(s).length;
      if (n > limit)
        errors.push(`${where}: câu ${n} tiếng (> ${limit}), phải tách: ${JSON.stringify(s.slice(0, 80))}`);
      else if (!opts.strict && n > 30)
        warnings.push(`${where}: câu ${n} tiếng (31 đến 40, người phản biện quyết): ${JSON.stringify(s.slice(0, 80))}`);
    }
    if (['p', 'callout', 'explain', 'summaryVi', 'hintVi'].includes(field) && ss.length > 4)
      warnings.push(`${where}: đoạn ${ss.length} câu (> 4).`);
    if (['list', 'steps', 'keyIdeas', 'pitfalls'].includes(field)) {
      if (/^[\p{Ll}]/u.test(text.trim())) warnings.push(`${where}: mục danh sách phải viết hoa chữ đầu:${JSON.stringify(text.slice(0, 60))}`);
    }
    if (['keyIdeas', 'pitfalls', 'steps'].includes(field) && !/[.?!]$/.test(text.trim()))
      warnings.push(`${where}: mục ${field} thiếu dấu chấm cuối:${JSON.stringify(text.slice(-60))}`);
    if (opts.topicKey) collectPhrases(flatten(tokens), opts.topicKey);
  }
}

function checkBlocks(blocks, where, opts) {
  const perSection = (blocks ?? []).filter((b) => b.type === 'math').length;
  if (perSection > 3) warnings.push(`${where}: ${perSection} block math trong một section (tối đa 3).`);
  const callouts = (blocks ?? []).filter((b) => b.type === 'callout').length;
  if (callouts > 2) warnings.push(`${where}: ${callouts} callout trong một section (tối đa 2).`);
  for (const [i, b] of (blocks ?? []).entries()) {
    const w = `${where} block[${i}] ${b.type}`;
    if (b.type === 'math') {
      if (typeof b.tex !== 'string' || !b.tex.trim()) errors.push(`${w}: thiếu tex`);
      else {
        if (/^\s*\$|\$\s*$/.test(b.tex)) errors.push(`${w}: tex của block không có dấu $ bao ngoài.`);
        if (/[.,;]\s*$/.test(b.tex.replace(/\\end\{[^}]*\}\s*$/, ''))) warnings.push(`${w}: không đặt dấu câu cuối công thức.`);
        checkTex(b.tex, w, { kind: 'block', field: 'math' });
      }
      if (b.caption !== undefined) {
        // caption còn làm aria-label của khung công thức nên là văn bản thuần.
        checkString(b.caption, `${w}.caption`, { ...opts, field: 'plain' });
        if (/\.\s*$/.test(b.caption)) warnings.push(`${w}: caption không chấm cuối.`);
      }
    } else if (b.type === 'p') {
      checkString(b.text, w, { ...opts, field: 'p' });
    } else if (b.type === 'callout') {
      checkString(b.text, w, { ...opts, field: 'callout' });
      checkString(b.title, `${w}.title`, { ...opts, field: 'plain' });
    } else if (b.type === 'list' || b.type === 'steps') {
      (b.items ?? []).forEach((t) => checkString(t, w, { ...opts, field: b.type }));
    } else if (b.type === 'table') {
      (b.headers ?? []).forEach((t) => checkString(t, `${w} tiêu đề`, { ...opts, field: 'table' }));
      (b.rows ?? []).forEach((r) => r.forEach((t) => checkString(t, w, { ...opts, field: 'table' })));
    } else {
      errors.push(`${w}: loại block không có trong types.ts.`);
    }
  }
}

/* ------------------------------------------------------------------ */
/* Escape trong file nguồn (7C(c))                                     */
/* ------------------------------------------------------------------ */

function checkRawTs(file, rel) {
  let src = readFileSync(file, 'utf8');
  // Bỏ code mẫu: source là template literal, được khóa bằng snapshot.
  src = src.replace(/source:\s*`(?:\\[\s\S]|[^`\\])*`/g, 'source: ``');
  const lineOf = (i) => src.slice(0, i).split('\n').length;
  const lit = /'((?:\\[\s\S]|[^'\\\n])*)'|"((?:\\[\s\S]|[^"\\\n])*)"|`((?:\\[\s\S]|[^`\\])*)`/g;
  let m;
  while ((m = lit.exec(src)) !== null) {
    const q = m[0][0];
    const body = m[1] ?? m[2] ?? m[3] ?? '';
    if (q === '`' && /\$/.test(body))
      errors.push(`${rel}:${lineOf(m.index)}: template literal chứa $ (dễ thành \${...}); dùng nháy đơn.`);
    for (const r of body.matchAll(/\\+/g)) {
      if (r[0].length % 2 === 0) continue;
      const next = body[r.index + r[0].length];
      if (next === q) continue;
      errors.push(
        `${rel}:${lineOf(m.index)}: dãy ${r[0].length} dấu \\ trước "${next}" (LaTeX trong chuỗi TS cần \\\\): ${JSON.stringify(body.slice(Math.max(0, r.index - 20), r.index + 20))}`,
      );
    }
  }
}

// Trường mã nguồn C++ trong JSON (playbook examples[].code, exams solution.code):
// chuỗi một dòng chứa \n, \t... hợp lệ, không phải văn bản nên bỏ qua.
const JSON_CODE_FIELD = /"code"\s*:\s*"(?:\\[\s\S]|[^"\\])*"/g;

function checkRawJson(file, rel) {
  const src = readFileSync(file, 'utf8');
  const lines = src.split('\n').map((l) => l.replace(JSON_CODE_FIELD, '"code": ""'));
  lines.forEach((line, i) => {
    for (const r of line.matchAll(/\\+/g)) {
      if (r[0].length % 2 === 0) continue;
      const next = line[r.index + r[0].length];
      if (next === '"') continue;
      errors.push(
        `${rel}:${i + 1}: escape \\${next} trong JSON (LaTeX cần \\\\): ${JSON.stringify(line.trim().slice(Math.max(0, r.index - 40), r.index + 20))}`,
      );
    }
  });
}

/* ------------------------------------------------------------------ */
/* Nạp file                                                            */
/* ------------------------------------------------------------------ */

const roadmapCache = new Map();
function roadmapOf(subject) {
  if (!roadmapCache.has(subject)) {
    const f = path.join(CONTENT, subject, 'roadmap.json');
    roadmapCache.set(subject, existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : { stages: [], topics: [] });
  }
  return roadmapCache.get(subject);
}

/** Câu tối đa 30 tiếng cho chủ đề mức THCS và chủ đề ở chặng đầu (mục 4). */
function isStrict(subject, topicId) {
  const rm = roadmapOf(subject);
  const t = (rm.topics ?? []).find((x) => x.id === topicId);
  if (!t) return false;
  const first = [...(rm.stages ?? [])].sort((a, b) => a.order - b.order)[0];
  return t.level === 'thcs' || (first && t.stage === first.id);
}

const subjectOf = (file) => path.relative(CONTENT, file).split(path.sep)[0];

const sha = (s) => createHash('sha256').update(s).digest('hex').slice(0, 16);
const codeHashes = {};

async function checkTopicFile(file) {
  const rel = path.relative(ROOT, file).replace(/\\/g, '/');
  checkRawTs(file, rel);
  let topic;
  try {
    topic = (await loadModule(file)).default;
  } catch (e) {
    errors.push(`${rel}: không nạp được file: ${String(e.message).slice(0, 160)}`);
    return;
  }
  const subject = subjectOf(file);
  const id = path.basename(file, '.ts');
  const opts = { subject, strict: isStrict(subject, id), topicKey: `${subject}/${id}` };
  for (const [i, s] of (topic.sections ?? []).entries()) {
    checkString(s.heading, `${rel} section[${i}].heading`, { ...opts, field: 'plain' });
    checkBlocks(s.blocks, `${rel} section[${i}]`, opts);
  }
  codeHashes[rel] = (topic.code ?? []).map((c) => sha(c.source));
  for (const [i, c] of (topic.code ?? []).entries()) {
    checkString(c.title, `${rel} code[${i}].title`, { ...opts, field: 'plain' });
    checkString(c.explain, `${rel} code[${i}].explain`, { ...opts, field: 'explain', codeSource: c.source });
  }
}

function checkRoadmap(file) {
  const rel = path.relative(ROOT, file).replace(/\\/g, '/');
  checkRawJson(file, rel);
  const doc = JSON.parse(readFileSync(file, 'utf8'));
  const subject = subjectOf(file);
  for (const s of doc.stages ?? []) {
    checkString(s.title, `${rel} stage ${s.id}.title`, { subject, field: 'plain' });
    checkString(s.goal, `${rel} stage ${s.id}.goal`, { subject, field: 'plain' });
  }
  const only = targetTopics.get(subject);
  for (const t of doc.topics ?? []) {
    if (only && !only.has(t.id)) continue;
    const w = `${rel} ${t.id}`;
    const opts = { subject, strict: isStrict(subject, t.id), topicKey: `${subject}/${t.id}` };
    checkString(t.title, `${w}.title`, { ...opts, field: 'plain' });
    checkString(t.visualizationIdea, `${w}.visualizationIdea`, { ...opts, field: 'plain' });
    checkString(t.summary, `${w}.summary`, { ...opts, field: 'summary' });
    checkString(t.intuition, `${w}.intuition`, { ...opts, field: 'intuition' });
    (t.keyIdeas ?? []).forEach((x) => checkString(x, `${w}.keyIdeas`, { ...opts, field: 'keyIdeas' }));
    (t.pitfalls ?? []).forEach((x) => checkString(x, `${w}.pitfalls`, { ...opts, field: 'pitfalls' }));
    checkString(t.complexity?.time, `${w}.complexity.time`, { ...opts, field: 'complexity' });
    checkString(t.complexity?.space, `${w}.complexity.space`, { ...opts, field: 'complexity' });
  }
}

function checkProblems(file) {
  const rel = path.relative(ROOT, file).replace(/\\/g, '/');
  checkRawJson(file, rel);
  const doc = JSON.parse(readFileSync(file, 'utf8'));
  const subject = subjectOf(file);
  const only = targetTopics.get(subject);
  for (const p of doc.problems ?? []) {
    if (only && !only.has(p.topic)) continue;
    const opts = { subject, strict: isStrict(subject, p.topic), topicKey: `${subject}/${p.topic}` };
    checkString(p.summaryVi, `${rel} ${p.id}.summaryVi`, { ...opts, field: 'summaryVi' });
    checkString(p.hintVi, `${rel} ${p.id}.hintVi`, { ...opts, field: 'hintVi' });
  }
}

const readDoc = (file) => JSON.parse(readFileSync(file, 'utf8').replace(/^﻿/, ''));

/**
 * Biểu thức độ phức tạp viết không có $ bao ngoài (trang tự bọc `$...$` sau khi bỏ
 * mọi dấu $): kiểm như một công thức nội dòng độc lập.
 */
function checkBareTex(text, where) {
  if (typeof text !== 'string' || !text.trim()) {
    errors.push(`${where}: thiếu biểu thức độ phức tạp.`);
    return;
  }
  stringCount++;
  checkTex(text.replace(/\$/g, '').trim(), where, { kind: 'inline', field: 'complexity' });
}

/** Câu hỏi trắc nghiệm (QuizQuestion): đề, lựa chọn, giải thích. */
function checkQuizQuestion(q, where, opts) {
  if (!q || typeof q !== 'object') return;
  checkString(q.prompt, `${where}.prompt`, { ...opts, field: 'p' });
  (q.choices ?? []).forEach((c, i) => checkString(c, `${where}.choices[${i}]`, { ...opts, field: 'table' }));
  checkString(q.explain, `${where}.explain`, { ...opts, field: 'explain' });
}

/** exams/<id>.json (ExamProblem); bỏ qua solution.code. */
function checkExamFile(file) {
  const rel = path.relative(ROOT, file).replace(/\\/g, '/');
  checkRawJson(file, rel);
  const doc = readDoc(file);
  const opts = {};
  checkString(doc.title, `${rel} title`, { field: 'plain' });
  if (Array.isArray(doc.statement)) checkBlocks(doc.statement, `${rel} statement`, opts);
  for (const [i, st] of (doc.subtasks ?? []).entries()) {
    const w = `${rel} subtask ${st.id ?? i}`;
    checkString(st.constraints, `${w}.constraints`, { ...opts, field: 'p' });
    checkBareTex(st.targetComplexity, `${w}.targetComplexity`);
    const ld = st.ladder ?? {};
    (ld.hints ?? []).forEach((h, k) => checkString(h, `${w}.ladder.hints[${k}]`, { ...opts, field: 'hintVi' }));
    checkQuizQuestion(ld.predict, `${w}.ladder.predict`, opts);
    checkString(ld.keyIdea, `${w}.ladder.keyIdea`, { ...opts, field: 'p' });
    (ld.pitfalls ?? []).forEach((x) => checkString(x, `${w}.ladder.pitfalls`, { ...opts, field: 'pitfalls' }));
    checkBareTex(st.solution?.complexity, `${w}.solution.complexity`);
    (st.patterns ?? []).forEach((x) => checkString(x, `${w}.patterns`, { ...opts, field: 'plain' }));
  }
  checkString(doc.strategy?.note, `${rel} strategy.note`, { ...opts, field: 'p' });
}

/** playbook/<id>.json (PlaybookPattern); bỏ qua examples[].code. */
function checkPlaybookFile(file) {
  const rel = path.relative(ROOT, file).replace(/\\/g, '/');
  checkRawJson(file, rel);
  const doc = readDoc(file);
  const opts = {};
  checkString(doc.title, `${rel} title`, { field: 'plain' });
  checkString(doc.summary, `${rel} summary`, { ...opts, field: 'p' });
  (doc.signals ?? []).forEach((x) => checkString(x, `${rel} signals`, { ...opts, field: 'list' }));
  (doc.idea ?? []).forEach((x) => checkString(x, `${rel} idea`, { ...opts, field: 'p' }));
  for (const [i, ex] of (doc.examples ?? []).entries()) {
    const w = `${rel} examples[${i}]`;
    checkString(ex.statement, `${w}.statement`, { ...opts, field: 'p' });
    checkString(ex.walkthrough, `${w}.walkthrough`, { ...opts, field: 'explain', codeSource: ex.code });
    // Độ phức tạp ở playbook là chuỗi có định dạng nội dòng (có thể kèm lời).
    checkString(ex.complexity, `${w}.complexity`, { ...opts, field: 'complexity' });
  }
  (doc.pitfalls ?? []).forEach((x) => checkString(x, `${rel} pitfalls`, { ...opts, field: 'pitfalls' }));
}

/** diagnostic.json: bài chẩn đoán, mỗi câu theo chuyên đề của nó. */
function checkDiagnosticFile(file) {
  const rel = path.relative(ROOT, file).replace(/\\/g, '/');
  checkRawJson(file, rel);
  const doc = readDoc(file);
  for (const [i, q] of (doc.questions ?? []).entries()) {
    const opts = { subject: q.subject, strict: isStrict(q.subject, q.topic) };
    checkQuizQuestion(q, `${rel} ${q.id ?? i}`, opts);
  }
}

const EXAMS_DIR = path.join(CONTENT, 'exams');
const PLAYBOOK_DIR = path.join(CONTENT, 'playbook');
const DIAGNOSTIC = path.join(CONTENT, 'diagnostic.json');
const jsonIn = (dir) =>
  existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.json')).sort().map((f) => path.join(dir, f)) : [];

/** Với --style và không nêu file: quét chuỗi của mô phỏng và subjects.ts (văn bản thuần). */
function checkPlainSources() {
  const dir = path.join(ROOT, 'src', 'visualizer', 'algorithms');
  const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.ts')).map((f) => path.join(dir, f)) : [];
  files.push(path.join(CONTENT, 'subjects.ts'));
  for (const f of files) {
    const rel = path.relative(ROOT, f).replace(/\\/g, '/');
    readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
      if (/^\s*(\/\/|\*)/.test(line)) return;
      const strs = [...line.matchAll(/'((?:\\.|[^'\\])*)'|"((?:\\.|[^"\\])*)"|`((?:\\.|[^`\\])*)`/g)].map((m) => m[1] ?? m[2] ?? m[3]);
      for (const s of strs) {
        const issues = [];
        if (/[—–]/.test(s) && s.trim() !== '–' && s.trim() !== '—') issues.push('gạch dài');
        const nfc = s.normalize('NFC');
        const sp = [...nfc.matchAll(SPELL_TONE), ...nfc.matchAll(SPELL_I)].map((m) => m[0]).filter((w) => !/^qu/i.test(w));
        if (sp.length) issues.push(`chính tả ${sp.join(', ')}`);
        if (/\$(?!\{)/.test(s.replace(/\$\{[^}]*\}/g, ''))) issues.push('dấu $ (mô phỏng hiển thị văn bản thuần)');
        if (issues.length) styleLines.push(`${rel}:${i + 1}: ${issues.join('; ')}: ${JSON.stringify(s.slice(0, 70))}`);
      }
    });
  }
}

function allFiles() {
  const files = [];
  for (const d of readdirSync(CONTENT, { withFileTypes: true })) {
    if (!d.isDirectory()) continue;
    const dir = path.join(CONTENT, d.name);
    for (const f of ['roadmap.json', 'problems.json'])
      if (existsSync(path.join(dir, f))) files.push(path.join(dir, f));
    const td = path.join(dir, 'topics');
    if (existsSync(td))
      for (const f of readdirSync(td)) if (f.endsWith('.ts')) files.push(path.join(td, f));
  }
  files.push(...jsonIn(EXAMS_DIR), ...jsonIn(PLAYBOOK_DIR));
  if (existsSync(DIAGNOSTIC)) files.push(DIAGNOSTIC);
  return files;
}

const files = targets.length ? targets : allFiles();
// Khi nêu file chủ đề cùng roadmap.json/problems.json: chỉ kiểm meta và bài tập của
// đúng các chủ đề đó (một lô có thể chỉ sửa vài chủ đề của chuyên đề).
const targetTopics = new Map();
if (targets.length) {
  for (const f of targets.filter((x) => x.endsWith('.ts') && x.includes(`${path.sep}topics${path.sep}`))) {
    const s = subjectOf(f);
    if (!targetTopics.has(s)) targetTopics.set(s, new Set());
    targetTopics.get(s).add(path.basename(f, '.ts'));
  }
}
for (const f of files) {
  if (path.dirname(f) === EXAMS_DIR) checkExamFile(f);
  else if (path.dirname(f) === PLAYBOOK_DIR) checkPlaybookFile(f);
  else if (f === DIAGNOSTIC) checkDiagnosticFile(f);
  else if (f.endsWith('roadmap.json')) checkRoadmap(f);
  else if (f.endsWith('problems.json')) checkProblems(f);
  else if (f.endsWith('.ts')) await checkTopicFile(f);
}
if (showStyle && !targets.length) checkPlainSources();
rmSync(tmp, { recursive: true, force: true });

if (typeof writeSnapshot === 'string') {
  writeFileSync(writeSnapshot, JSON.stringify(codeHashes, null, 1));
  console.log(`Đã ghi dấu vân tay code mẫu của ${Object.keys(codeHashes).length} file.`);
}
if (typeof snapshotFile === 'string') {
  const snap = JSON.parse(readFileSync(snapshotFile, 'utf8'));
  for (const [rel, hashes] of Object.entries(codeHashes)) {
    const old = snap[rel];
    if (!old) continue;
    if (JSON.stringify(old) !== JSON.stringify(hashes))
      errors.push(`${rel}: code mẫu đã bị thay đổi so với bản ghi (không được sửa code trong đợt này).`);
  }
}

const cap = (list, n) => (list.length > n ? [...list.slice(0, n), `... và ${list.length - n} mục nữa`] : list);
for (const e of cap(errors, targets.length ? 200 : 60)) console.log(`  LỖI: ${e}`);
for (const w of cap(warnings, targets.length ? 200 : 25)) console.log(`  CẢNH BÁO: ${w}`);
if (showStyle) {
  const rows = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  console.log(`  Văn phong (đếm): ${rows.map(([t, n]) => `"${t}" ×${n}`).join(', ') || 'không có mục nào'}`);
  const top = [...openers.entries()].sort((a, b) => b[1] - a[1]).slice(0, 15);
  console.log(`  Mở câu hai tiếng: ${top.map(([t, n]) => `"${t}" ×${n}`).join(', ')}`);
  const rep = [...grams.entries()].filter(([, s]) => s.size >= 6).sort((a, b) => b[1].size - a[1].size);
  console.log(`  Cụm năm tiếng lặp ở từ 6 chủ đề: ${rep.length ? rep.slice(0, 20).map(([g, s]) => `"${g}" (${s.size})`).join(', ') : 'không có'}`);
  console.log(`  Ngoặc kép ngoài code (${quotes.length}):`);
  for (const q of cap(quotes, 80)) console.log(`    ${q}`);
  if (styleLines.length) {
    console.log(`  Chuỗi mô phỏng và subjects.ts cần sửa (${styleLines.length}):`);
    for (const l of cap(styleLines, 80)) console.log(`    ${l}`);
  }
}
console.log(
  `[toán học] ${files.length} file, ${stringCount} chuỗi, ${mathCount} công thức: ` +
    `${errors.length} lỗi, ${warnings.length} cảnh báo.`,
);
process.exitCode = errors.length ? 1 : 0;
