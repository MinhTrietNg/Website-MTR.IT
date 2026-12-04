import { expect, test, type Locator, type Page } from '@playwright/test';

// "Dữ liệu của em" ở nhóm mô phỏng nhập môn, quay lui và xâu: nhập sai thì lời báo
// hiện ngay dưới đúng ô và mô phỏng chưa đổi; sửa xong thì cảnh chạy lại với dữ
// liệu mới, không tràn ngang ở cỡ lớn nhất cho phép; "Về mẫu" trả lại trace cũ.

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

interface Opened {
  player: Locator;
  panel: Locator;
  /** Ô nhập theo id của ô trong mô tả `input`. */
  box: (field: string) => Locator;
  /** Lời báo lỗi nằm cùng khối với ô `field`. */
  errorOf: (field: string) => Locator;
  sampleTotal: string;
}

/** Mở một mô phỏng rồi mở bảng nhập dữ liệu. */
async function openPanel(page: Page, subject: string, id: string): Promise<Opened> {
  await page.goto(`/#/hoc/${subject}/${id}`, { waitUntil: 'load' });
  await page.getByRole('tab', { name: /Mô phỏng/ }).click();
  const player = page.locator('.viz-player[data-total]');
  await expect(player).toBeVisible();
  const sampleTotal = (await player.getAttribute('data-total')) ?? '';
  await player.getByRole('button', { name: /^Dữ liệu của em/ }).click();
  const panel = player.locator('form.viz-input');
  await expect(panel).toBeVisible();
  const box = (field: string) => panel.locator(`[data-field="${field}"]`);
  const errorOf = (field: string) =>
    panel.locator(`.viz-input__field:has([data-field="${field}"]) .viz-input__error`);
  return { player, panel, box, errorOf, sampleTotal };
}

/** Bấm chạy và chờ bảng đóng, mô phỏng báo đang dùng dữ liệu riêng từ bước 0. */
async function runCustom({ player, panel }: Opened): Promise<void> {
  await panel.locator('.viz-input__run').click();
  await expect(panel).toBeHidden();
  await expect(player.locator('.viz-custom-chip').first()).toBeVisible();
  await expect(player).toHaveAttribute('data-step', '0');
}

/** Trang không rộng hơn khung nhìn và player nằm gọn trong chiều ngang trang. */
async function expectFits(page: Page, player: Locator): Promise<void> {
  const m = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(m.scrollWidth, 'trang tràn ngang').toBeLessThanOrEqual(m.innerWidth);
  const rect = await player.boundingBox();
  expect(rect, 'player phải hiện').not.toBeNull();
  if (!rect) return;
  expect(rect.x).toBeGreaterThanOrEqual(0);
  expect(rect.x + rect.width, 'player tràn mép phải').toBeLessThanOrEqual(m.innerWidth + 1);
}

/** Về dữ liệu mẫu: hết nhãn dữ liệu riêng và trace trở lại đúng số bước ban đầu. */
async function backToSample({ player, sampleTotal }: Opened): Promise<void> {
  await player.locator('.viz-custom-chip__reset').first().click();
  await expect(player.locator('.viz-custom-chip')).toHaveCount(0);
  await expect(player).toHaveAttribute('data-total', sampleTotal);
}

test('vòng lặp: hai ô số, chặn n quá lớn, chạy ca n = 10 và số 0', async ({ page }) => {
  const o = await openPanel(page, 'cpp-basics', 'loops');
  await expect(o.box('n')).toHaveValue('5');
  await expect(o.box('m')).toHaveValue('4096');

  // Cả hai ô cùng sai: mỗi ô báo lỗi riêng, ô sai đầu tiên được đưa con trỏ vào.
  await o.box('n').fill('25');
  await o.box('m').fill('một trăm');
  await o.panel.locator('.viz-input__run').click();
  await expect(o.errorOf('n')).toContainText('25 nằm ngoài khoảng cho phép từ 1 đến 10');
  await expect(o.errorOf('n')).toContainText('mỗi vòng lặp là một cột');
  await expect(o.errorOf('m')).toContainText('không phải một số nguyên');
  await expect(o.box('n')).toHaveAttribute('aria-invalid', 'true');
  await expect(o.box('n')).toBeFocused();
  await expect(o.player.locator('.viz-custom-chip')).toHaveCount(0);
  await expect(o.player).toHaveAttribute('data-total', o.sampleTotal);

  // Sửa từng ô: lỗi của ô đó biến mất ngay khi gõ lại đúng.
  await o.box('n').fill('10');
  await expect(o.errorOf('n')).toHaveCount(0);
  await expect(o.errorOf('m')).toHaveCount(1);
  await o.box('m').fill('0');
  await expect(o.panel.locator('.viz-input__error')).toHaveCount(0);

  await runCustom(o);
  await expect(o.player.locator('.viz-board__caption')).toHaveText('n = 10 · s = 0');
  await expect(o.player.locator('.viz-board__col')).toHaveCount(10);
  await expectFits(page, o.player);

  await backToSample(o);
  await expect(o.player.locator('.viz-board__caption')).toHaveText('n = 5 · s = 0');
});

test('xâu: giữ dấu cách ở giữa, chặn chữ có dấu, chạy xâu dài nhất', async ({ page }) => {
  const o = await openPanel(page, 'cpp-basics', 'strings-basic');
  await expect(o.box('s')).toHaveValue('Hoc Sinh Gioi');

  await o.box('s').fill('Học giỏi');
  await o.panel.locator('.viz-input__run').click();
  await expect(o.errorOf('s')).toContainText('Ký tự thứ 2 ("ọ") không dùng được');
  await expect(o.errorOf('s')).toContainText('bảng mã ASCII');
  await expect(o.panel).toBeVisible();

  await o.box('s').fill('Thi Tin Hoc 2026');
  await expect(o.errorOf('s')).toContainText('Cần từ 1 đến 13 ký tự; em đang nhập 16 ký tự');

  // Đủ 13 ký tự, có dấu cách và chữ số: bảng 13 cột phải nằm gọn trong trang.
  await o.box('s').fill('  Thi Tin 2026A  ');
  await expect(o.errorOf('s')).toHaveCount(0);
  await runCustom(o);
  await expect(o.player.locator('.viz-board__caption')).toHaveText('s.size() = 13 · dem = 0');
  await expect(o.player.locator('.viz-board__col')).toHaveCount(13);
  await expectFits(page, o.player);
});

test('quay lui: đổi số quân hậu, ca không có lời giải vẫn chạy trọn', async ({ page }) => {
  const o = await openPanel(page, 'algo-basics', 'backtracking');
  await expect(o.box('n')).toHaveValue('6');

  await o.box('n').fill('8');
  await o.panel.locator('.viz-input__run').click();
  await expect(o.errorOf('n')).toContainText('8 nằm ngoài khoảng cho phép từ 1 đến 7');
  await expect(o.errorOf('n')).toContainText('hơn 100 lần');

  // Bàn lớn nhất cho phép: 7 hàng, 7 cột.
  await o.box('n').fill('7');
  await runCustom(o);
  await expect(o.player.locator('.viz-board__row')).toHaveCount(7);
  await expect(o.player.locator('.viz-board__caption')).toContainText('đã đặt 0/7 hậu');
  await expectFits(page, o.player);

  // n = 3 không có lời giải: kéo tới bước cuối, bàn cờ trống và lời dẫn nói rõ.
  await o.player.getByRole('button', { name: /^Dữ liệu của em/ }).click();
  await expect(o.panel).toBeVisible();
  await expect(o.box('n')).toHaveValue('7');
  await o.box('n').fill('3');
  await runCustom(o);
  await expect(o.player.locator('.viz-board__row')).toHaveCount(3);
  const total = Number(await o.player.getAttribute('data-total'));
  await o.player.locator('.viz-seek').fill(String(total - 1));
  await expect(o.player).toHaveAttribute('data-step', String(total - 1));
  await expect(o.player.locator('.viz-player__desc-body')).toContainText(
    'Bàn 3 × 3 không có cách đặt 3 hậu',
  );
  await expectFits(page, o.player);

  await backToSample(o);
});

test('bao lồi: chặn tập thẳng hàng và đoạn sát điểm, chạy điểm nằm trên cạnh', async ({ page }) => {
  const o = await openPanel(page, 'geometry', 'convex-hull');
  const graph = o.player.locator('svg.viz-graph');
  await expect(graph.locator('.viz-node')).toHaveCount(12);

  await o.box('pts').fill('0 0\n2 2\n4 4\n8 8');
  await o.panel.locator('.viz-input__run').click();
  await expect(o.errorOf('pts')).toContainText('Cả 4 điểm đều nằm trên một đường thẳng');
  await expect(o.player.locator('.viz-custom-chip')).toHaveCount(0);

  // Đoạn đi sát mà không chạm một điểm: bị chặn.
  await o.box('pts').fill('0 0\n6 1\n12 0\n6 9');
  await expect(o.errorOf('pts')).toContainText('sát điểm (6, 1)');

  // Điểm nằm đúng trên cạnh đáy hình vuông: chạy được, cạnh vẽ thành hai khúc,
  // bước cuối nói điểm đó nằm trên cạnh nhưng không là đỉnh.
  await o.box('pts').fill('0 0\n8 0\n8 8\n0 8\n4 0');
  await expect(o.errorOf('pts')).toHaveCount(0);
  await runCustom(o);
  await expect(graph.locator('.viz-node')).toHaveCount(5);
  const total = Number(await o.player.getAttribute('data-total'));
  await o.player.locator('.viz-seek').fill(String(total - 1));
  await expect(o.player).toHaveAttribute('data-step', String(total - 1));
  await expect(o.player.locator('.viz-player__desc-body')).toContainText(
    'C nằm trên cạnh nhưng không là đỉnh vì code dùng <= 0.',
  );
  await expectFits(page, o.player);

  await backToSample(o);
  await expect(graph.locator('.viz-node')).toHaveCount(12);
});

test('mảng hậu tố: chữ hoa đổi sang chữ thường, chặn xâu quá dài', async ({ page }) => {
  const o = await openPanel(page, 'strings', 'suffix-array');
  await expect(o.box('s')).toHaveValue('banana');

  await o.box('s').fill('mississippi');
  await o.panel.locator('.viz-input__run').click();
  await expect(o.errorOf('s')).toContainText('em đang nhập 11 ký tự');
  await expect(o.errorOf('s')).toContainText('nhiều hơn 8 ký tự thì bảng không vừa màn hình');

  // Đủ 8 ký tự: bảng 9 cột (thêm ký tự canh), 6 hàng.
  await o.box('s').fill('MISSISSI');
  await runCustom(o);
  await expect(o.player.locator('.viz-board__col')).toHaveCount(9);
  await expect(o.player.locator('.viz-board__row')).toHaveCount(6);
  await expect(o.player.locator('.viz-player__desc-body')).toContainText('Xâu "mississi"');
  await expectFits(page, o.player);

  await backToSample(o);
});
