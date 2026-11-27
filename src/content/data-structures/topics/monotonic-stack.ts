import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'monotonic-stack',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Bài toán gốc: với mỗi vị trí $i$, tìm phần tử **lớn hơn gần nhất bên phải** của $a[i]$. Hai vòng lặp lồng nhau mất $O(n^2)$. Ngăn xếp đơn điệu làm được trong $O(n)$.',
        },
        {
          type: 'p',
          text: 'Stack giữ những phần tử còn đang chờ một phần tử lớn hơn. Khi $a[i]$ đến, mọi phần tử nhỏ hơn $a[i]$ đang chờ đều có đáp án là $a[i]$ và bị lấy ra. Vì vậy các phần tử còn chờ luôn giảm dần từ đáy lên đỉnh stack. Giống một hàng người chờ gặp ai đó cao hơn mình: khi một người cao đến, mọi người thấp hơn trong hàng đã có câu trả lời và rời hàng.',
        },
        {
          type: 'p',
          text: 'Ví dụ với $a = (2, 1, 5, 3, 4)$, đáp án lần lượt là `5 5 -1 4 -1`, trong đó `-1` nghĩa là không có.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Duyệt $i$ từ trái sang phải. Stack lưu chỉ số của các phần tử chưa có đáp án.',
            'Gọi $j$ là chỉ số ở đỉnh stack. Trong khi stack khác rỗng và $a[j] < a[i]$, đáp án của $j$ là $a[i]$, rồi lấy $j$ ra.',
            'Đẩy $i$ vào stack. Hết dãy, chỉ số nào còn trong stack thì có đáp án là `-1`.',
            'Mỗi chỉ số vào và ra stack nhiều nhất một lần, nên tổng thời gian là $O(n)$.',
          ],
        },
        {
          type: 'table',
          headers: ['$i$', '$a[i]$', 'Giá trị bị lấy ra', 'Stack (giá trị)'],
          rows: [
            ['0', '2', '—', '2'],
            ['1', '1', '—', '2 1'],
            ['2', '5', '1 (đáp án 5), 2 (đáp án 5)', '5'],
            ['3', '3', '—', '5 3'],
            ['4', '4', '3 (đáp án 4)', '5 4'],
          ],
        },
        {
          type: 'table',
          headers: ['Bài toán', 'Cách dùng stack đơn điệu'],
          rows: [
            ['Nhỏ hơn gần nhất bên trái', 'Duyệt từ trái sang phải, lấy đỉnh $j$ ra khi $a[j] \\ge a[i]$; đỉnh còn lại là đáp án'],
            ['Hình chữ nhật lớn nhất trong biểu đồ cột', 'Cột $i$ lan được tới $L[i]$ và $R[i]$ (nhỏ hơn gần nhất ở hai phía), diện tích là $a[i] \\cdot (R[i] - L[i] - 1)$'],
            ['Hình chữ nhật toàn số 1 trong ma trận 0/1', 'Với mỗi hàng, gọi $h[j]$ là số ô 1 liên tiếp hướng lên ở cột $j$, rồi giải bài biểu đồ cột cho hàng đó; tổng $O(m n)$ với ma trận $m \\times n$'],
            ['Đếm đoạn con nhận $a[i]$ làm max', 'Số đoạn là $(i - L[i]) \\cdot (R[i] - i)$, với $L[i]$ là phần tử lớn hơn hẳn gần nhất bên trái, $R[i]$ là phần tử lớn hơn hoặc bằng gần nhất bên phải'],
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
          text: 'Luôn lưu chỉ số trong stack, không lưu giá trị, vì từ chỉ số suy ra được cả giá trị lẫn khoảng cách. Khi không có phần tử thỏa mãn, đặt lính canh `L[i] = 0` và `R[i] = n + 1`.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Khi có giá trị bằng nhau, một phía dùng `<`, phía kia dùng `<=`; nếu không sẽ đếm trùng hoặc đếm thiếu. Diện tích và số đoạn có thể tới $10^{10}$, phải dùng `long long`.',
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
        'Hai lần quét bằng stack đơn điệu, tổng $O(n)$ thời gian và bộ nhớ. Dùng `long long` vì chiều cao nhân chiều rộng có thể vượt `int`.',
    },
  ],
};

export default content;
