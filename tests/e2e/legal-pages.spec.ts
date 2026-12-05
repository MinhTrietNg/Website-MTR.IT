import { expect, test } from '@playwright/test';

// Ba trang văn bản (chính sách dữ liệu, điều khoản, dành cho phụ huynh): mở được ở màn
// hẹp và màn rộng, có dải báo bản nháp, không tràn ngang và không có lỗi console.

const PAGES = ['/chinh-sach-du-lieu', '/dieu-khoan', '/phu-huynh'];
const SIZES = [
  { width: 360, height: 640 },
  { width: 1366, height: 800 },
];

for (const path of PAGES) {
  for (const size of SIZES) {
    test(`${path} ở ${size.width}px`, async ({ page }) => {
      const errors: string[] = [];
      page.on('console', (m) => {
        if (m.type() === 'error') errors.push(`console: ${m.text()}`);
      });
      page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));

      await page.setViewportSize(size);
      await page.goto(`/#${path}`, { waitUntil: 'load' });
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expect(page.locator('.legal-draft')).toBeVisible();

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, 'không được tràn ngang').toBeLessThanOrEqual(0);
      expect(errors, 'không được có lỗi console').toEqual([]);
    });
  }
}
