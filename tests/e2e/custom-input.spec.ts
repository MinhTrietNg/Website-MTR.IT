import { expect, test, type Page } from '@playwright/test';

// "Dữ liệu của em" với ô nhiều bộ số (mỗi dòng một bộ): phím Enter phải xuống dòng
// chứ không nộp bảng, lỗi của từng bộ hiện ngay dưới ô, và sửa xong thì mô phỏng
// chạy lại với dữ liệu mới. Dùng mảng hai chiều vì ô của nó là bảng 3 hàng, 4 số.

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

/** Mở mô phỏng mảng hai chiều rồi mở bảng nhập dữ liệu. */
async function openPanel(page: Page) {
  await page.goto('/#/hoc/cpp-basics/arrays-2d', { waitUntil: 'load' });
  await page.getByRole('tab', { name: /Mô phỏng/ }).click();
  const player = page.locator('.viz-player[data-total]');
  await expect(player).toBeVisible();
  await player.getByRole('button', { name: /^Dữ liệu của em/ }).click();
  const panel = player.locator('form.viz-input');
  await expect(panel).toBeVisible();
  return { player, panel, box: panel.locator('textarea.viz-input__box--rows') };
}

test('ô nhiều bộ số: Enter xuống dòng, không nộp bảng', async ({ page }) => {
  const { panel, box } = await openPanel(page);
  await box.fill('');
  await box.pressSequentially('1 2 3 4');
  await box.press('Enter');
  await box.pressSequentially('5 6 7 8');
  await box.press('Enter');
  await box.pressSequentially('9 9 9 9');

  await expect(box).toHaveValue('1 2 3 4\n5 6 7 8\n9 9 9 9');
  // Bảng vẫn mở và chưa kiểm dữ liệu: Enter không được tính là bấm chạy.
  await expect(panel).toBeVisible();
  await expect(panel.locator('.viz-input__error')).toHaveCount(0);
});

test('ô nhiều bộ số: báo đúng hàng sai, sửa xong thì chạy dữ liệu riêng', async ({ page }) => {
  const { player, panel, box } = await openPanel(page);
  const sampleTotal = await player.getAttribute('data-total');

  // Hàng thứ hai thiếu một số.
  await box.fill('1 2 3 4\n5 6 7\n9 9 9 9');
  await panel.locator('.viz-input__run').click();
  const error = panel.locator('.viz-input__error');
  await expect(error).toHaveCount(1);
  await expect(error).toContainText('Hàng thứ 2 có 3 số');
  await expect(error).toContainText('4 số');
  await expect(box).toHaveAttribute('aria-invalid', 'true');
  await expect(box).toBeFocused();
  await expect(panel).toBeVisible();
  await expect(player.locator('.viz-custom-chip')).toHaveCount(0);

  // Sửa lại cho đủ rồi chạy: bảng đóng, mô phỏng báo đang dùng dữ liệu riêng.
  await box.fill('1 2 3 4\n5 6 7 8\n9 9 9 9');
  await panel.locator('.viz-input__run').click();
  await expect(panel).toBeHidden();
  await expect(player.locator('.viz-custom-chip').first()).toBeVisible();
  await expect(player).toHaveAttribute('data-step', '0');
  expect(Number(await player.getAttribute('data-total'))).toBeGreaterThanOrEqual(4);

  // Về mẫu thì trace trở lại đúng số bước ban đầu.
  await player.locator('.viz-custom-chip__reset').first().click();
  await expect(player.locator('.viz-custom-chip')).toHaveCount(0);
  await expect(player).toHaveAttribute('data-total', sampleTotal ?? '');
});
