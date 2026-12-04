import { expect, test } from '@playwright/test';

// Mô phỏng bước nhảy ý tưởng trên trang bài thi: nút nằm ở bước "ý chính" của
// bậc thang, trình mô phỏng chỉ được tải khi bấm nút, rồi chạy được từng bước.

/** Bài có mô phỏng riêng và subtask chứa nó. */
const EXAM = { id: 'hsg-hcm-v2-25-bando', subtask: 'st2' };

test('mô phỏng trong bậc thang bài thi nạp lười và chạy từng bước', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  const playerChunks: string[] = [];
  page.on('request', (r) => {
    if (/CodeTracePlayer|exam-bando-dsu/.test(r.url())) playerChunks.push(r.url());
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
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(scrollWidth, 'trang tràn ngang').toBeLessThanOrEqual(innerWidth);

  await ladder.getByRole('button', { name: 'Ẩn mô phỏng' }).click();
  await expect(player).toHaveCount(0);
  expect(errors, 'không được có lỗi console').toEqual([]);
});
