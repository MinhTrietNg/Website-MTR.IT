import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'recursion',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: '**Đệ quy** là cách viết hàm tự gọi chính nó với bài toán nhỏ hơn. Mỗi hàm đệ quy cần đúng hai phần:',
        },
        {
          type: 'list',
          items: [
            '**Điểm dừng**: bài nhỏ nhất, biết ngay đáp án.',
            '**Công thức đệ quy**: đưa bài lớn về bài nhỏ hơn.',
          ],
        },
        {
          type: 'p',
          text: 'Ví dụ, giai thừa $n!$ (đọc là $n$ giai thừa) là tích $1 \\cdot 2 \\cdots n$. Gọi $f(n) = n!$, ta có điểm dừng $f(0) = 1$ và công thức $f(n) = n \\cdot f(n-1)$. Khi tính $f(3)$, máy lần lượt gọi $f(3)$, $f(2)$, $f(1)$ rồi tới $f(0) = 1$. Sau đó máy quay ngược lại và tính $f(1) = 1$, $f(2) = 2$, $f(3) = 6$.',
        },
        {
          type: 'p',
          text: 'Các lời gọi đang chờ được xếp chồng lên nhau trong **call stack**, giống một chồng đĩa: gọi sau thì xong trước. Đệ quy sâu cỡ vài triệu tầng có thể làm tràn stack.',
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
            ['Tổng chữ số $s(n)$', '$n < 10$ thì $s(n) = n$', '`s(n) = n % 10 + s(n / 10)`'],
            ['Tổng $g(i)$ của $a[0..i]$', '$i < 0$ thì $g(i) = 0$', '$g(i) = a[i] + g(i-1)$'],
            ['Fibonacci', '$F(0) = 0$, $F(1) = 1$', '$F(n) = F(n-1) + F(n-2)$'],
            ['Lũy thừa $a^b$ (chia đôi)', '$b = 0$ thì $a^b = 1$', 'Tính `h = power(a, b / 2)`; $b$ chẵn thì trả $h \\cdot h$, $b$ lẻ thì trả $h \\cdot h \\cdot a$'],
            ['Tháp Hà Nội $n$ đĩa', '$n = 0$ thì không làm gì', 'Dời $n - 1$ đĩa sang cọc giữa, chuyển đĩa lớn nhất, rồi dời $n - 1$ đĩa về'],
          ],
        },
        {
          type: 'list',
          items: [
            'Lũy thừa chia đôi chỉ gọi `power(a, b / 2)` một lần rồi dùng lại kết quả. Qua mỗi tầng $b$ giảm một nửa, nên chỉ có khoảng $\\log b$ tầng (cơ số 2), chừng 60 tầng khi $b = 10^{18}$. Vì vậy hàm chạy trong $O(\\log b)$.',
            'Tháp Hà Nội cần đúng $2^n - 1$ lần chuyển, nên đệ quy chạy trong $O(2^n)$.',
            'Fibonacci viết thẳng thì tính lại cùng một giá trị nhiều lần: $F(5)$ gọi $F(3)$ hai lần và gọi $F(2)$ ba lần. Số lời gọi tăng theo hàm mũ. Lưu lại kết quả đã tính sẽ dẫn tới quy hoạch động.',
            'Sinh mọi dãy nhị phân độ dài $n$: tại vị trí $i$, lần lượt đặt 0 rồi 1 và gọi đệ quy cho vị trí $i + 1$. Khi $i = n$ thì in dãy. Cách làm này là bước đầu của quay lui.',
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
          text: 'Khi viết hàm, cứ giả sử lời gọi đệ quy cho bài nhỏ đã trả về đúng. Em chỉ cần lo cách ghép kết quả đó thành đáp án của bài lớn. Sau đó chạy tay với $n$ nhỏ nhất để kiểm tra điểm dừng.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Quên điểm dừng, hoặc tham số không nhỏ dần, thì hàm gọi mãi tới khi tràn stack. Viết `power(a, b / 2) * power(a, b / 2)` là gọi hai lần, mất hết lợi ích của chia đôi. Giai thừa vượt giới hạn `long long` từ $21!$ trở đi.',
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
        'Có đúng $2^n - 1$ lần chuyển nên thời gian là $O(2^n)$, còn độ sâu đệ quy chỉ là $n$. Ba lời gọi trong hàm phải đúng thứ tự và đúng vai trò từng cọc. Truyền nhầm cọc `mid` với cọc `to` là ra kết quả sai.',
    },
  ],
};

export default content;
