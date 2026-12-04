import { expect, test, type Locator, type Page } from '@playwright/test';

// "Dữ liệu của em" của nhóm mô phỏng cây và cấu trúc dữ liệu: dữ liệu sai bị chặn
// với lời giải thích đúng loại lỗi, dữ liệu đúng thì cảnh vẽ lại đúng cây và bước
// cuối nêu đúng kết quả. Đại diện: LCA (cây nhập bằng mảng cha), Fenwick (bảng),
// trie (hai cây tự xếp), segment tree lazy ở màn 360x640 (cảnh chật nhất nhóm).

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

/** Mở tab mô phỏng của một chủ đề rồi mở bảng nhập dữ liệu. */
async function openPanel(page: Page, subject: string, topic: string) {
  await page.goto(`/#/hoc/${subject}/${topic}`, { waitUntil: 'load' });
  await page.getByRole('tab', { name: /Mô phỏng/ }).click();
  const player = page.locator('.viz-player[data-total]');
  await expect(player).toBeVisible();
  const sampleTotal = await player.getAttribute('data-total');
  await player.getByRole('button', { name: /^Dữ liệu của em/ }).click();
  const panel = player.locator('form.viz-input');
  await expect(panel).toBeVisible();
  const field = (id: string) => panel.locator(`[data-field="${id}"]`);
  return { player, panel, field, run: panel.locator('.viz-input__run'), sampleTotal };
}

/** Tua tới bước cuối và trả về lời dẫn của bước đó. */
async function lastDescription(page: Page, player: Locator): Promise<Locator> {
  const total = Number(await player.getAttribute('data-total'));
  await player.locator('.viz-seek').focus();
  await page.keyboard.press('End');
  await expect(player).toHaveAttribute('data-step', String(total - 1));
  return player.locator('.viz-player__desc-body');
}

/** Tâm và đường kính các đỉnh trên màn hình; kiểm không đỉnh nào chồng đỉnh nào. */
async function expectNoOverlap(graph: Locator): Promise<void> {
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
}

test('lca: mảng cha có chu trình bị chặn, cây gốc 3 được vẽ lại và trả đúng LCA', async ({ page }) => {
  const { player, panel, field, run, sampleTotal } = await openPanel(page, 'graph', 'lca');
  const error = panel.locator('.viz-input__error');

  // Đỉnh 4 và 5 làm cha của nhau: chu trình, tách khỏi gốc.
  await field('p').fill('0 1 1 5 4');
  await field('queries').fill('4 3');
  await run.click();
  await expect(error).toHaveCount(1);
  await expect(error).toContainText('chu trình 4 → 5 → 4');
  await expect(error).toContainText('không liên thông');
  await expect(player.locator('.viz-custom-chip')).toHaveCount(0);

  // Hai gốc.
  await field('p').fill('0 1 0 3 4');
  await run.click();
  await expect(error).toContainText('nên có 2 gốc');

  // Cây hợp lệ gốc 3: 3 → 1 → 2, 3 → 4 → 5, 4 → 6. lca(5, 6) = 4, lca(2, 6) = 3.
  await field('p').fill('3 1 0 3 4 4');
  await field('queries').fill('5 6\n2 6');
  await run.click();
  await expect(panel).toBeHidden();
  await expect(player.locator('.viz-custom-chip').first()).toBeVisible();
  const graph = player.locator('svg.viz-graph');
  await expect(graph.locator('.viz-node')).toHaveCount(6);
  await expect(graph.locator('.viz-edge')).toHaveCount(5);
  await expectNoOverlap(graph);
  await expect(await lastDescription(page, player)).toContainText('Kết quả: lca(5, 6) = 4; lca(2, 6) = 3.');
  await expect(player.locator('.viz-code')).toContainText('dfs(3, 3); build(n); lca(5, 6); lca(2, 6);');

  // Về mẫu thì trở lại cây mẫu 9 đỉnh.
  await player.locator('.viz-custom-chip__reset').first().click();
  await expect(player).toHaveAttribute('data-total', sampleTotal ?? '');
  await expect(graph.locator('.viz-node')).toHaveCount(9);
});

test('fenwick-tree: chỉ số vượt n bị chặn, mảng 6 phần tử cho bảng 6 cột và đúng tổng', async ({ page }) => {
  const { player, panel, field, run } = await openPanel(page, 'data-structures', 'fenwick-tree');
  const error = panel.locator('.viz-input__error');

  await field('a').fill('3 1 4 1 5 9');
  await field('q').fill('7');
  await field('pos').fill('2');
  await field('delta').fill('4');
  await field('l').fill('1');
  await field('r').fill('6');
  await run.click();
  await expect(error).toHaveCount(1);
  await expect(error).toContainText('query(q) cần q ≤ n: mảng a em nhập có n = 6 phần tử');

  // query(5) = 14; a[2] += 4 thành 5; rangeSum(1, 6) = 3 + 5 + 4 + 1 + 5 + 9 = 27.
  await field('q').fill('5');
  await run.click();
  await expect(panel).toBeHidden();
  const bitRow = player.locator('.viz-board__row[aria-label="Hàng bit"] .viz-bcell');
  await expect(bitRow).toHaveCount(6);
  await expect(await lastDescription(page, player)).toContainText(
    'query(5) = 14; sau update(2, 4) thì rangeSum(1, 6) = 27.',
  );
});

test('trie: chữ hoa bị chặn, từ của em dựng đúng số nút và đếm đúng tiền tố', async ({ page }) => {
  const { player, panel, field, run } = await openPanel(page, 'strings', 'trie');
  const error = panel.locator('.viz-input__error');

  await field('words').fill('ban Bat');
  await run.click();
  await expect(error).toHaveCount(1);
  await expect(error).toContainText('chữ cái thường');

  // Trie chữ: gốc, b, ba, ban, bat, c, co = 7 nút. Trie nhị phân của 5 = 101 và 2 = 010:
  // gốc, 0, 01, 010, 1, 10, 101 = 7 nút.
  await field('words').fill('ban bat co');
  await field('prefixes').fill('ba x');
  await field('nums').fill('5 2');
  await run.click();
  await expect(panel).toBeHidden();
  const graph = player.locator('svg.viz-graph');
  await expect(graph.locator('.viz-node')).toHaveCount(14);
  await expectNoOverlap(graph);
  await expect(await lastDescription(page, player)).toContainText(
    'Kết quả: 2 từ có tiền tố "ba", 0 từ có tiền tố "x". Với {5, 2}, ',
  );
  await expect(player.locator('.viz-player__desc-body')).toContainText('lớn nhất là 5 XOR 2 = 7.');
});

test('trie ở 360x640: cây chữ nặng nhất (4 từ rời nhau, 3 chữ) không nhãn nào đè lên nút', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  const { player, panel, field, run } = await openPanel(page, 'strings', 'trie');
  const error = panel.locator('.viz-input__error');

  // Từ 4 chữ bị chặn: cây 4 tầng dưới gốc thì nhãn của nhánh giữa đè lên nút.
  await field('words').fill('abcd');
  await run.click();
  await expect(error).toContainText('quá 3 tầng thì nhãn c=… đè lên nút ở màn điện thoại');

  await field('words').fill('abc bcd cde def');
  await field('prefixes').fill('ab');
  await field('nums').fill('0 3 5 6');
  await run.click();
  await expect(panel).toBeHidden();
  await lastDescription(page, player);
  const graph = player.locator('svg.viz-graph');
  // Nút cuối từ ghi nhãn ngắn c=1✓.
  await expect(graph.locator('.viz-badge', { hasText: 'c=1✓' })).toHaveCount(4);
  const covered = await graph.evaluate((svg) => {
    const boxes = (sel: string) => [...svg.querySelectorAll(sel)].map((e) => e.getBoundingClientRect());
    const nodes = boxes('.viz-node__body');
    let area = 0;
    for (const b of boxes('.viz-badge rect')) {
      for (const n of nodes) {
        const w = Math.min(b.right, n.right) - Math.max(b.left, n.left);
        const h = Math.min(b.bottom, n.bottom) - Math.max(b.top, n.top);
        if (w > 0 && h > 0) area += w * h;
      }
    }
    return Math.round(area);
  });
  expect(covered, 'px² nhãn đè lên thân nút').toBe(0);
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

test('segment-tree-lazy ở 360x640: lỗi đọc trọn, cây 5 lá không chồng và đúng tổng', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  const { player, panel, field, run } = await openPanel(page, 'data-structures', 'segment-tree-lazy');
  const error = panel.locator('.viz-input__error');

  // Ô cuối bảng: đoạn truy vấn vượt mảng 5 phần tử.
  await field('a').fill('4 0 9 2 7');
  await field('u1').fill('1');
  await field('v1').fill('3');
  await field('x').fill('5');
  await field('u2').fill('2');
  await field('v2').fill('6');
  await run.click();
  await expect(error).toHaveCount(1);
  await expect(error).toContainText('Đoạn truy vấn kết thúc ở v = 6 nhưng a em nhập chỉ có n = 5 phần tử');
  await expect.poll(() => errorHidden(error), { message: 'số px lời báo bị che' }).toBe(0);

  // a sau khi cộng 5 vào a[1..3] = [4, 5, 14, 7, 7]; tổng a[2..4] = 14 + 7 + 7 = 28.
  await field('v2').fill('4');
  await run.click();
  await expect(panel).toBeHidden();
  const graph = player.locator('svg.viz-graph');
  await expect(graph.locator('.viz-node')).toHaveCount(9);
  await expectNoOverlap(graph);
  await expect(await lastDescription(page, player)).toContainText('tổng a[2..4] = 14 + 7 + 7 = 28.');
});
