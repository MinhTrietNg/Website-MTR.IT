import { expect, test, type Locator, type Page } from '@playwright/test';

// "Dữ liệu của em" của nhóm mô phỏng đồ thị: học sinh nhập số đỉnh và danh sách
// cạnh, cảnh vẽ lại đúng đồ thị đó (toạ độ tính tự động), lỗi ràng buộc hiện ngay
// dưới ô. Kèm kiểm thanh điều khiển không bị cắt mép phải ở màn 360px.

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

/** Mở tab mô phỏng của một chủ đề đồ thị. */
async function openPlayer(page: Page, topic: string): Promise<Locator> {
  await page.goto(`/#/hoc/graph/${topic}`, { waitUntil: 'load' });
  await page.getByRole('tab', { name: /Mô phỏng/ }).click();
  const player = page.locator('.viz-player[data-total]');
  await expect(player).toBeVisible();
  return player;
}

/** Mở bảng nhập; trả về các ô theo thứ tự: số nguyên (n, rồi s nếu có) và ô danh sách cạnh. */
async function openPanel(player: Locator) {
  await player.getByRole('button', { name: /^Dữ liệu của em/ }).click();
  const panel = player.locator('form.viz-input');
  await expect(panel).toBeVisible();
  return {
    panel,
    ints: panel.locator('.viz-input__field--int input'),
    edges: panel.locator('textarea.viz-input__box--rows'),
    run: panel.locator('.viz-input__run'),
  };
}

/** Số px mà phần tử điều khiển xa nhất tràn qua mép phải của thanh điều khiển (≤ 0 là nằm trọn). */
function controlsOverflow(player: Locator): Promise<number> {
  return player.evaluate((el) => {
    const bar = el.querySelector('.viz-controls') as HTMLElement;
    const limit = Math.min(bar.getBoundingClientRect().right, window.innerWidth);
    const rights = [...bar.querySelectorAll('button, input')]
      .map((b) => b.getBoundingClientRect())
      .filter((r) => r.width > 0)
      .map((r) => r.right);
    return Math.round(Math.max(...rights) - limit);
  });
}

test('dijkstra: đồ thị tự nhập được vẽ lại, lỗi đỉnh ngoài 1..n và trọng số âm có lời giải thích', async ({ page }) => {
  const player = await openPlayer(page, 'dijkstra');
  const sampleTotal = await player.getAttribute('data-total');
  const { panel, ints, edges, run } = await openPanel(player);

  // Cạnh thứ hai nhắc tới đỉnh 5 trong khi đồ thị chỉ có 4 đỉnh.
  await ints.nth(0).fill('4');
  await edges.fill('1 2 3\n2 5 1\n3 4 2');
  await ints.nth(1).fill('1');
  await run.click();
  const error = panel.locator('.viz-input__error');
  await expect(error).toHaveCount(1);
  await expect(error).toContainText('đỉnh 5 không có trong đồ thị');
  await expect(player.locator('.viz-custom-chip')).toHaveCount(0);

  // Trọng số âm: chặn và nói vì sao Dijkstra không chạy được.
  await edges.fill('1 2 3\n2 3 -1\n3 4 2');
  await run.click();
  await expect(error).toHaveCount(1);
  await expect(error).toContainText('Bellman-Ford');

  // Dữ liệu hợp lệ: bảng đóng, cảnh có đúng 4 đỉnh, 3 cạnh và 3 nhãn trọng số.
  await edges.fill('1 2 3\n2 3 10\n3 4 2');
  await run.click();
  await expect(panel).toBeHidden();
  await expect(player.locator('.viz-custom-chip').first()).toBeVisible();
  const graph = player.locator('svg.viz-graph');
  await expect(graph.locator('.viz-node')).toHaveCount(4);
  await expect(graph.locator('.viz-edge')).toHaveCount(3);
  await expect(graph.locator('.viz-weight')).toHaveCount(3);

  // Các đỉnh không chồng lên nhau trên màn hình.
  const boxes = await graph.locator('.viz-node__body').evaluateAll((els) =>
    els.map((e) => {
      const r = e.getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2, d: r.width };
    }),
  );
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      const gap = Math.hypot(boxes[i].x - boxes[j].x, boxes[i].y - boxes[j].y);
      expect(gap, `đỉnh ${i + 1} và ${j + 1}`).toBeGreaterThan(boxes[i].d);
    }
  }

  // Về mẫu thì cảnh trở lại đồ thị mẫu 7 đỉnh.
  await player.locator('.viz-custom-chip__reset').first().click();
  await expect(player.locator('.viz-custom-chip')).toHaveCount(0);
  await expect(player).toHaveAttribute('data-total', sampleTotal ?? '');
  await expect(graph.locator('.viz-node')).toHaveCount(7);
});

test('sắp xếp tô-pô: đồ thị có chu trình vẫn chạy và mô phỏng báo có chu trình', async ({ page }) => {
  const player = await openPlayer(page, 'topological-sort');
  const { panel, ints, edges, run } = await openPanel(player);
  await ints.nth(0).fill('4');
  await edges.fill('1 2\n2 3\n3 2\n3 4');
  await run.click();
  await expect(panel).toBeHidden();
  await expect(player.locator('svg.viz-graph .viz-node')).toHaveCount(4);

  // Tua tới bước cuối: lời dẫn phải nói đồ thị có chu trình.
  const total = Number(await player.getAttribute('data-total'));
  await player.locator('.viz-seek').focus();
  await page.keyboard.press('End');
  await expect(player).toHaveAttribute('data-step', String(total - 1));
  await expect(player.locator('.viz-player__desc-body')).toContainText('có chu trình');
});

/**
 * Số px của lời báo lỗi bị che: bởi tiêu đề dính trên, hàng nút dính đáy của tấm nhập,
 * mép vùng cuộn của tấm hoặc mép khung nhìn. 0 là đọc được trọn lời báo.
 */
function errorHidden(error: Locator): Promise<number> {
  return error.evaluate((el) => {
    const form = el.closest('form.viz-input') as HTMLElement;
    const r = el.getBoundingClientRect();
    const f = form.getBoundingClientRect();
    let top = Math.max(f.top, 0);
    let bottom = Math.min(f.bottom, window.innerHeight);
    for (const sel of ['.viz-input__head', '.viz-input__actions']) {
      const bar = form.querySelector(sel) as HTMLElement | null;
      if (!bar || getComputedStyle(bar).position !== 'sticky') continue;
      const b = bar.getBoundingClientRect();
      if (sel === '.viz-input__head') top = Math.max(top, b.bottom);
      else bottom = Math.min(bottom, b.top);
    }
    return Math.round(Math.max(0, top - r.top) + Math.max(0, r.bottom - bottom));
  });
}

test('lời báo lỗi đọc được trọn ở màn thấp 360x640, không bị hàng nút che', async ({ page }) => {
  const cases = [
    { topic: 'bfs', edges: '1 2\n2 3\n3 4\n2 5', s: '1', text: 'đỉnh 5 không có trong đồ thị' },
    { topic: 'bellman-ford', edges: '1 2 3\n2 3 4\n3 4 -2\n2 5 1', s: '1', text: 'đỉnh 5 không có trong đồ thị' },
    { topic: 'dijkstra', edges: '1 2 3\n2 3 4\n3 4 -2', s: '1', text: 'là số âm' },
    // Lỗi ở ô cuối bảng (đỉnh xuất phát) sau một ô danh sách cạnh dài.
    { topic: 'dfs', edges: '1 2\n2 3\n3 4\n4 1\n1 3\n2 4', s: '7', text: 's = 7 không có trong đồ thị' },
  ];
  // Thêm hai khung thấp hơn: phông chữ mỗi máy một khác nên chỗ ô nhập phải cuộn cũng khác;
  // lời báo phải đọc được dù ô lỗi nằm ở đâu trong vùng cuộn của tấm nhập.
  for (const height of [640, 560, 480]) for (const c of cases) {
    await page.setViewportSize({ width: 360, height });
    const player = await openPlayer(page, c.topic);
    const { panel, ints, edges, run } = await openPanel(player);
    await ints.nth(0).fill('4');
    await edges.fill(c.edges);
    await ints.nth(1).fill(c.s);
    await run.click();
    const error = panel.locator('.viz-input__error');
    await expect(error, c.topic).toHaveCount(1);
    await expect(error, c.topic).toContainText(c.text);
    // Chờ trình duyệt cuộn ô lỗi vào vùng nhìn rồi mới đo.
    await expect.poll(() => errorHidden(error), { message: `${c.topic} ở 360x${height}: số px lời báo bị che` }).toBe(0);
    await page.waitForTimeout(400);
    expect(await errorHidden(error), `${c.topic} ở 360x${height}: sau khi cuộn xong`).toBe(0);
  }
});

test('thanh điều khiển nằm trọn trong player ở màn 360px và 320px', async ({ page }) => {
  for (const width of [360, 320]) {
    await page.setViewportSize({ width, height: 640 });
    const player = await openPlayer(page, 'bfs');
    expect(await controlsOverflow(player), `bề ngang ${width}px`).toBeLessThanOrEqual(0);
    // Chạy dữ liệu riêng thì thanh có thêm chấm báo, vẫn không được tràn.
    const { panel, run } = await openPanel(player);
    await run.click();
    await expect(panel).toBeHidden();
    expect(await controlsOverflow(player), `bề ngang ${width}px, dữ liệu riêng`).toBeLessThanOrEqual(0);
  }
});
