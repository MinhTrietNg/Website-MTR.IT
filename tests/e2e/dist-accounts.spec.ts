import { expect, test } from '@playwright/test';

// Kiểm bản build thật trong `dist` (Playwright build rồi phục vụ thư mục này):
// khi cờ `VITE_FEATURE_ACCOUNTS` tắt, không có chunk nào của hai trang tài khoản
// hay của mục `AccountLink` trên header, và service worker không nạp trước
// chúng. Danh sách precache trong `sw.js` gồm mọi file bundle sinh ra (trừ
// `index.html` và source map), nên duyệt nó là duyệt toàn bộ chunk của `dist`.

const ACCOUNT_PAGE = /LoginPage|ProfilePage|AccountLink/;

/** Cờ tài khoản của bản build đang kiểm, đọc giống `isAccountsEnabled`. */
function accountsFlagOn(): boolean {
  const env = (globalThis as { process?: { env: Record<string, string | undefined> } })
    .process?.env;
  const raw = (env?.VITE_FEATURE_ACCOUNTS ?? '').trim().toLowerCase();
  return raw === 'true' || raw === '1';
}

test.describe('bản build khi cờ tài khoản tắt', () => {
  test.skip(accountsFlagOn(), 'bản build này bật cờ tài khoản');
  test.beforeEach(({}, info) => {
    test.skip(info.project.name !== 'desktop', 'chỉ kiểm file, chạy một lần');
  });

  test('precache và các chunk không chứa LoginPage, ProfilePage, AccountLink', async ({ request }) => {
    const sw = await (await request.get('/sw.js')).text();
    const match = /const PRECACHE = (\[[^\]]*\]);/.exec(sw);
    expect(match, 'sw.js phải có danh sách PRECACHE đã điền').not.toBeNull();
    const precache = JSON.parse(match![1]) as string[];
    expect(precache.length).toBeGreaterThan(0);
    expect(precache.filter((url) => ACCOUNT_PAGE.test(url))).toEqual([]);

    const index = await (await request.get('/index.html')).text();
    expect(ACCOUNT_PAGE.test(index)).toBe(false);

    const mentions: string[] = [];
    for (const url of precache) {
      const res = await request.get(url.replace(/^\.\//, '/'));
      expect(res.ok(), url).toBe(true);
      if (/\.(js|css)$/.test(url) && ACCOUNT_PAGE.test(await res.text())) mentions.push(url);
    }
    expect(mentions).toEqual([]);
  });
});
