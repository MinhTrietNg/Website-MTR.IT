import { expect, test, type Page, type Request } from '@playwright/test';

// Luồng nối handle Codeforces ở trang tiến độ, chạy trên bản build. Mọi yêu
// cầu tới codeforces.com bị chặn và trả dữ liệu giả; test không gọi mạng thật.

const OK_BODY = {
  status: 'OK',
  result: [
    { problem: { contestId: 1472, index: 'E' }, verdict: 'OK' },
    { problem: { contestId: 816, index: 'B' }, verdict: 'OK' },
    { problem: { contestId: 1006, index: 'F' }, verdict: 'WRONG_ANSWER' },
  ],
};

const HANDLE_KEY = 'mtr.codeforces.handle';

/** Chặn Codeforces, trả lời chậm một nhịp để hai lần bấm rơi vào cùng lượt. */
async function mockCodeforces(page: Page, status: number, body: unknown) {
  const seen: Request[] = [];
  await page.route('**://codeforces.com/**', async (route) => {
    seen.push(route.request());
    await new Promise((r) => setTimeout(r, 300));
    await route.fulfill({
      status,
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: JSON.stringify(body),
    });
  });
  return seen;
}

/** Mọi yêu cầu rời khỏi origin của trang. */
function trackExternal(page: Page, baseURL: string): string[] {
  const urls: string[] = [];
  page.on('request', (r) => {
    if (!r.url().startsWith(baseURL)) urls.push(r.url());
  });
  return urls;
}

test('đồng bộ: đúng một yêu cầu, không cookie, không referrer', async ({
  page,
  baseURL,
}) => {
  const external = trackExternal(page, baseURL ?? '');
  const seen = await mockCodeforces(page, 200, OK_BODY);
  await page.goto('/#/tien-do', { waitUntil: 'load' });
  const block = page.locator('section[aria-labelledby="pp-cf"]');
  await expect(block.getByLabel('Handle Codeforces')).toBeVisible();
  // Mở trang không tự gọi mạng ra ngoài.
  expect(external).toEqual([]);

  // Handle sai dạng bị chặn trước khi gọi.
  await block.getByLabel('Handle Codeforces').fill('ten co dau cach');
  await block.getByRole('button', { name: 'Đồng bộ bài đã qua' }).click();
  await expect(block.getByRole('alert')).toContainText('Handle chỉ gồm');
  expect(external).toEqual([]);

  // Hai lần gửi form liền nhau trong cùng một nhịp: chỉ một yêu cầu đi ra.
  await block.getByLabel('Handle Codeforces').fill('hoc_sinh_mau');
  await block.locator('form').evaluate((form: HTMLFormElement) => {
    form.requestSubmit();
    form.requestSubmit();
  });
  await expect(block.getByRole('status')).toContainText('Đã đánh dấu thêm 2 bài đã qua');
  await expect(block.locator('.pp-solved__item')).toHaveCount(2);

  expect(external).toEqual(['https://codeforces.com/api/user.status?handle=hoc_sinh_mau']);
  expect(seen).toHaveLength(1);
  const headers = await seen[0].allHeaders();
  expect(seen[0].method()).toBe('GET');
  expect(headers.cookie).toBeUndefined();
  expect(headers.referer ?? '').toBe('');
  // Yêu cầu khác nguồn luôn mang tên miền của trang (không kèm đường dẫn):
  // đây là phần mà câu ghi chú riêng tư cạnh ô nhập nói rõ với học sinh.
  expect(headers.origin).toBe(new URL(baseURL ?? '').origin);
  await expect(block.locator('.pp-hint')).toContainText('tên miền của trang này');

  // Handle được lưu sau khi Codeforces nhận; tải lại không gọi mạng.
  expect(await page.evaluate((k) => localStorage.getItem(k), HANDLE_KEY)).toBe(
    'hoc_sinh_mau',
  );
  external.length = 0;
  await page.reload({ waitUntil: 'load' });
  await expect(block.locator('.pp-solved__item')).toHaveCount(2);
  await expect(block.getByLabel('Handle Codeforces')).toHaveValue('hoc_sinh_mau');
  expect(external).toEqual([]);

  // Gỡ handle: xóa khỏi máy và bỏ luôn các dấu lấy từ Codeforces.
  await block.getByRole('button', { name: 'Gỡ handle' }).click();
  expect(await page.evaluate((k) => localStorage.getItem(k), HANDLE_KEY)).toBeNull();
  await expect(block.getByRole('status')).toContainText('bỏ 2 dấu lấy từ Codeforces');
  await expect(block.locator('.pp-solved__item')).toHaveCount(0);
  await expect(block.getByRole('button', { name: 'Gỡ handle' })).toHaveCount(0);
  expect(external).toEqual([]);
});

test('handle không tồn tại: báo lỗi, không lưu handle, không đánh dấu', async ({
  page,
}) => {
  const seen = await mockCodeforces(page, 400, {
    status: 'FAILED',
    comment: 'handle: User with handle khong_co not found',
  });
  await page.goto('/#/tien-do', { waitUntil: 'load' });
  const block = page.locator('section[aria-labelledby="pp-cf"]');
  await block.getByLabel('Handle Codeforces').fill('khong_co');
  await block.getByRole('button', { name: 'Đồng bộ bài đã qua' }).click();
  await expect(block.getByRole('alert')).toContainText('không có tài khoản nào tên "khong_co"');
  await expect(block.getByRole('alert')).toContainText('Tiến độ đã có vẫn giữ nguyên');
  expect(seen).toHaveLength(1);
  expect(await page.evaluate((k) => localStorage.getItem(k), HANDLE_KEY)).toBeNull();
  await expect(block.getByRole('button', { name: 'Gỡ handle' })).toHaveCount(0);
  await expect(block.locator('.pp-solved__item')).toHaveCount(0);
});
