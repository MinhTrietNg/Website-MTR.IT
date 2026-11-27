import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'dp-intro',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Bài leo cầu thang: có `n` bậc, mỗi lần bước lên **1 bậc hoặc 2 bậc**. Hỏi có bao nhiêu cách lên tới bậc `n`?',
        },
        {
          type: 'p',
          text: 'Nhìn bước cuối cùng: muốn đứng ở bậc `n`, ta vừa bước từ bậc `n-1` hoặc từ bậc `n-2`. Vậy `f(n) = f(n-1) + f(n-2)`. Đây chính là dãy Fibonacci.',
        },
        {
          type: 'p',
          text: 'Nếu viết đệ quy thẳng, máy tính phải tính lại `f(2)`, `f(3)`… rất nhiều lần, số lần gọi tăng gần gấp đôi mỗi khi `n` tăng 1. Với `n = 50` là chờ không nổi. **Quy hoạch động** (dynamic programming, DP) sửa lỗi đó: mỗi bài toán con chỉ tính **một lần**, ghi kết quả lại rồi dùng lại.',
        },
        {
          type: 'p',
          text: 'Ví dụ `n = 4`: `f(0) = 1`, `f(1) = 1`, `f(2) = 2`, `f(3) = 3`, `f(4) = 5`. Năm cách là 1+1+1+1, 1+1+2, 1+2+1, 2+1+1, 2+2.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'p',
          text: 'Mọi bài quy hoạch động đều làm theo **bốn bước**:',
        },
        {
          type: 'steps',
          items: [
            '**Trạng thái**: `f[i]` là gì? Ở đây `f[i]` = số cách lên tới bậc `i`.',
            '**Công thức**: tính `f[i]` từ các trạng thái nhỏ hơn: `f[i] = f[i-1] + f[i-2]`.',
            '**Cơ sở**: giá trị biết sẵn, không cần công thức: `f[0] = 1` (đứng yên là 1 cách), `f[1] = 1`.',
            '**Thứ tự tính**: tính trạng thái nhỏ trước, lớn sau: `i` chạy từ 2 lên `n`.',
          ],
        },
        {
          type: 'table',
          headers: ['Cách làm', 'Ý tưởng', 'Thời gian'],
          rows: [
            ['Đệ quy thường', 'Gọi `f(n-1)` và `f(n-2)`, tính lại nhiều lần', 'Khoảng `O(1.6^n)`'],
            ['Đệ quy có nhớ (memoization)', 'Vẫn đệ quy, nhưng lưu kết quả vào mảng `memo`; gặp lại thì trả luôn', '`O(n)`'],
            ['Tính từ dưới lên (bottom-up)', 'Dùng vòng `for` điền mảng `f` từ nhỏ tới lớn', '`O(n)`'],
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
          text: 'Trước khi code, viết ra giấy đủ bốn dòng: trạng thái, công thức, cơ sở, thứ tự tính. Rồi chạy tay với `n` nhỏ (như `n = 4`) để chắc công thức đúng.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Kết quả tăng rất nhanh: `f(50)` đã vượt `int`. Dùng `long long` (đủ tới khoảng `n = 90`) hoặc lấy dư theo đề. Với đệ quy có nhớ, nhớ đánh dấu ô "chưa tính" bằng `-1`, đừng dùng `0` nếu đáp án có thể bằng 0.',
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
        'Cả hai cách đều chạy O(n) thời gian và O(n) bộ nhớ. Dùng long long vì đáp án tăng theo cấp số nhân; với n lớn hơn 90 phải lấy dư theo đề.',
    },
  ],
};

export default content;
