import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'offline-queries',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Xử lý online là trả lời từng truy vấn ngay khi đọc nó. Xử lý offline là đọc hết các truy vấn trước, sắp xếp lại thứ tự cho tiện, rồi in đáp án theo thứ tự gốc. Khi đề không bắt trả lời ngay, cách offline thường biến bài khó thành bài dễ với BIT hoặc DSU.',
        },
        {
          type: 'p',
          text: 'Ví dụ, cần đếm số giá trị khác nhau trên đoạn $[l, r]$. Xét các truy vấn theo $r$ tăng dần. Với mỗi giá trị, ta chỉ đánh dấu **lần xuất hiện cuối cùng** của nó tính tới vị trí $r$. Khi đó đáp án là số vị trí có dấu trong đoạn $[l, r]$.',
        },
        {
          type: 'p',
          text: 'Với $a = [1, 2, 1, 3, 2]$, khi $r = 5$ thì dấu nằm ở vị trí 3 (giá trị 1), vị trí 4 (giá trị 3) và vị trí 5 (giá trị 2). Truy vấn $[2, 5]$ có đáp án 3. Truy vấn $[1, 3]$ được xét lúc $r = 3$, khi dấu nằm ở vị trí 2 và 3, nên đáp án là 2.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Đọc mọi truy vấn, lưu kèm chỉ số gốc, rồi sắp xếp theo $r$ tăng dần.',
            'Duyệt $i$ từ 1 đến $n$. Nếu giá trị $a[i]$ đã xuất hiện ở vị trí $\\mathit{last}[a[i]]$ thì cộng $-1$ vào BIT tại vị trí đó. Sau đó cộng 1 vào BIT tại $i$ và gán `last[a[i]] = i`.',
            'Với mọi truy vấn có $r = i$, đáp án là tổng của BIT trên đoạn $[l, r]$.',
            'In đáp án theo chỉ số gốc. Mỗi lần cập nhật hay hỏi tổng, BIT chỉ đi qua khoảng $\\log n$ ô, chừng 17 ô khi $n = 10^5$. Vì vậy tổng thời gian là $O((n + q) \\log n)$.',
          ],
        },
        {
          type: 'table',
          headers: ['Kỹ thuật offline', 'Ý chính', 'Ví dụ'],
          rows: [
            ['Sắp truy vấn theo đầu mút', 'Quét một lần, cập nhật BIT dần', 'Số giá trị khác nhau trên đoạn'],
            ['Sắp truy vấn theo giá trị', 'Thêm phần tử vào BIT theo giá trị tăng dần', 'Đếm số phần tử $\\le k$ trên $[l, r]$'],
            ['Đảo ngược thời gian', 'Xóa cạnh thì khó, thêm cạnh thì dễ, nên làm từ cuối về đầu bằng DSU', 'Xóa dần cạnh, hỏi số thành phần liên thông'],
            ['CDQ (mở rộng)', 'Chia đôi theo thời gian; cập nhật ở nửa trái tác động tới truy vấn ở nửa phải', 'Đếm điểm trội 3 chiều trong $O(n \\log^2 n)$'],
          ],
        },
        {
          type: 'p',
          text: '**CDQ** là chia để trị trên trục thời gian. Sắp các điểm theo chiều thứ nhất, chia đôi và giải đệ quy hai nửa. Sau đó đếm đóng góp từ nửa trái sang nửa phải: sắp theo chiều thứ hai và dùng BIT cho chiều thứ ba.',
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
          text: 'Dùng được offline khi đề cho hết truy vấn trong input và truy vấn sau không phụ thuộc đáp án truy vấn trước, tức không mã hóa bằng `last`. Gặp thao tác xóa trên DSU thì nghĩ ngay tới đảo ngược thời gian.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Quên lưu chỉ số gốc thì in đáp án sai thứ tự. Giá trị $a[i]$ lớn tới $10^9$ thì mảng `last` phải thay bằng `map`, hoặc nén tọa độ trước. Nếu đề bắt online, tức truy vấn sau phụ thuộc đáp án trước, thì mọi cách sắp xếp lại đều không dùng được.',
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
      explain: 'Sắp xếp truy vấn tốn $O(q \\log q)$, quét dãy với BIT tốn $O((n + q) \\log n)$. Phải lưu chỉ số gốc để in đáp án đúng thứ tự.',
    },
  ],
};

export default content;
