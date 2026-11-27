import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'dp-intro',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Bài leo cầu thang: có $n$ bậc, mỗi lần bước lên 1 bậc hoặc 2 bậc. Hỏi có bao nhiêu cách lên tới bậc $n$?',
        },
        {
          type: 'p',
          text: 'Nhìn vào bước cuối cùng. Muốn đứng ở bậc $n$, ta vừa bước lên từ bậc $n - 1$ hoặc từ bậc $n - 2$. Gọi $f[n]$ là số cách lên tới bậc $n$, ta có:',
        },
        {
          type: 'math',
          tex: 'f[n] = f[n-1] + f[n-2]',
          caption: 'Công thức leo cầu thang',
        },
        {
          type: 'p',
          text: 'Các giá trị $f[n]$ lập thành dãy Fibonacci.',
        },
        {
          type: 'p',
          text: 'Nếu viết đệ quy thẳng, chương trình tính đi tính lại $f[2]$, $f[3]$ nhiều lần. Số lần gọi tăng khoảng 1,6 lần mỗi khi $n$ tăng thêm 1, nên với $n = 50$ chương trình đã chạy quá lâu. **Quy hoạch động** (dynamic programming, DP) sửa lỗi đó: mỗi bài toán con chỉ tính một lần, ghi kết quả lại rồi dùng lại.',
        },
        {
          type: 'p',
          text: 'Ví dụ $n = 4$: $f[0] = 1$, $f[1] = 1$, $f[2] = 2$, $f[3] = 3$, $f[4] = 5$. Năm cách lên bậc 4 ứng với năm dãy bước sau:',
        },
        {
          type: 'list',
          items: [
            '$1 + 1 + 1 + 1$',
            '$1 + 1 + 2$',
            '$1 + 2 + 1$',
            '$2 + 1 + 1$',
            '$2 + 2$',
          ],
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'p',
          text: 'Mọi bài quy hoạch động đều làm theo bốn bước:',
        },
        {
          type: 'steps',
          items: [
            '**Trạng thái**: $f[i]$ là gì? Ở đây $f[i]$ là số cách lên tới bậc $i$.',
            '**Công thức**: tính $f[i]$ từ các trạng thái nhỏ hơn, ở đây $f[i] = f[i-1] + f[i-2]$.',
            '**Cơ sở**: các giá trị biết sẵn, không cần công thức. Ở đây $f[0] = 1$ (đứng yên cũng là một cách) và $f[1] = 1$.',
            '**Thứ tự tính**: tính trạng thái nhỏ trước, lớn sau. Ở đây $i$ chạy từ 2 lên $n$.',
          ],
        },
        {
          type: 'table',
          headers: ['Cách làm', 'Ý tưởng', 'Thời gian'],
          rows: [
            ['Đệ quy thường', 'Hàm tính $f[n]$ gọi lại chính nó cho $n - 1$ và $n - 2$; cùng một giá trị bị tính lại nhiều lần', 'Khoảng $O(1{,}6^n)$'],
            ['Đệ quy có nhớ (memoization)', 'Vẫn đệ quy, nhưng lưu kết quả vào mảng `memo`; gặp lại thì trả về ngay', '$O(n)$'],
            ['Tính từ dưới lên (bottom-up)', 'Dùng vòng `for` điền mảng $f$ từ nhỏ tới lớn', '$O(n)$'],
          ],
        },
        {
          type: 'p',
          text: 'Đệ quy có nhớ dễ viết vì bám sát công thức. Tính từ dưới lên không bị tràn ngăn xếp đệ quy và thường chạy nhanh hơn một chút.',
        },
      ],
    },
    {
      heading: 'Ghi nhớ khi thi',
      blocks: [
        {
          type: 'callout',
          tone: 'tip',
          title: 'Mẹo',
          text: 'Trước khi code, viết ra giấy đủ bốn dòng: trạng thái, công thức, cơ sở, thứ tự tính. Sau đó chạy tay với $n$ nhỏ, chẳng hạn $n = 4$, để kiểm tra công thức.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Kết quả tăng nhanh nên $f[50]$ đã vượt `int`. Dùng `long long` (đủ tới khoảng $n = 90$) hoặc lấy dư theo đề. Với đệ quy có nhớ, đánh dấu ô chưa tính bằng `-1`, không dùng `0` nếu đáp án có thể bằng 0.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Leo cầu thang: đệ quy có nhớ và tính từ dưới lên',
      source: `// Input: một số n (0 <= n <= 90)
// Output: dòng 1 là kết quả đệ quy có nhớ, dòng 2 là kết quả tính từ dưới lên
#include <bits/stdc++.h>
using namespace std;

long long memo[100];

// Cách 1: đệ quy có nhớ
long long ways(int i) {
    if (i <= 1) return 1;              // cơ sở: f(0) = f(1) = 1
    if (memo[i] != -1) return memo[i]; // đã tính rồi thì dùng lại
    return memo[i] = ways(i - 1) + ways(i - 2);
}

int main() {
    int n;
    cin >> n;

    fill(memo, memo + 100, -1LL);
    cout << ways(n) << "\\n";

    // Cách 2: tính từ dưới lên
    vector<long long> f(n + 2, 0);
    f[0] = 1;
    f[1] = 1;
    for (int i = 2; i <= n; i++) {
        f[i] = f[i - 1] + f[i - 2];   // công thức chuyển
    }
    cout << f[n] << "\\n";
    return 0;
}`,
      explain:
        'Cả hai cách đều chạy trong $O(n)$ thời gian và $O(n)$ bộ nhớ. Dùng `long long` vì đáp án tăng theo cấp số nhân; với $n$ lớn hơn 90 phải lấy dư theo đề.',
    },
  ],
};

export default content;
