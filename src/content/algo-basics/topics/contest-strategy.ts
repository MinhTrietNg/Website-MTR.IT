import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'contest-strategy',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Bài này không dạy thuật toán mới mà dạy cách lấy nhiều điểm nhất trong một đề HSG. Điểm của mỗi câu thường chia thành nhiều **subtask** (nhóm test). Ví dụ 40% số test có $n \\le 1000$, 60% còn lại có $n \\le 2 \\cdot 10^5$.',
        },
        {
          type: 'p',
          text: 'Làm các subtask dễ và chắc điểm trước, phần khó để sau. Một **lời giải trâu** (vét cạn) đúng cho subtask nhỏ đã mang về điểm thật. Còn lời giải nhanh mà sai thì được 0 điểm.',
        },
        {
          type: 'p',
          text: 'Nhìn giới hạn của $n$ là đoán được độ phức tạp cần dùng, vì máy chấm chạy khoảng $10^8$ phép tính mỗi giây. Trong bảng dưới, $\\log n$ là số mũ $k$ thỏa $2^k = n$; với $n = 10^6$, $\\log n$ chỉ khoảng 20.',
        },
        {
          type: 'table',
          headers: ['Giới hạn của $n$', 'Độ phức tạp cần', 'Kỹ thuật hay dùng'],
          rows: [
            ['$n \\le 20$', '$O(2^n)$', 'Quay lui, duyệt tập con'],
            ['$n \\le 5000$', '$O(n^2)$', 'Vét cạn hai vòng lặp'],
            ['$n \\le 2 \\cdot 10^5$', '$O(n \\log n)$', 'Sắp xếp, tìm kiếm nhị phân, tham lam'],
            ['$n \\le 10^6$', '$O(n)$', 'Mảng cộng dồn, hai con trỏ'],
            ['$n \\le 10^{18}$', '$O(\\log n)$ hoặc $O(1)$', 'Công thức toán, chặt nhị phân theo đáp án'],
          ],
        },
      ],
    },
    {
      heading: 'Quy trình làm bài',
      blocks: [
        {
          type: 'steps',
          items: [
            'Trong 10 phút đầu, đọc hết mọi câu, ghi giới hạn và tỉ lệ điểm từng subtask ra giấy.',
            'Xếp thứ tự làm bài: câu dễ và chắc điểm làm trước. Chia giờ cho từng câu và đặt mốc dừng.',
            'Với mỗi câu, viết lời giải trâu trước và kiểm tra nó chạy đúng các ví dụ trong đề.',
            'Còn thời gian thì nghĩ lời giải nhanh. Giữ lại hàm trâu, chỉ gọi lời giải nhanh khi $n$ lớn.',
            'Tự soạn test nhỏ, so kết quả của lời giải trâu với lời giải nhanh. Lệch nhau thì lời giải nhanh sai.',
            'Hết giờ của câu mà chưa ra ý thì chuyển câu, quay lại sau.',
            'Trong 15 phút cuối, không viết ý mới, chỉ kiểm tra theo checklist rồi nộp bài.',
          ],
        },
      ],
    },
    {
      heading: 'Checklist nộp bài',
      blocks: [
        {
          type: 'callout',
          tone: 'warn',
          title: 'Mất điểm oan',
          text: 'Sai tên file `.INP` hoặc `.OUT` là mất trắng cả câu. Tổng, tích hay số cặp có thể vượt $2 \\cdot 10^9$ thì phải dùng `long long`. Luôn thử các test biên: $n = 1$, mọi số bằng nhau, có số âm, giá trị lớn nhất.',
        },
        {
          type: 'callout',
          tone: 'tip',
          title: 'Thói quen tốt',
          text: 'Trước khi nộp, chạy lại mọi ví dụ trong đề. Xóa các dòng in gỡ lỗi. Đọc lại đề xem có yêu cầu xuống dòng hay thứ tự in đặc biệt nào không.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Khung bài: đọc file, lời giải trâu và lời giải chính theo subtask',
      source: `// Đề mẫu: đếm số cặp i < j có a[i] + a[j] <= S (|a[i]| <= 1e9, n <= 2e5)
// Input (BAI1.INP): dòng 1 gồm n S, dòng 2 gồm n số. Output (BAI1.OUT): số cặp
#include <bits/stdc++.h>
using namespace std;
typedef long long ll;

int n;
ll S;
vector<ll> a;

// Lời giải trâu O(n^2): chắc chắn đúng, đủ cho subtask n <= 1000
ll trau() {
    ll cnt = 0;
    for (int i = 0; i < n; i++)
        for (int j = i + 1; j < n; j++)
            if (a[i] + a[j] <= S) cnt++;
    return cnt;
}

// Lời giải chính O(n log n): sắp xếp rồi chặt nhị phân
ll chinh() {
    vector<ll> b = a;
    sort(b.begin(), b.end());
    ll cnt = 0;
    for (int i = 0; i < n; i++) {
        // đếm các j > i có b[j] <= S - b[i]
        int k = upper_bound(b.begin() + i + 1, b.end(), S - b[i]) - b.begin();
        cnt += k - (i + 1);
    }
    return cnt;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    // có file thì đọc/ghi file, không có thì dùng bàn phím và màn hình
    if (fopen("BAI1.INP", "r")) {
        freopen("BAI1.INP", "r", stdin);
        freopen("BAI1.OUT", "w", stdout);
    }
    cin >> n >> S;
    a.resize(n);
    for (auto &x : a) cin >> x;
    // số cặp tới khoảng 2e10 nên đáp án phải là long long
    if (n <= 1000) cout << trau() << "\\n";
    else cout << chinh() << "\\n";
    return 0;
}
`,
      explain:
        'Lời giải trâu chạy trong $O(n^2)$ và giữ chắc điểm subtask nhỏ. Lời giải chính chạy trong $O(n \\log n)$ và lo phần còn lại. Khi luyện, gọi cả hai trên các test nhỏ ngẫu nhiên để so kết quả trước khi tin lời giải chính.',
    },
  ],
};

export default content;
