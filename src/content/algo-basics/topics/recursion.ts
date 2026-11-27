import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'recursion',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: '**Đệ quy** là hàm tự gọi chính nó với bài toán nhỏ hơn. Mỗi hàm đệ quy cần đúng hai phần: **điểm dừng** (bài nhỏ nhất, biết ngay đáp án) và **công thức đệ quy** (đưa bài lớn về bài nhỏ hơn).',
        },
        {
          type: 'p',
          text: 'Ví dụ giai thừa: `f(0) = 1` là điểm dừng, `f(n) = n · f(n − 1)` là công thức. Tính `f(3)`: máy gọi `f(3)` → `f(2)` → `f(1)` → `f(0) = 1`, rồi quay ngược lại: `f(1) = 1`, `f(2) = 2`, `f(3) = 6`.',
        },
        {
          type: 'p',
          text: 'Các lời gọi đang chờ được xếp chồng lên nhau trong **call stack**, giống chồng đĩa: gọi sau thì xong trước. Đệ quy quá sâu (cỡ vài triệu tầng) có thể làm tràn stack.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'table',
          headers: ['Bài', 'Điểm dừng', 'Công thức đệ quy'],
          rows: [
            ['Tổng chữ số `s(n)`', '`n < 10` thì `s(n) = n`', '`s(n) = n % 10 + s(n / 10)`'],
            ['Tổng mảng `a[0..i]`', '`i < 0` thì bằng 0', '`sum(i) = a[i] + sum(i − 1)`'],
            ['Fibonacci', '`F(0) = 0`, `F(1) = 1`', '`F(n) = F(n − 1) + F(n − 2)`'],
            ['Lũy thừa `a^b` (chia đôi)', '`b = 0` thì bằng 1', '`h = a^(b/2)`; `b` chẵn: `h · h`; `b` lẻ: `h · h · a`'],
            ['Tháp Hà Nội `n` đĩa', '`n = 0`: không làm gì', 'dời `n − 1` đĩa sang cọc giữa, chuyển đĩa lớn, dời `n − 1` đĩa về'],
          ],
        },
        {
          type: 'steps',
          items: [
            'Lũy thừa chia đôi chỉ gọi **một** lần `a^(b/2)` rồi dùng lại, nên chỉ có khoảng `log b` tầng: `O(log b)`.',
            'Tháp Hà Nội cần đúng `2^n − 1` lần chuyển, nên đệ quy chạy `O(2^n)`.',
            'Fibonacci viết thẳng thì **tính lại** cùng một giá trị rất nhiều lần: `F(5)` gọi `F(3)` hai lần, `F(2)` ba lần. Số lời gọi tăng theo hàm mũ. Lưu lại kết quả đã tính sẽ dẫn tới quy hoạch động.',
            'Sinh mọi dãy nhị phân độ dài `n`: tại vị trí `i`, lần lượt đặt 0 rồi 1, gọi đệ quy cho `i + 1`; khi `i = n` thì in dãy. Đây là bước đầu của quay lui.',
          ],
        },
      ],
    },
    {
      heading: 'Ghi nhớ khi thi',
      blocks: [
        {
          type: 'callout',
          tone: 'tip',
          title: 'Cách nghĩ',
          text: 'Hãy **tin** lời gọi đệ quy cho bài nhỏ trả về đúng, chỉ lo cách ghép nó thành đáp án bài lớn. Sau đó kiểm tra điểm dừng bằng cách chạy tay với `n` nhỏ nhất.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Quên điểm dừng hoặc tham số không nhỏ dần thì hàm gọi mãi tới khi tràn stack. Viết `power(a, b/2) * power(a, b/2)` là gọi hai lần, mất hết lợi ích chia đôi. Giai thừa vượt `long long` từ `21!`.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Tháp Hà Nội bằng đệ quy',
      source: `// Input: n (số đĩa, 1 <= n <= 20), các đĩa ban đầu ở cọc 1
// Output: số lần chuyển, sau đó mỗi dòng "x y" = chuyển đĩa trên cùng từ cọc x sang cọc y
#include <bits/stdc++.h>
using namespace std;

vector<pair<int, int>> moves;

// Dời n đĩa từ cọc from sang cọc to, dùng cọc mid làm trung gian
void hanoi(int n, int from, int to, int mid) {
    if (n == 0) return;            // điểm dừng: không còn đĩa
    hanoi(n - 1, from, mid, to);   // dời n-1 đĩa nhỏ sang cọc trung gian
    moves.push_back({from, to});   // chuyển đĩa lớn nhất sang đích
    hanoi(n - 1, mid, to, from);   // dời n-1 đĩa nhỏ lên trên đĩa lớn
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    hanoi(n, 1, 3, 2);
    cout << moves.size() << "\\n";   // luôn bằng 2^n - 1
    for (auto [x, y] : moves) cout << x << " " << y << "\\n";
    return 0;
}
`,
      explain:
        'Có đúng `2^n − 1` lần chuyển nên thời gian `O(2^n)`; độ sâu đệ quy chỉ là `n`. Thứ tự ba lời gọi trong hàm là mấu chốt: đổi chỗ cọc `mid` và `to` sai là ra kết quả sai.',
    },
  ],
};

export default content;
