import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'monotonic-stack',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Bài toán gốc: với mỗi vị trí `i`, tìm phần tử **lớn hơn gần nhất bên phải** của `a[i]`. Làm hai vòng lặp mất `O(n^2)`. Ngăn xếp đơn điệu làm được trong `O(n)`.',
        },
        {
          type: 'p',
          text: 'Hình dung một hàng người đứng chờ "người cao hơn mình". Khi một người cao đến, mọi người thấp hơn đang chờ đều đã tìm được câu trả lời và rời hàng. Vì vậy những người còn chờ luôn có chiều cao **giảm dần** từ đáy lên đỉnh stack.',
        },
        {
          type: 'p',
          text: 'Ví dụ `a = 2 1 5 3 4`. Đáp án lần lượt là `5 5 -1 4 -1` (`-1` nghĩa là không có).',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Duyệt `i` từ trái sang phải. Stack lưu **chỉ số** các phần tử chưa có đáp án.',
            'Trong khi stack khác rỗng và `a[đỉnh] < a[i]`: đáp án của đỉnh là `a[i]`, lấy đỉnh ra.',
            'Đẩy `i` vào stack. Hết dãy, ai còn trong stack thì đáp án là `-1`.',
            'Mỗi chỉ số vào và ra stack đúng một lần nên tổng là `O(n)`.',
          ],
        },
        {
          type: 'table',
          headers: ['i', 'a[i]', 'Bị lấy ra (và đáp án)', 'Stack (giá trị)'],
          rows: [
            ['0', '2', '—', '2'],
            ['1', '1', '—', '2 1'],
            ['2', '5', '1 → 5, 2 → 5', '5'],
            ['3', '3', '—', '5 3'],
            ['4', '4', '3 → 4', '5 4'],
          ],
        },
        {
          type: 'table',
          headers: ['Bài toán', 'Cách dùng stack đơn điệu'],
          rows: [
            ['Nhỏ hơn gần nhất bên trái', 'Duyệt trái sang phải, bật khi `a[đỉnh] >= a[i]`, đỉnh còn lại là đáp án'],
            ['Hình chữ nhật lớn nhất trong biểu đồ cột', 'Cột `i` lan được tới `L[i]` và `R[i]` (nhỏ hơn gần nhất hai phía), diện tích `a[i] * (R[i] - L[i] - 1)`'],
            ['Hình chữ nhật toàn số 1 trong ma trận 0/1', 'Mỗi hàng tính `h[j]` = số ô 1 liên tiếp hướng lên, rồi giải bài biểu đồ cột cho hàng đó, tổng `O(m·n)`'],
            ['Đếm đoạn con nhận `a[i]` làm max', 'Số đoạn là `(i - L[i]) * (R[i] - i)`, với `L` là lớn hơn **hẳn** bên trái, `R` là lớn hơn **hoặc bằng** bên phải'],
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
          title: 'Mẹo',
          text: 'Luôn lưu **chỉ số** trong stack, không lưu giá trị: từ chỉ số suy ra được cả giá trị lẫn khoảng cách. Đặt lính canh `L[i] = 0`, `R[i] = n + 1` khi không có phần tử thỏa mãn.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Khi có giá trị bằng nhau, một phía dùng `<`, phía kia dùng `<=`, nếu không sẽ đếm trùng hoặc đếm thiếu. Diện tích và số đoạn có thể tới `10^{10}`, phải dùng `long long`.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Hình chữ nhật lớn nhất trong biểu đồ cột',
      source: `// Input: n, rồi n chiều cao h[1..n] (0 <= h[i] <= 1e9)
// Output: diện tích hình chữ nhật lớn nhất nằm trong biểu đồ
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<long long> h(n + 2, 0);
    for (int i = 1; i <= n; i++) cin >> h[i];
    vector<int> L(n + 2), R(n + 2), st;

    // L[i]: chỉ số gần nhất bên trái có h nhỏ hơn hẳn h[i]
    for (int i = 1; i <= n; i++) {
        while (!st.empty() && h[st.back()] >= h[i]) st.pop_back();
        L[i] = st.empty() ? 0 : st.back();
        st.push_back(i);
    }
    st.clear();
    // R[i]: chỉ số gần nhất bên phải có h nhỏ hơn hẳn h[i]
    for (int i = n; i >= 1; i--) {
        while (!st.empty() && h[st.back()] >= h[i]) st.pop_back();
        R[i] = st.empty() ? n + 1 : st.back();
        st.push_back(i);
    }

    long long best = 0;
    for (int i = 1; i <= n; i++) {
        // cột i là cột thấp nhất của hình chữ nhật rộng R[i] - L[i] - 1
        best = max(best, h[i] * (R[i] - L[i] - 1));
    }
    cout << best << "\\n";
    return 0;
}
`,
      explain:
        'Hai lần quét stack đơn điệu, tổng `O(n)` thời gian và bộ nhớ. Dùng `long long` vì chiều cao nhân chiều rộng có thể vượt `int`.',
    },
  ],
};

export default content;
