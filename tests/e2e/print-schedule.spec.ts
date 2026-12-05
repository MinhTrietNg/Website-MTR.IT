import { expect, test, type Page } from '@playwright/test';

// Bản in của "Lịch học theo tuần" (/lo-trinh), kiểm bằng chế độ in của trình duyệt.
// Khóa ba lỗi đã gặp: CSS in rò sang trang khác làm trang đó in ra giấy trắng, bản in
// còn nút bấm, và dòng cảnh báo ghi sai số giờ khi lịch đã qua tuần cuối.

const PROFILE_KEY = 'mtr.profile';
const DAY_MS = 24 * 60 * 60 * 1000;

/** Hồ sơ mẫu: HSG 9, đã biết nhập môn tới vòng lặp, 12 tuần × 6 giờ. */
function profile(extra: Record<string, unknown> = {}): string {
  return JSON.stringify({
    version: 1,
    profile: {
      exam: 'hsg9',
      grade: 9,
      weeks: 12,
      hoursPerWeek: 6,
      pace: 'vua',
      known: [
        'cpp-basics/hello-cpp',
        'cpp-basics/variables-io',
        'cpp-basics/operators-expressions',
        'cpp-basics/conditionals',
        'cpp-basics/loops',
      ],
      savedAt: new Date().toISOString(),
      ...extra,
    },
  });
}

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

/** Mở /lo-trinh với hồ sơ đã lưu sẵn và chờ lịch xếp xong. */
async function openSchedule(page: Page, saved: string): Promise<void> {
  await page.goto('/', { waitUntil: 'load' });
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [PROFILE_KEY, saved]);
  await page.goto('/#/lo-trinh', { waitUntil: 'load' });
  await expect(page.locator('.ps-sum')).toBeVisible();
}

const print = (page: Page) => page.emulateMedia({ media: 'print' });

test('ghé lịch học rồi sang trang chủ: trang chủ vẫn in ra nội dung', async ({ page }) => {
  await openSchedule(page, profile());
  // Chuyển trang trong ứng dụng (không tải lại) để CSS của lịch còn nằm trong trang.
  await page.evaluate(() => {
    window.location.hash = '#/';
  });
  const title = page.locator('#home-title');
  await expect(title).toBeVisible();
  await print(page);
  await expect(title).toBeVisible();
  await expect(page.locator('.ps')).toHaveCount(0);
});

test('biểu mẫu chưa có lịch vẫn in ra nội dung', async ({ page }) => {
  await page.goto('/#/lo-trinh', { waitUntil: 'load' });
  const form = page.locator('.lp-form');
  await expect(form).toBeVisible();
  await print(page);
  await expect(form).toBeVisible();
  await expect(page.getByRole('heading', { level: 1, name: 'Lộ trình của em' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Tiếp: làm bài chẩn đoán/ })).toBeVisible();
});

test('bản in của lịch: đủ 12 tuần, có tên kỳ thi, không nút, không thanh đầu trang', async ({
  page,
}) => {
  await openSchedule(page, profile());
  const schedule = page.locator('.ps');
  const exam = schedule.getByText('Kỳ thi: HSG lớp 9');
  // Trên màn hình: có nút, dòng kỳ thi chỉ dành cho giấy nên ẩn.
  await expect(schedule.getByRole('button', { name: 'In lịch' })).toBeVisible();
  await expect(exam).toBeHidden();

  await print(page);
  // Mở các tuần bằng đúng sự kiện mà trình duyệt phát ra trước khi in (Ctrl+P).
  await page.evaluate(() => {
    window.dispatchEvent(new Event('beforeprint'));
  });

  await expect(schedule).toBeVisible();
  await expect(exam).toBeVisible();
  for (let week = 1; week <= 12; week++) {
    const details = schedule.locator('details.ps-week').filter({
      has: page.locator('summary', { hasText: new RegExp(`^Tuần ${week} ·`) }),
    });
    await expect(details).toHaveCount(1);
    await expect(details.locator('summary')).toBeVisible();
    await expect(details.locator('.ps-item').first()).toBeVisible();
  }
  await expect(schedule.locator('.ps-dropped .ps-item').first()).toBeVisible();

  // Không nút nào còn hiện, kể cả nút trong ô cảnh báo; không còn phần ngoài lịch.
  const shownButtons = await page.evaluate(
    () =>
      [...document.querySelectorAll('button')].filter((b) => b.getClientRects().length > 0)
        .length,
  );
  expect(shownButtons, 'bản in không được có nút').toBe(0);
  await expect(page.locator('header').first()).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Hồ sơ học của em' })).toBeHidden();

  // Chữ đen trên nền trắng, không phụ thuộc chế độ sáng/tối.
  const colors = await schedule.evaluate((el) => {
    const cs = getComputedStyle(el);
    return {
      text: cs.color,
      background: cs.backgroundColor,
      page: getComputedStyle(document.body).backgroundColor,
    };
  });
  expect(colors).toEqual({
    text: 'rgb(0, 0, 0)',
    background: 'rgb(255, 255, 255)',
    page: 'rgb(255, 255, 255)',
  });
});

test('bản in ở chế độ tối vẫn là chữ đen trên nền trắng', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await openSchedule(page, profile());
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.emulateMedia({ media: 'print', colorScheme: 'dark' });
  const colors = await page.locator('.ps').evaluate((el) => ({
    text: getComputedStyle(el).color,
    link: getComputedStyle(el.querySelector('.ps-item__link') as Element).color,
    page: getComputedStyle(document.body).backgroundColor,
  }));
  expect(colors).toEqual({
    text: 'rgb(0, 0, 0)',
    link: 'rgb(0, 0, 0)',
    page: 'rgb(255, 255, 255)',
  });
});

test('lịch đã qua tuần cuối: cảnh báo ghi số giờ đã giảm', async ({ page }) => {
  // 8 giờ/tuần, giảm hai lần từ tuần 4 (8 → 6 → 4,5), lưu cách đây 100 ngày.
  await openSchedule(
    page,
    profile({
      hoursPerWeek: 8,
      slowDowns: [4, 4],
      savedAt: new Date(Date.now() - 100 * DAY_MS).toISOString(),
    }),
  );
  await expect(page.getByText('Đã qua tuần cuối của lịch.')).toBeVisible();
  await expect(page.locator('.ps-warn__title')).toContainText('Với 4,5 giờ/tuần');
});

test('In lịch: sự kiện beforeprint thật mở đủ các tuần, afterprint trả lại', async ({
  page,
}) => {
  await openSchedule(page, profile());
  const weeks = page.locator('.ps details.ps-week');
  const opened = page.locator('.ps details.ps-week[open]');
  const total = await weeks.count();
  expect(total).toBeGreaterThan(12);
  const openBefore = await opened.count();
  expect(openBefore).toBe(1);

  // Hộp thoại in thật không chạy được trong test: thay `window.print` bằng hàm phát
  // đúng hai sự kiện của trình duyệt và đếm số tuần đang mở giữa hai sự kiện đó.
  await page.evaluate(() => {
    const w = window as unknown as { openDuringPrint: number[] };
    w.openDuringPrint = [];
    window.print = () => {
      window.dispatchEvent(new Event('beforeprint'));
      w.openDuringPrint.push(document.querySelectorAll('.ps details.ps-week[open]').length);
      window.dispatchEvent(new Event('afterprint'));
    };
  });
  await page.getByRole('button', { name: 'In lịch' }).click();
  const during = await page.evaluate(
    () => (window as unknown as { openDuringPrint: number[] }).openDuringPrint,
  );
  expect(during).toEqual([total]);
  await expect(opened).toHaveCount(openBefore);

  // Ctrl+P không qua nút: chỉ có sự kiện của trình duyệt.
  await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
  await expect(opened).toHaveCount(total);
  await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
  await expect(opened).toHaveCount(openBefore);
});