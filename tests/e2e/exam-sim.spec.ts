import { expect, test } from '@playwright/test';

// Mô phỏng bước nhảy ý tưởng trên trang bài thi: nút nằm ở bước "ý chính" của
// bậc thang, trình mô phỏng chỉ được tải khi bấm nút, rồi chạy được từng bước.

/** Các bài có mô phỏng riêng: subtask chứa nó và id file mô phỏng. */
const EXAMS = [
  { id: 'hsg-bn-v2-2425-mchar', subtask: 'st2', sim: 'exam-mchar-dp' },
  { id: 'hsg-hcm-v2-25-bando', subtask: 'st2', sim: 'exam-bando-dsu' },
  { id: 'hsg-hue-v2-2324-board', subtask: 'st3', sim: 'exam-board-corner' },
  { id: 'hsg-qt-v2-2425-gcds', subtask: 'st5', sim: 'exam-gcds-divisors' },
  { id: 'hsg-qt-v2-2425-rectpoints', subtask: 'st5', sim: 'exam-rectpoints-sweep' },
  { id: 'hsg-bn-v2-2425-narr', subtask: 'st4', sim: 'exam-narr-window' },
  { id: 'hsg-hue-v2-2324-tree', subtask: 'st5', sim: 'exam-tree-heavy' },
];

for (const EXAM of EXAMS) {
  test(`mô phỏng ${EXAM.sim} trong bậc thang nạp lười và chạy từng bước`, async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  const playerChunks: string[] = [];
  page.on('request', (r) => {
    if (r.url().includes('CodeTracePlayer') || r.url().includes(EXAM.sim)) playerChunks.push(r.url());
  });

  await page.goto(`/#/de-thi/${EXAM.id}`, { waitUntil: 'load' });
  await page.getByRole('button', { name: 'Bỏ qua phiếu' }).click();
  const ladder = page.locator(`.xp-ladder[data-subtask="${EXAM.subtask}"]`);
  await ladder.locator('.xp-ladder__toggle').click();

  // Mở dần các bước; gặp câu đoán thì chọn một đáp án để đi tiếp.
  const toggle = ladder.getByRole('button', { name: 'Xem mô phỏng từng bước' });
  for (let k = 0; k < 12 && (await toggle.count()) === 0; k++) {
    const choice = ladder.locator('.xp-choice:not([disabled])').first();
    if (await choice.count()) await choice.click();
    else await ladder.locator('.xp-ladder__body > .xp-btn').click();
  }
  await expect(toggle).toBeVisible();
  expect(playerChunks, 'chưa bấm nút thì chưa tải trình mô phỏng').toEqual([]);

  await toggle.click();
  const player = ladder.locator('.viz-player[data-total]');
  await expect(player).toBeVisible();
  expect(playerChunks.length).toBeGreaterThan(0);
  expect(Number(await player.getAttribute('data-total'))).toBeGreaterThanOrEqual(4);

  const next = player.getByRole('button', { name: /^Bước sau/ });
  for (let i = 1; i <= 3; i++) {
    await next.click();
    await expect(player).toHaveAttribute('data-step', String(i));
  }
  // Mọi nút của thanh điều khiển nằm gọn trong player (không bị cắt ở mép phải).
  const cut = await player.evaluate((el) => {
    const edge = el.getBoundingClientRect().right;
    return [...el.querySelectorAll('.viz-controls button')]
      .filter((b) => b.getBoundingClientRect().width > 0 && b.getBoundingClientRect().right > edge)
      .map((b) => b.getAttribute('aria-label'));
  });
  expect(cut, 'nút điều khiển bị cắt ở mép phải').toEqual([]);

  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(scrollWidth, 'trang tràn ngang').toBeLessThanOrEqual(innerWidth);

  await ladder.getByRole('button', { name: 'Ẩn mô phỏng' }).click();
  await expect(player).toHaveCount(0);
  expect(errors, 'không được có lỗi console').toEqual([]);
  });
}

// Đổi bộ lọc làm các thẻ đã hiện đổi `delay`; thẻ phải giữ trạng thái đã hiện
// (opacity 1), không được ẩn lại. Playwright `toBeVisible` không xét opacity.
test('kho đề: bấm chip lọc, thẻ đầu vẫn hiện (opacity 1)', async ({ page }) => {
  await page.goto('/#/de-thi', { waitUntil: 'load' });
  const chips = page.locator('.xl-chips .xl-chip[aria-pressed="false"]');
  await expect(chips.first()).toBeVisible();
  await chips.first().click();
  const first = page.locator('.xl-card').first();
  await expect(first).toBeVisible();
  const item = first.locator('xpath=ancestor::li[contains(@class, "u-reveal")][1]');
  await expect(item).toHaveClass(/\bis-in\b/);
  await expect
    .poll(() => item.evaluate((el) => getComputedStyle(el).opacity))
    .toBe('1');
});
