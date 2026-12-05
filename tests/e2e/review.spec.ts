import { expect, test, type Page } from '@playwright/test';

// Màn hình ôn cách quãng `/on-tap` trên trình duyệt thật: trạng thái rỗng, một
// buổi ôn đủ hai loại thẻ (sổ lỗi, câu hỏi cuối bài) chỉ bằng bàn phím, lịch
// được lưu lại và liên kết từ trang tiến độ.

const DAY = 86_400_000;
const CLIENT = '00000000-0000-4000-8000-00000000000a';

let errors: string[] = [];

test.beforeEach(({ page }) => {
  errors = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
});

test.afterEach(() => {
  expect(errors, 'không được có lỗi console').toEqual([]);
});

async function expectNoHorizontalOverflow(page: Page): Promise<void> {
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(scrollWidth, 'trang tràn ngang').toBeLessThanOrEqual(innerWidth);
}

/**
 * Gieo kho cục bộ một lần trước khi trang chạy: một mục sổ lỗi tự ghi (tạo 6
 * ngày trước) và kết quả câu hỏi cuối bài của chủ đề BFS làm 10 ngày trước,
 * nên mọi câu của chủ đề đó đều đã đến hạn.
 */
async function seed(page: Page): Promise<void> {
  await page.addInitScript(
    ([day, client]) => {
      if (localStorage.getItem('mtr.test.seeded')) return;
      localStorage.setItem('mtr.test.seeded', '1');
      const now = Date.now();
      const rec = (id: string, data: unknown) => ({
        id,
        updatedAt: now - 6 * (day as number),
        clientId: client,
        deleted: false,
        data,
      });
      const put = (name: string, records: Record<string, unknown>) =>
        localStorage.setItem(`mtr.store.${name}`, JSON.stringify({ schema: 1, records }));
      put('mistakes', {
        m1: rec('m1', {
          topicId: 'bfs',
          kind: 'overflow',
          note: 'Khoảng cách tới $10^{12}$ mà dùng `int`: tràn số.',
          source: 'manual',
          createdAt: now - 6 * (day as number),
        }),
      });
      put('quizResults', {
        'graph/bfs': rec('graph/bfs', {
          subjectId: 'graph',
          topicId: 'bfs',
          correct: 4,
          total: 4,
          attempts: 1,
          lastAttemptAt: now - 10 * (day as number),
        }),
      });
    },
    [DAY, CLIENT] as const,
  );
}

test('chưa có thẻ: trạng thái rỗng kèm đường dẫn tới nơi tạo thẻ', async ({ page }) => {
  await page.goto('/#/on-tap', { waitUntil: 'load' });
  await expect(page.getByRole('heading', { name: 'Chưa có thẻ nào để ôn' })).toBeVisible();
  await expect(page.locator('main a[href="#/tien-do"]').first()).toBeVisible();
  await expect(page.locator('main a[href="#/"]').first()).toBeVisible();
  await expectNoHorizontalOverflow(page);
});

test('ôn một buổi bằng bàn phím: sổ lỗi rồi câu hỏi, lưu lịch', async ({ page }) => {
  await seed(page);
  await page.goto('/#/on-tap', { waitUntil: 'load' });

  const status = page.locator('#rv-status');
  await expect(status).toHaveText(/Hôm nay có \d+ thẻ đến hạn/);
  const total = Number((await status.innerText()).match(/\d+/)?.[0]);
  expect(total).toBeGreaterThanOrEqual(2);
  await expectNoHorizontalOverflow(page);

  const start = page.getByRole('button', { name: /Bắt đầu ôn/ });
  await start.focus();
  await page.keyboard.press('Enter');

  // Thẻ đầu là mục sổ lỗi: ghi chú chỉ hiện sau khi bấm "Xem ghi chú".
  const card = page.locator('.rv-card');
  await expect(card).toContainText(`Thẻ 1/${total}`);
  await expect(card).not.toContainText('tràn số.');
  const reveal = page.getByRole('button', { name: 'Xem ghi chú' });
  await reveal.focus();
  await page.keyboard.press('Enter');
  await expect(card.locator('.pp-mistake__note .katex').first()).toBeVisible();
  await expect(card).toContainText('tràn số.');
  // Thẻ chưa có bậc: ba mức cùng hẹn ngày mai, trang phải nói rõ điều đó.
  await expect(card.locator('.rv-grade__hint')).toContainText('mức nào cũng hẹn ngày mai');
  await expectNoHorizontalOverflow(page);
  for (const btn of await card.locator('.rv-grade__btn').all()) {
    const box = await btn.boundingBox();
    expect(box?.height ?? 0, 'vùng bấm tự đánh giá').toBeGreaterThanOrEqual(40);
  }
  await page.keyboard.press('3');

  // Các thẻ còn lại là câu hỏi cuối bài: phải trả lời rồi mới thấy giải thích.
  for (let i = 2; i <= total; i++) {
    await expect(card).toContainText(`Thẻ ${i}/${total}`);
    await expect(card.locator('.topic-quiz__verdict')).toHaveCount(0);
    await expect(card.locator('.rv-grade')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Kiểm tra' })).toBeDisabled();
    await card.locator('input[type="radio"]').first().focus();
    await page.keyboard.press('Space');
    const check = page.getByRole('button', { name: 'Kiểm tra' });
    await check.focus();
    await page.keyboard.press('Enter');
    const verdict = card.locator('.topic-quiz__verdict');
    await expect(verdict).toBeVisible();
    await expectNoHorizontalOverflow(page);
    const grades = card.locator('.rv-grade__btn');
    if (await verdict.evaluate((el) => el.classList.contains('is-wrong'))) {
      // Vừa trả lời sai: không được chọn "Nhớ rõ".
      await expect(grades).toHaveCount(2);
      await expect(card.getByRole('button', { name: /Nhớ rõ/ })).toHaveCount(0);
    } else {
      // Câu làm đúng đứng sẵn ở bậc 3 ngày: ba mức hẹn ba ngày khác nhau.
      await expect(grades).toHaveCount(3);
      await expect(grades.nth(0)).toContainText('ôn lại ngày mai');
      await expect(grades.nth(1)).toContainText('ôn lại sau 3 ngày');
      await expect(grades.nth(2)).toContainText('ôn lại sau 7 ngày');
    }
    await page.keyboard.press(i % 2 === 0 ? '1' : '2');
  }

  await expect(status).toHaveText(`Xong buổi ôn: ${total} thẻ`);
  await expect(status).toBeFocused();
  await expect(page.getByTestId('rv-next')).toContainText('Lần ôn kế: ngày mai');
  await expectNoHorizontalOverflow(page);

  // Lịch đã nằm trong kho: tải lại trang thì hôm nay không còn thẻ đến hạn.
  const saved = await page.evaluate(() => {
    const doc = JSON.parse(localStorage.getItem('mtr.store.reviewCards') ?? '{}');
    return Object.keys(doc.records ?? {}).length;
  });
  expect(saved).toBe(total);
  await page.reload({ waitUntil: 'load' });
  await expect(status).toHaveText('Hôm nay không còn thẻ nào đến hạn');
});

test('trang tiến độ có liên kết ôn tập kèm số thẻ đến hạn', async ({ page }) => {
  await seed(page);
  await page.goto('/#/tien-do', { waitUntil: 'load' });
  await expect(page.locator('.pp-review__count')).toHaveText(/\d+ thẻ đến hạn hôm nay/);
  await expectNoHorizontalOverflow(page);
  await page.locator('.pp-review a').click();
  await expect(page.getByRole('heading', { level: 1, name: 'Ôn tập' })).toBeVisible();
  await expect(page.locator('#rv-status')).toHaveText(/Hôm nay có \d+ thẻ đến hạn/);
});

test('xóa mục sổ lỗi thì thẻ của mục đó biến mất', async ({ page }) => {
  await seed(page);
  await page.goto('/#/on-tap', { waitUntil: 'load' });
  const status = page.locator('#rv-status');
  await expect(status).toHaveText(/Hôm nay có \d+ thẻ đến hạn/);
  const before = Number((await status.innerText()).match(/\d+/)?.[0]);

  // Xóa mềm đúng như kho làm: thay bản ghi bằng bia mộ mới hơn.
  await page.evaluate((client) => {
    const key = 'mtr.store.mistakes';
    const doc = JSON.parse(localStorage.getItem(key) ?? '{}');
    doc.records.m1 = {
      id: 'm1',
      updatedAt: Date.now(),
      clientId: client,
      deleted: true,
      data: null,
    };
    localStorage.setItem(key, JSON.stringify(doc));
  }, CLIENT);
  await page.reload({ waitUntil: 'load' });
  await expect(status).toHaveText(`Hôm nay có ${before - 1} thẻ đến hạn`);
});

test('phím 1/2/3: không chấm khi chưa lật thẻ, giữ phím chỉ chấm một thẻ', async ({ page }) => {
  await seed(page);
  await page.goto('/#/on-tap', { waitUntil: 'load' });
  await page.getByRole('button', { name: /Bắt đầu ôn/ }).click();
  const card = page.locator('.rv-card');
  await expect(card).toContainText('Thẻ 1/');

  // Mặt trước: phím số không làm gì.
  for (const key of ['1', '2', '3']) await page.keyboard.press(key);
  await expect(card).toContainText('Thẻ 1/');
  await expect(page.getByRole('button', { name: 'Xem ghi chú' })).toBeVisible();

  // Lật thẻ rồi giữ phím 3: lần nhấn lặp không được chấm luôn thẻ kế.
  await page.getByRole('button', { name: 'Xem ghi chú' }).click();
  await expect(card.locator('.rv-grade')).toBeVisible();
  await page.keyboard.down('3');
  await page.keyboard.down('3');
  await page.keyboard.down('3');
  await page.keyboard.up('3');
  await expect(card).toContainText('Thẻ 2/');

  // Thẻ vừa thay đang ở mặt trước: phím số vẫn không chấm.
  for (const key of ['1', '2', '3']) await page.keyboard.press(key);
  await expect(card).toContainText('Thẻ 2/');
  await expect(card.locator('.rv-grade')).toHaveCount(0);
  const saved = await page.evaluate(() => {
    const doc = JSON.parse(localStorage.getItem('mtr.store.reviewCards') ?? '{}');
    return Object.keys(doc.records ?? {}).length;
  });
  expect(saved).toBe(1);
});

test('không ghi được lịch xuống máy thì hiện cảnh báo', async ({ page }) => {
  await seed(page);
  // Giả lập bộ nhớ đầy riêng cho bộ lịch ôn.
  await page.addInitScript(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function setItem(key: string, value: string) {
      if (key === 'mtr.store.reviewCards') throw new DOMException('đầy', 'QuotaExceededError');
      original.call(this, key, value);
    };
  });
  await page.goto('/#/on-tap', { waitUntil: 'load' });
  await page.getByRole('button', { name: /Bắt đầu ôn/ }).click();
  await page.getByRole('button', { name: 'Xem ghi chú' }).click();
  await expect(page.locator('.rv-session .pp-warn')).toHaveCount(0);
  await page.getByRole('button', { name: /Nhớ rõ/ }).click();
  await expect(page.locator('.rv-session .pp-warn')).toContainText('Không lưu được lịch ôn');
  await expect(page.locator('.rv-card')).toContainText('Thẻ 2/');
});

test('header ở 900px và 768px có mục Ôn tập và không ép nút học tiếp', async ({ page }) => {
  const link = page.locator('.layout-nav a.layout-nav-review[href="#/on-tap"]');
  await page.setViewportSize({ width: 900, height: 700 });
  await page.goto('/#/on-tap', { waitUntil: 'load' });
  await expect(link).toBeVisible();
  await expectNoHorizontalOverflow(page);
  await page.setViewportSize({ width: 768, height: 700 });
  await expect(link).toBeVisible();
  await expect(page.locator('.layout-footer a[href="#/on-tap"]')).toBeVisible();
  await expectNoHorizontalOverflow(page);
});
