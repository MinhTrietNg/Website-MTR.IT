import { expect, test, type Page } from '@playwright/test';

// Kiểm thử khói trên trình duyệt thật: các trang chính mở được, mô phỏng chạy từng bước,
// không có lỗi console và trang không tràn ngang ở cả ba khung (desktop, tablet, mobile).

/** Chủ đề đại diện có mô phỏng, kèm chuyên đề chứa nó (theo roadmap.json). */
const SIMS: ReadonlyArray<{ subject: string; id: string }> = [
  { subject: 'graph', id: 'bfs' },
  { subject: 'graph', id: 'dijkstra' },
  { subject: 'algo-basics', id: 'binary-search' },
  { subject: 'dp', id: 'knapsack' },
  { subject: 'data-structures', id: 'segment-tree-lazy' },
  { subject: 'strings', id: 'trie' },
];

// Gom lỗi console và lỗi chưa bắt của trang trong từng test.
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

/** Mở một đường dẫn hash (HashRouter) và chờ trang tải xong. */
async function open(page: Page, hashPath: string): Promise<void> {
  await page.goto(`/#${hashPath}`, { waitUntil: 'load' });
}

/** Trang không được rộng hơn khung nhìn (không có thanh cuộn ngang). */
async function expectNoHorizontalOverflow(page: Page): Promise<void> {
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(scrollWidth, 'trang tràn ngang').toBeLessThanOrEqual(innerWidth);
}

/** Đọc một thuộc tính số trên player mô phỏng. */
async function playerNumber(page: Page, attr: 'step' | 'total'): Promise<number> {
  const v = await page.locator('.viz-player[data-total]').getAttribute(`data-${attr}`);
  return Number(v);
}

test('trang chủ mở được', async ({ page }) => {
  await open(page, '/');
  await expect(page.locator('h1').first()).toBeVisible();
  // Liên kết đầu tiên trong header thuộc menu đang đóng, nên chỉ xét phần nội dung.
  await expect(page.locator('main a[href^="#/hoc/"]').first()).toBeVisible();
  await expectNoHorizontalOverflow(page);
});

test('chuyên đề hiện lộ trình', async ({ page }) => {
  await open(page, '/hoc/graph');
  await expect(page.locator('.roadmap-page__title')).toBeVisible();
  // Lộ trình liệt kê các chủ đề, mỗi chủ đề là một liên kết tới trang bài.
  const topics = page.locator('a[href^="#/hoc/graph/"]');
  expect(await topics.count()).toBeGreaterThan(3);
  await expect(page.locator('a[href="#/hoc/graph/bfs"]').first()).toBeAttached();
  await expectNoHorizontalOverflow(page);
});

test('chủ đề hiện phần lý thuyết', async ({ page }) => {
  await open(page, '/hoc/graph/bfs');
  const theory = page.locator('section#ly-thuyet');
  await expect(theory).toBeVisible();
  await expect(theory.locator('h2')).toHaveText('Lý thuyết');
  await expectNoHorizontalOverflow(page);
});

for (const { subject, id } of SIMS) {
  test(`mô phỏng ${id} chạy từng bước`, async ({ page }) => {
    await open(page, `/hoc/${subject}/${id}`);
    await page.getByRole('tab', { name: /Mô phỏng/ }).click();
    await expect(page).toHaveURL(/tab=mo-phong/);

    const player = page.locator('.viz-player[data-total]');
    await expect(player).toBeVisible();
    const total = await playerNumber(page, 'total');
    expect(total, 'mô phỏng phải có ít nhất 4 bước').toBeGreaterThanOrEqual(4);

    const start = await playerNumber(page, 'step');
    const next = player.getByRole('button', { name: /^Bước sau/ });
    for (let i = 1; i <= 3; i++) {
      await next.click();
      await expect(player).toHaveAttribute('data-step', String(start + i));
    }
    await expectNoHorizontalOverflow(page);
  });
}
