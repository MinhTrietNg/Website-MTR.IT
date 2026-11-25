# MTR.IT

Website học thuật toán trực quan bằng tiếng Việt, hướng tới học sinh ôn thi học sinh giỏi
Tin học. Mỗi chủ đề có lý thuyết ngắn gọn, mô phỏng code C++ chạy từng bước và danh sách
bài tập chọn lọc dẫn về đề gốc.

Website hoàn toàn tĩnh: không server, không cơ sở dữ liệu. Tiến độ học lưu trong
`localStorage` của trình duyệt. Sau lần mở đầu tiên, trang dùng được khi mất mạng.

## Tính năng

- Lộ trình theo giai đoạn, thể hiện quan hệ tiên quyết giữa các chủ đề.
- Trang chủ đề: trực giác, ý chính, độ phức tạp, lỗi thường gặp, code mẫu C++.
- Mô phỏng thuật toán từng bước, đồng bộ dòng code với trạng thái đồ thị.
- Bài tập theo chủ đề, liên kết tới đề gốc.
- Ghi nhớ tiến độ trên máy, dùng offline (service worker), chạy được trên hosting tĩnh miễn phí.

## Công nghệ

React 19, TypeScript, Vite 6, React Router (HashRouter), three.js với
`@react-three/fiber` / `@react-three/drei`, Framer Motion.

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
   `description`, `status`, `glyph`).
2. Tạo thư mục `src/content/<id>/` với `roadmap.json`, `problems.json` và thư mục
   `topics/`, theo đúng cấu trúc của `src/content/graph/`. Bộ nạp tự nhận thư mục mới.
3. Chạy `npm run validate:content`.

### Thêm chủ đề

1. Thêm chủ đề vào `topics` trong `roadmap.json` của chuyên đề. Trường bắt buộc theo
   `TopicMeta` (`src/content/types.ts`): `id` (chữ thường, số, dấu `-`), `stage` phải là
   một stage có sẵn, `prerequisites` chỉ tham chiếu id có thật và không tạo vòng,
   `difficulty` từ 1 đến 5, `hsgRelevance` là `core` / `important` / `advanced`.
2. Tạo `src/content/<chuyên đề>/topics/<id>.ts`, `export default` một `TopicContent`.
3. Chạy `npm run validate:content`.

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
