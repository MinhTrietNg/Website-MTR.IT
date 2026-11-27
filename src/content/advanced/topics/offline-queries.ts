import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'offline-queries',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Xử lý **online** là trả lời từng truy vấn ngay khi đọc. Xử lý **offline** là đọc hết truy vấn trước, rồi **sắp xếp lại thứ tự** cho tiện, cuối cùng in đáp án theo thứ tự gốc. Khi đề không bắt trả lời ngay, offline thường biến bài khó thành bài dễ với BIT hoặc DSU.',
        },
        {
          type: 'p',
          text: 'Ví dụ: đếm số giá trị **khác nhau** trên đoạn `[l, r]`. Nếu xét các truy vấn theo `r` tăng dần, ta chỉ cần "đánh dấu 1" tại **lần xuất hiện cuối cùng** (tính tới `r`) của mỗi giá trị; đáp án là tổng các dấu trong `[l, r]`. Với `a = [1, 2, 1, 3, 2]`, khi `r = 5`: dấu nằm ở vị trí 3 (số 1), 4 (số 3), 5 (số 2). Truy vấn `[2, 5]` → 3, truy vấn `[1, 3]` (xét lúc `r = 3`, dấu ở 2 và 3) → 2.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Đọc mọi truy vấn, lưu kèm chỉ số gốc; sắp xếp theo `r` tăng dần.',
            'Duyệt `i = 1..n`: nếu `a[i]` đã xuất hiện ở `last[a[i]]` thì cộng `-1` vào BIT tại đó; cộng `+1` tại `i`; gán `last[a[i]] = i`.',
            'Với mọi truy vấn có `r == i`: đáp án là tổng BIT trên `[l, r]`.',
            'In đáp án theo chỉ số gốc. Tổng `O((n + q) log n)`.',
          ],
        },
        {
          type: 'table',
          headers: ['Kỹ thuật offline', 'Ý chính', 'Ví dụ'],
          rows: [
            ['Sắp truy vấn theo đầu mút', 'Quét một lần, cập nhật BIT dần', 'Số giá trị khác nhau trên đoạn'],
            ['Sắp truy vấn theo giá trị', 'Thêm phần tử theo giá trị tăng dần vào BIT', 'Đếm số phần tử `<= k` trên `[l, r]`'],
            ['Đảo ngược thời gian', 'Xóa cạnh khó, thêm cạnh dễ: làm từ cuối về đầu bằng DSU', 'Xóa dần cạnh, hỏi số thành phần liên thông'],
            ['CDQ (mở rộng)', 'Chia đôi theo thời gian; cập nhật ở nửa trái tác động truy vấn ở nửa phải', 'Đếm điểm trội 3 chiều trong `O(n log² n)`'],
          ],
        },
        {
          type: 'p',
          text: '**Mở rộng CDQ:** sắp các điểm theo chiều thứ nhất, chia đôi; giải đệ quy hai nửa, rồi đếm đóng góp từ nửa trái sang nửa phải bằng cách sắp theo chiều thứ hai và dùng BIT cho chiều thứ ba. Đây chính là khuôn chia để trị, áp dụng cho trục thời gian.',
        },
      ],
    },
    {
      heading: 'Ghi nhớ khi thi',
      blocks: [
        {
          type: 'callout',
          tone: 'tip',
          title: 'Dấu hiệu dùng offline',
          text: 'Đề cho hết truy vấn trong input và không có kiểu "đáp án trước quyết định truy vấn sau" (không mã hóa bằng `last`). Khi thấy thao tác xóa trên DSU, hãy nghĩ ngay tới đảo ngược thời gian.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Quên lưu chỉ số gốc nên in đáp án sai thứ tự. Giá trị `a[i]` lớn tới `10^9` thì `last` phải là `map` hoặc nén tọa độ trước. Nếu đề bắt online (truy vấn sau phụ thuộc đáp án trước) thì mọi cách sắp xếp lại đều không dùng được.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Đếm số giá trị khác nhau trên đoạn (offline + BIT)',
      source: `// Input: n q, dãy a[1..n] (a[i] <= 1e6), tiếp theo q dòng "l r"
// Output: với mỗi truy vấn, số giá trị khác nhau trong a[l..r]
#include <bits/stdc++.h>
using namespace std;

int n, q;
vector<int> bit;

void update(int i, int v) { for (; i <= n; i += i & -i) bit[i] += v; }
int query(int i) { int s = 0; for (; i > 0; i -= i & -i) s += bit[i]; return s; }

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    cin >> n >> q;
    vector<int> a(n + 1);
    for (int i = 1; i <= n; i++) cin >> a[i];
    vector<array<int, 3>> qs(q); // {r, l, chỉ số gốc}
    for (int k = 0; k < q; k++) {
        int l, r;
        cin >> l >> r;
        qs[k] = {r, l, k};
    }
    sort(qs.begin(), qs.end()); // xử lý theo r tăng dần

    bit.assign(n + 1, 0);
    vector<int> last(1000001, 0), ans(q);
    int p = 0;
    for (int i = 1; i <= n; i++) {
        if (last[a[i]]) update(last[a[i]], -1); // bỏ dấu ở lần xuất hiện cũ
        update(i, 1);
        last[a[i]] = i;
        while (p < q && qs[p][0] == i) {
            auto [r, l, id] = qs[p++];
            ans[id] = query(r) - query(l - 1);
        }
    }
    for (int k = 0; k < q; k++) cout << ans[k] << '\\n';
    return 0;
}
`,
      explain: 'Sắp xếp truy vấn `O(q log q)`, quét dãy với BIT `O((n + q) log n)`. Phải lưu chỉ số gốc để in đáp án đúng thứ tự.',
    },
  ],
};

export default content;
