#!/usr/bin/env node
// Quét bố cục MỌI mô phỏng trên Chromium thật ở bốn khung màn hình. Chạy tay, không nằm trong CI.
// Mô phỏng của chủ đề mở ở tab mô phỏng; mô phỏng riêng của kho đề mở trong bậc thang trang bài thi.
// Cách dùng: node scripts/sweep-layout.mjs [baseUrl] [--only id1,id2]
//   Không truyền baseUrl thì tự bật scripts/serve-dist.mjs (cần build trước: npm run build).
// Mỗi mô phỏng được đo ở bước 0, bước giữa và gần cuối:
//   - nút điều khiển nằm gọn trong vùng dock, dock không tràn khỏi player;
//   - các vùng lưới của player (chú giải, sân khấu, mô tả, tab, rail, code, dock) không chồng nhau;
//   - khung cuộn nào tràn nội dung thì phải có thuộc tính data-more (mép mờ báo còn nội dung);
//   - không có lỗi console hay lỗi chưa bắt.
// In bảng tổng kết, ghi chi tiết vào test-results/sweep-layout.json, thoát mã 1 khi có lỗi.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 4322;

const args = process.argv.slice(2);
const onlyIdx = args.indexOf('--only');
const ONLY = onlyIdx >= 0 ? new Set((args[onlyIdx + 1] ?? '').split(',').filter(Boolean)) : null;
const baseArg = args.find((a, i) => /^https?:\/\//.test(a) && args[i - 1] !== '--only');

const VIEWPORTS = [
  { key: 'desktop', width: 1366, height: 800, scale: 1, mobile: false },
  { key: 'tablet', width: 768, height: 1024, scale: 1, mobile: false },
  { key: 'mobile', width: 375, height: 812, scale: 2, mobile: true },
  { key: 'small', width: 360, height: 640, scale: 2, mobile: true },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Ánh xạ topic id -> chuyên đề, đọc từ roadmap.json của từng chuyên đề. */
function subjectMap() {
  const map = {};
  const content = path.join(ROOT, 'src/content');
  for (const d of readdirSync(content, { withFileTypes: true })) {
    const file = path.join(content, d.name, 'roadmap.json');
    if (!d.isDirectory() || !existsSync(file)) continue;
    const roadmap = JSON.parse(readFileSync(file, 'utf8'));
    for (const t of roadmap.topics ?? []) map[t.id] = d.name;
  }
  return map;
}

/**
 * Mô phỏng riêng của kho đề: subtask khai báo `visualization` là id không trùng
 * chủ đề nào. Trả về id mô phỏng -> bài và subtask chứa nó (trang `/de-thi/<bài>`).
 */
function examSimMap(subjectOf) {
  const map = {};
  const dir = path.join(ROOT, 'src/content/exams');
  if (!existsSync(dir)) return map;
  for (const f of readdirSync(dir).filter((n) => n.endsWith('.json')).sort()) {
    const exam = JSON.parse(readFileSync(path.join(dir, f), 'utf8'));
    for (const st of exam.subtasks ?? []) {
      const id = st.visualization;
      if (typeof id === 'string' && !subjectOf[id] && !map[id]) {
        map[id] = { exam: f.replace(/\.json$/, ''), subtask: st.id };
      }
    }
  }
  return map;
}

/**
 * Mọi mô phỏng (tên file trong algorithms/) có chỗ hiển thị: tab mô phỏng của
 * chủ đề cùng id, hoặc bậc thang subtask của một bài trong kho đề.
 */
function listSims(subjectOf, examOf) {
  const ids = readdirSync(path.join(ROOT, 'src/visualizer/algorithms'))
    .filter((f) => f.endsWith('.ts'))
    .map((f) => f.replace(/\.ts$/, ''));
  const orphan = ids.filter((id) => !subjectOf[id] && !examOf[id]);
  if (orphan.length) {
    console.warn(`Bỏ qua mô phỏng không có trong roadmap lẫn kho đề: ${orphan.join(', ')}`);
  }
  return ids.filter((id) => (subjectOf[id] || examOf[id]) && (!ONLY || ONLY.has(id)));
}

/** Bật server tĩnh phục vụ dist/ và chờ tới khi trả lời được. */
async function startServer() {
  if (!existsSync(path.join(ROOT, 'dist/index.html'))) {
    console.error('Chưa có dist/index.html. Hãy chạy "npm run build" trước.');
    process.exit(2);
  }
  const child = spawn(process.execPath, [path.join(ROOT, 'scripts/serve-dist.mjs'), String(PORT)], {
    cwd: ROOT,
    stdio: 'ignore',
  });
  const url = `http://127.0.0.1:${PORT}`;
  for (let i = 0; i < 100; i++) {
    try {
      if ((await fetch(url)).ok) return { url, stop: () => child.kill() };
    } catch {
      // Server chưa sẵn sàng, chờ thêm.
    }
    await sleep(100);
  }
  child.kill();
  throw new Error(`Không bật được server ở cổng ${PORT}`);
}

/** Đo bố cục player trong trang; trả null nếu chưa có player. Chạy trong trình duyệt. */
function measure() {
  const P = document.querySelector('.viz-player[data-total]');
  if (!P) return null;
  const R = (e) => e.getBoundingClientRect();
  const issues = [];
  const p = R(P);

  // Nút điều khiển phải nằm trong dock, dock nằm trong player.
  const dock = P.querySelector('.viz-player__dock');
  const d = R(dock);
  for (const b of dock.querySelectorAll('.viz-btn')) {
    const r = R(b);
    if (r.width === 0) continue;
    if (r.top < d.top - 1 || r.bottom > d.bottom + 1) {
      const label = b.getAttribute('aria-label') ?? '?';
      issues.push(`nút "${label}" tràn dock ${Math.round(d.top - r.top)}/${Math.round(r.bottom - d.bottom)}`);
    }
  }
  if (d.bottom > p.bottom + 1) issues.push(`dock tràn player ${Math.round(d.bottom - p.bottom)}px`);

  // Các vùng lưới đang hiển thị không được chồng lên nhau.
  const areas = ['legend', 'stage', 'desc', 'tabs', 'rail', 'code', 'dock']
    .map((k) => [k, P.querySelector(`.viz-player__${k}`)])
    .filter(([, e]) => e && R(e).height > 0 && R(e).width > 0)
    .map(([k, e]) => [k, R(e)]);
  for (let i = 0; i < areas.length; i++) {
    for (let j = i + 1; j < areas.length; j++) {
      const [a, ra] = areas[i];
      const [b, rb] = areas[j];
      const ox = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left);
      const oy = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
      if (ox > 1 && oy > 1) issues.push(`${a} chồng ${b} ${Math.round(oy)}px`);
    }
  }

  // Khung cuộn có nội dung tràn phải gắn data-more để hiện mép mờ.
  const scrollers = [
    ...P.querySelectorAll('.viz-player__legend, .viz-board__scroll, .viz-player__rail, .viz-struct'),
  ].filter((e) => !e.closest('.viz-rail-measure') && R(e).height > 0);
  for (const e of scrollers) {
    const ox = e.scrollWidth - e.clientWidth;
    const oy = e.scrollHeight - e.clientHeight;
    if ((ox > 2 || oy > 2) && !e.dataset.more) {
      issues.push(`${e.className.split(' ')[0]} tràn (${ox},${oy}) không có data-more`);
    }
  }

  return {
    playerH: Math.round(p.height),
    stageH: Math.round(R(P.querySelector('.viz-player__stage')).height),
    overflowX: document.documentElement.scrollWidth - window.innerWidth,
    issues,
  };
}

/** Nhảy tới bước `stop` qua thanh tua (đặt stop - 1) rồi bấm "Bước sau" một lần thật. */
async function goToStep(page, vp, stop) {
  await page.evaluate((v) => {
    const el = document.querySelector('.viz-seek');
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    set.call(el, String(v));
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }, Math.max(0, stop - 1));
  if (stop > 0) {
    const next = page.locator('.viz-player button[aria-label^="Bước sau"]').first();
    if (vp.mobile) await next.tap();
    else await next.click();
  }
  await sleep(300);
  return page.evaluate(() => Number(document.querySelector('.viz-player').dataset.step));
}

/**
 * Mở mô phỏng nằm trong bậc thang của trang bài thi: bỏ qua phiếu ước lượng, mở
 * bậc thang của subtask, mở từng bước (trả lời câu đoán nếu có) tới khi thấy nút
 * mô phỏng rồi bấm nút đó.
 */
async function openExamSim(page, vp, { subtask }) {
  const tap = (loc) => (vp.mobile ? loc.tap() : loc.click());
  await page.waitForSelector('.xp-ladders', { timeout: 10_000 });
  const skip = page.getByRole('button', { name: 'Bỏ qua phiếu' });
  if (await skip.count()) await tap(skip);
  const ladder = page.locator(`.xp-ladder[data-subtask="${subtask}"]`);
  await tap(ladder.locator('.xp-ladder__toggle'));
  const toggle = ladder.locator('.xp-sim__toggle');
  for (let k = 0; k < 12 && !(await toggle.count()); k++) {
    const choice = ladder.locator('.xp-choice:not([disabled])').first();
    if (await choice.count()) await tap(choice);
    else await tap(ladder.locator('.xp-ladder__body > .xp-btn'));
  }
  await tap(toggle);
}

/** Trang không có mô phỏng nhưng vẫn quét tràn ngang ở mọi khung. */
const PAGES = ['/on-tap'];

/**
 * Đo tràn ngang của cả trang: độ rộng cuộn thừa và các phần tử trong `main`
 * vượt mép khung nhìn mà không nằm trong một khung tự cuộn hay bị cắt.
 */
function measurePage() {
  const vw = document.documentElement.clientWidth;
  const overflowX = Math.max(0, document.documentElement.scrollWidth - vw);
  const clipped = (el) => {
    for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
      if (getComputedStyle(a).overflowX !== 'visible') return true;
    }
    return false;
  };
  const outside = [];
  for (const el of document.querySelectorAll('main *')) {
    if (outside.length >= 5) break;
    if (el.closest('.visually-hidden')) continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    if ((r.right > vw + 1 || r.left < -1) && !clipped(el)) {
      const cls = typeof el.className === 'string' ? el.className.split(' ')[0] : '';
      outside.push(`${el.tagName.toLowerCase()}${cls ? `.${cls}` : ''} ${Math.round(r.left)}..${Math.round(r.right)}`);
    }
  }
  return { overflowX, outside };
}

async function sweepViewport(browser, vp, base, sims, subjectOf, examOf) {
  const ctx = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
    deviceScaleFactor: vp.scale,
    isMobile: vp.mobile,
    hasTouch: vp.mobile,
    locale: 'vi-VN',
  });
  const page = await ctx.newPage();
  let errs = [];
  page.on('console', (m) => m.type() === 'error' && errs.push(`console: ${m.text().slice(0, 160)}`));
  page.on('pageerror', (e) => errs.push(`pageerror: ${String(e).slice(0, 160)}`));

  const rows = [];
  for (const id of sims) {
    errs = [];
    const issues = [];
    const exam = subjectOf[id] ? null : examOf[id];
    if (exam) {
      await page.goto(`${base}/#/de-thi/${exam.exam}`, { waitUntil: 'load' });
      // Lỗi khi mở bậc thang không dừng lượt quét: bước dưới sẽ báo "không thấy player".
      await openExamSim(page, vp, exam).catch((e) => issues.push(`mở bậc thang: ${String(e).slice(0, 120)}`));
    } else {
      await page.goto(`${base}/#/hoc/${subjectOf[id]}/${id}?tab=mo-phong`, { waitUntil: 'load' });
      await page.evaluate(() => window.scrollTo(0, 0));
    }
    const found = await page
      .waitForSelector('.viz-player[data-total]', { timeout: 10_000 })
      .then(() => true)
      .catch(() => false);
    let total = 0;
    let m = null;
    if (!found) {
      issues.push('không thấy player');
    } else {
      // Trang bài thi dài: đưa player vào khung nhìn trước khi đo và bấm nút.
      if (exam) {
        await page.evaluate(() => document.querySelector('.viz-player').scrollIntoView({ block: 'start' }));
      }
      await sleep(400);
      total = await page.evaluate(() => Number(document.querySelector('.viz-player').dataset.total));
      const stops = [...new Set([0, Math.floor(total / 2), Math.max(0, total - 2)])];
      for (const stop of stops) {
        const at = await goToStep(page, vp, stop);
        if (at !== stop) issues.push(`[b${stop}] không tới được bước (đang ở ${at})`);
        m = await page.evaluate(measure);
        if (!m) break;
        issues.push(...m.issues.map((x) => `[b${stop}] ${x}`));
        if (m.overflowX > 0) issues.push(`[b${stop}] trang tràn ngang ${m.overflowX}px`);
      }
    }
    issues.push(...errs);
    rows.push({ vp: vp.key, id, total, playerH: m?.playerH, stageH: m?.stageH, issues: [...new Set(issues)] });
  }
  for (const route of PAGES) {
    errs = [];
    const issues = [];
    await page.goto(`${base}/#${route}`, { waitUntil: 'load' });
    const found = await page
      .waitForSelector('main h1', { timeout: 10_000 })
      .then(() => true)
      .catch(() => false);
    if (!found) issues.push('không thấy tiêu đề trang');
    else {
      await sleep(400);
      const p = await page.evaluate(measurePage);
      if (p.overflowX > 0) issues.push(`trang tràn ngang ${p.overflowX}px`);
      issues.push(...p.outside.map((x) => `tràn khỏi khung: ${x}`));
    }
    issues.push(...errs);
    rows.push({ vp: vp.key, id: `trang ${route}`, page: true, total: 0, issues: [...new Set(issues)] });
  }
  await ctx.close();
  return rows;
}

const subjectOf = subjectMap();
const examOf = examSimMap(subjectOf);
const sims = listSims(subjectOf, examOf);
if (!sims.length) {
  console.error('Không có mô phỏng nào để quét.');
  process.exit(2);
}
const server = baseArg ? { url: baseArg.replace(/\/$/, ''), stop: () => {} } : await startServer();
const browser = await chromium.launch({ headless: true });
const report = [];
try {
  for (const vp of VIEWPORTS) {
    report.push(...(await sweepViewport(browser, vp, server.url, sims, subjectOf, examOf)));
  }
} finally {
  await browser.close();
  server.stop();
}

const outDir = path.join(ROOT, 'test-results');
mkdirSync(outDir, { recursive: true });
writeFileSync(path.join(outDir, 'sweep-layout.json'), JSON.stringify(report, null, 1));

// Bảng tổng kết theo khung màn hình.
const summary = VIEWPORTS.map((vp) => {
  const rs = report.filter((r) => r.vp === vp.key);
  const sizes = rs.map((r) => r.stageH).filter((x) => x !== undefined);
  return {
    khung: `${vp.key} ${vp.width}x${vp.height}`,
    'mô phỏng': rs.filter((r) => !r.page).length,
    trang: rs.filter((r) => r.page).length,
    'có lỗi': rs.filter((r) => r.issues.length).length,
    'stage nhỏ nhất (px)': sizes.length ? Math.min(...sizes) : '-',
  };
});
console.table(summary);

const bad = report.filter((r) => r.issues.length);
for (const r of bad) console.log(`${r.vp} ${r.id}: ${r.issues.join(' | ')}`);
console.log(`Tổng: ${report.length} lượt quét ((${sims.length} mô phỏng + ${PAGES.length} trang) x ${VIEWPORTS.length} khung), ${bad.length} lượt có lỗi.`);
process.exit(bad.length ? 1 : 0);
