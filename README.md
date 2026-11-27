# MTR.IT

Website học lập trình thi đấu trực quan bằng tiếng Việt, đi từ con số 0 (cú pháp C++,
vòng lặp) tới các chủ đề của kỳ thi học sinh giỏi Tin học cấp thành phố và quốc gia. Mỗi
chủ đề có lý thuyết ngắn gọn, code mẫu C++, bài tập chọn lọc dẫn về đề gốc; các chủ đề
trọng tâm có thêm mô phỏng code chạy từng bước và mô hình 3D.

Nội dung chia thành 9 chuyên đề theo ba nhóm: nền tảng (C++ cơ bản, nền tảng thuật toán),
cốt lõi (số học và tổ hợp, quy hoạch động, cấu trúc dữ liệu, lý thuyết đồ thị, xử lý xâu)
và nâng cao (hình học tính toán, kỹ thuật nâng cao).

Website hoàn toàn tĩnh: không server, không cơ sở dữ liệu. Tiến độ học lưu trong
`localStorage` của trình duyệt. Sau lần mở đầu tiên, trang dùng được khi mất mạng.

## Tính năng

- Lộ trình tổng xuyên chuyên đề và lộ trình từng chuyên đề theo giai đoạn, thể hiện quan
  hệ tiên quyết và mức kỳ thi (THCS, THPT, quốc gia) của từng chủ đề.
- Trang chủ đề chia tab: tổng quan (trực giác, lý thuyết, lỗi thường gặp), mô phỏng, code
  mẫu C++, bài tập.
- Mô phỏng code từng bước nằm gọn trong một khung nhìn: dòng code đang chạy đồng bộ với
  cảnh đồ thị/cây hoặc cảnh bảng/mảng (mảng, xâu, bảng quy hoạch động) và các cấu trúc dữ
  liệu phụ.
- Mô hình 3D xoay, phóng to được cho các chủ đề có mô phỏng.
- Bài tập theo chủ đề, liên kết tới đề gốc.
- Ghi nhớ tiến độ trên máy, dùng offline (service worker), chạy được trên hosting tĩnh miễn phí.

## Công nghệ

React 19, TypeScript, Vite 6, React Router (HashRouter), three.js với
`@react-three/fiber` / `@react-three/drei`, Framer Motion, KaTeX (font tự phục vụ, không
dùng CDN).

## Cấu trúc thư mục

```
index.html                  trang gốc, meta, nền tối nội tuyến
public/                     favicon, manifest, robots.txt, sw.js (service worker)
scripts/
  validate-content.mjs      kiểm tra roadmap.json / problems.json
  import-content.mjs        nhập và chuẩn hoá dữ liệu nội dung
  serve-dist.mjs            server tĩnh chạy bản build offline
  lib/content-rules.mjs     luật kiểm tra dùng chung
src/
  content/
    subjects.ts             danh sách chuyên đề
    types.ts                kiểu dữ liệu nội dung
    index.ts                bộ nạp nội dung
    <chuyên đề>/
      roadmap.json          giai đoạn và chủ đề
      problems.json         bài tập
      topics/<id>.ts        nội dung chi tiết từng chủ đề
  visualizer/
    types.ts                định dạng mô phỏng
    registry.ts             tự phát hiện file trong algorithms/
    algorithms/<id>.ts      mô phỏng của từng chủ đề
  pages/, components/, three/   giao diện
  registerServiceWorker.ts  đăng ký service worker (chỉ bản production)
start-offline.bat           chạy offline bằng một cú nhấp đúp (Windows)
```

## Chạy dự án

Yêu cầu Node.js 22 trở lên.

```bash
npm ci                    # cài thư viện
npm run dev               # chạy khi phát triển
npm run typecheck         # kiểm tra kiểu
npm run validate:content  # kiểm tra dữ liệu nội dung
npm run build             # build vào dist/
npm run offline           # phục vụ dist/ tại http://127.0.0.1:4173
npm run offline -- 8080   # đổi cổng
```

### Dùng offline trên máy học sinh

Chép cả thư mục dự án (đã có sẵn `dist/` thì không cần mạng), rồi nhấp đúp
`start-offline.bat`. Script tự build nếu chưa có `dist/`, chạy server cục bộ và mở trình
duyệt. Server chỉ lắng nghe `127.0.0.1`, máy khác trong mạng không truy cập được.

## Thêm nội dung

### Thêm chuyên đề mới

1. Thêm một phần tử vào `src/content/subjects.ts` (`id`, `title`, `tagline`,
   `description`, `status`, `glyph`, `track` là `foundation` / `core` / `advanced`,
   `order` là thứ tự học giữa các chuyên đề).
2. Tạo thư mục `src/content/<id>/` với `roadmap.json`, `problems.json` và thư mục
   `topics/`, theo đúng cấu trúc của `src/content/graph/`. Bộ nạp tự nhận thư mục mới.
3. Chạy `npm run validate:content`.

Id chủ đề phải duy nhất trên toàn bộ website (không chỉ trong một chuyên đề) vì mô phỏng
được tra theo id chủ đề.

### Thêm chủ đề

1. Thêm chủ đề vào `topics` trong `roadmap.json` của chuyên đề. Trường bắt buộc theo
   `TopicMeta` (`src/content/types.ts`): `id` (chữ thường, số, dấu `-`), `stage` phải là
   một stage có sẵn, `prerequisites` chỉ tham chiếu id có thật và không tạo vòng,
   `difficulty` từ 1 đến 5, `hsgRelevance` là `core` / `important` / `advanced`,
   `level` (tuỳ chọn) là `thcs` / `thpt` / `voi`.
2. Tạo `src/content/<chuyên đề>/topics/<id>.ts`, `export default` một `TopicContent`.
3. Chạy `npm run validate:content`.

### Viết công thức và trình bày

Quy ước đầy đủ nằm ở `docs/quy-uoc-trinh-bay.md`. Tóm tắt:

- Công thức nội dòng viết giữa hai dấu `$...$` theo LaTeX và được dựng bằng KaTeX, ví dụ
  `$O(n \log n)$`, `$1 \le n \le 10^5$`. Dấu đô-la thật viết `\$`.
- Công thức đứng riêng là block `{ type: 'math', tex, caption? }` trong `sections`.
- Thứ thuộc về chương trình (tên biến nhiều chữ, lời gọi hàm, toán tử C++) giữ ở dạng
  `` `code` ``.
- Tiêu đề chủ đề, tiêu đề mục và tên bài tập là văn bản thuần, không chứa công thức.
- Lời mô tả bước trong `src/visualizer/algorithms/` là văn bản thuần, ký hiệu toán dùng
  Unicode (≤, ≥, ≠, ×).
- Trong chuỗi TypeScript và JSON, mỗi dấu `\` của LaTeX phải viết thành `\\`.

Kiểm tra tự động (KaTeX dựng được, thiếu dấu `\`, câu quá dài, cụm từ sáo rỗng):

```bash
npm run check:math                       # toàn bộ nội dung
npm run check:math -- <file> [<file>...] # chỉ các file nêu ra
```

### Nhập dữ liệu hàng loạt

```bash
node scripts/import-content.mjs <roadmap.json> <problems.json> [--subject graph] [--dry-run] [--force]
```

Script cắt khoảng trắng, đổi `http://` thành `https://`, sắp xếp ổn định, bỏ bài trùng URL
và bài có chủ đề không tồn tại (có cảnh báo), rồi ghi vào `src/content/<chuyên đề>/` và
kiểm tra lại. Nếu dữ liệu sau chuẩn hoá còn lỗi thì không ghi, trừ khi dùng `--force`.
Nên chạy `--dry-run` trước.

### Thêm mô phỏng

Tạo `src/visualizer/algorithms/<topic-id>.ts` (tên file trùng id chủ đề), `export default`
một `AlgorithmVisualization` theo `src/visualizer/types.ts`: `id`, `title`, `code` (C++),
`graph`, `legend` (tuỳ chọn) và `buildTrace()` trả về toàn bộ các bước. `buildTrace` phải
là hàm thuần. `registry.ts` tự phát hiện file mới, không cần đăng ký thủ công.

Có hai loại cảnh chính:

- Cảnh đồ thị (mặc định): khai báo `graph` với toạ độ đỉnh, mỗi bước cho trạng thái đỉnh
  và cạnh. Dùng cho đồ thị, cây, heap, segment tree, trie.
- Cảnh bảng: đặt `stage: 'board'`, `graph: EMPTY_GRAPH`, và mỗi bước có `board` gồm các
  hàng ô kèm trạng thái, con trỏ chỉ số và nhãn cột. Dùng cho mảng, xâu, sắp xếp, bảng
  quy hoạch động. Cảnh đồ thị cũng có thể kèm `board` để hiện mảng gốc bên cạnh cây.

## Phát hành

Bản build là thư mục `dist/` thuần tĩnh, dùng đường dẫn tương đối nên chạy được ở thư mục
con bất kỳ.

- **GitHub Pages**: workflow `.github/workflows/deploy-pages.yml` chỉ chạy thủ công.
  Bật Settings > Pages > Source = GitHub Actions, rồi vào Actions > Deploy GitHub Pages >
  Run workflow. Workflow chạy `validate:content` và `build` trước khi phát hành.
- **Cloudflare Pages**: build command `npm run build`, output directory `dist`,
  biến môi trường `NODE_VERSION=22`.

Workflow `ci.yml` chạy typecheck, kiểm tra nội dung và build cho mọi pull request và push
vào `main`; không phát hành.

## Nguồn bài tập

Bài tập được chọn từ [CSES Problem Set](https://cses.fi/problemset/),
[USACO Guide](https://usaco.guide/) (đề từ [USACO](https://usaco.org/)),
[VNOJ](https://oj.vnoi.info/) và [LQDOJ](https://lqdoj.edu.vn/). MTR.IT chỉ lưu tên bài,
tóm tắt và gợi ý ngắn bằng tiếng Việt, kèm liên kết về đề gốc; không sao chép nội dung đề.
Bản quyền đề bài thuộc các trang nguồn.
