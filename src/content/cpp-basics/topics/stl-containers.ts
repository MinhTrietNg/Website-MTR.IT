import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'stl-containers',
  sections: [
    {
      heading: 'Khái niệm',
      blocks: [
        {
          type: 'p',
          text: 'STL có sẵn nhiều cấu trúc để chứa dữ liệu. Mỗi cấu trúc có một cách thêm và lấy phần tử riêng. Chọn đúng cấu trúc thì code ngắn và chạy nhanh.',
        },
        {
          type: 'list',
          items: [
            '**stack** (ngăn xếp): vào sau thì ra trước.',
            '**queue** (hàng đợi): vào trước thì ra trước.',
            '**deque** (hàng đợi hai đầu): thêm và bớt được ở cả đầu lẫn cuối.',
            '**priority_queue** (hàng đợi ưu tiên): mặc định luôn lấy ra số lớn nhất trước.',
            '**set** (tập hợp): không có phần tử trùng, các phần tử luôn tự sắp tăng dần.',
            '**map** (từ điển): mỗi khóa đi kèm một giá trị, ví dụ tên học sinh đi kèm điểm.',
          ],
        },
        {
          type: 'p',
          text: 'Ví dụ, đẩy lần lượt 3, 1, 2 vào từng cấu trúc rồi lấy ra hết. Lúc này `stack` cho ra 2, 1, 3, còn `queue` cho ra 3, 1, 2. Với `priority_queue`, thứ tự lấy ra là 3, 2, 1. Còn `set` chứa $\\{1, 2, 3\\}$.',
        },
      ],
    },
    {
      heading: 'Cú pháp và ví dụ',
      blocks: [
        {
          type: 'table',
          headers: ['Cấu trúc', 'Khai báo', 'Thao tác chính', 'Độ phức tạp'],
          rows: [
            ['stack', '`stack<int> st;`', '`push(x)`, `top()`, `pop()`, `empty()`, `size()`', '$O(1)$'],
            ['queue', '`queue<int> q;`', '`push(x)`, `front()`, `back()`, `pop()`', '$O(1)$'],
            ['deque', '`deque<int> d;`', '`push_back`, `push_front`, `pop_back`, `pop_front`, `d[i]`', '$O(1)$'],
            ['priority_queue', '`priority_queue<int> pq;`', '`push(x)`, `top()` (lớn nhất), `pop()`', '`top` là $O(1)$; `push`, `pop` là $O(\\log n)$'],
            ['set', '`set<int> s;`', '`insert(x)`, `erase(x)`, `count(x)`, `find(x)`, duyệt tăng dần', '$O(\\log n)$'],
            ['map', '`map<string,int> m;`', '`m[k] = v`, `m[k]++`, `count(k)`, `erase(k)`, duyệt theo khóa tăng dần', '$O(\\log n)$'],
          ],
        },
        {
          type: 'p',
          text: 'Trong bảng, $n$ là số phần tử đang có trong cấu trúc. Ký hiệu $\\log n$ là số mũ $k$ để $2^k = n$; vì $2^{20} \\approx 10^6$ nên với $n = 10^6$, $\\log n$ chỉ khoảng 20. Vì vậy $10^6$ thao tác $O(\\log n)$ tốn khoảng $2 \\cdot 10^7$ phép tính, chạy kịp trong 1 giây. Còn tìm $x$ bằng cách duyệt cả `vector` thì tốn $O(n)$ mỗi lần, hỏi nhiều lần sẽ quá thời gian.',
        },
        {
          type: 'list',
          items: [
            'Cần lấy ra phần tử vừa thêm gần nhất, ví dụ khi kiểm tra dãy ngoặc, thì dùng `stack`.',
            'Cần xử lý theo đúng thứ tự đến thì dùng `queue`. Cần thêm bớt ở cả hai đầu thì dùng `deque`.',
            'Cần liên tục lấy số lớn nhất thì dùng `priority_queue`. Muốn lấy số nhỏ nhất thì khai báo: `priority_queue<int, vector<int>, greater<int>> pq;`.',
            'Cần bỏ phần tử trùng, hoặc hỏi một số $x$ có xuất hiện hay không, thì dùng `set`. Cần đếm hay gắn thông tin cho từng khóa thì dùng `map`.',
          ],
        },
        {
          type: 'callout',
          tone: 'tip',
          title: 'Mẹo nhớ',
          text: '`set` không giữ phần tử trùng: chèn số 5 hai lần thì `s.size()` chỉ tăng thêm 1. Cần giữ phần tử trùng thì dùng `multiset`, sẽ học kỹ ở chuyên đề Cấu trúc dữ liệu.',
        },
      ],
    },
    {
      heading: 'Lỗi hay gặp',
      blocks: [
        {
          type: 'callout',
          tone: 'warn',
          title: 'Lấy từ cấu trúc rỗng',
          text: 'Gọi `top()`, `front()` hay `pop()` khi cấu trúc đang rỗng sẽ làm chương trình lỗi, thường bị báo RE (lỗi khi chạy). Luôn kiểm tra `!st.empty()` trước. Nhớ rằng `queue` dùng `front()`, không có `top()`.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'map tự thêm khóa',
          text: 'Chỉ cần viết `m[k]`, kể cả khi chỉ để đọc, là khóa `k` được thêm vào với giá trị 0. Muốn hỏi map đã có khóa `k` hay chưa thì dùng `m.count(k)`.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Thử cả sáu cấu trúc trên cùng một dãy số',
      source: `// Input: n, sau đó n số nguyên
// Output: kết quả lấy ra từ stack, queue, deque, priority_queue, set, map
#include <bits/stdc++.h>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<int> a(n);
    for (int &x : a) cin >> x;

    stack<int> st;
    queue<int> q;
    deque<int> d;
    priority_queue<int> pq;
    set<int> s;
    map<int, int> cnt;
    for (int x : a) {
        st.push(x);
        q.push(x);
        d.push_front(x);   // thêm vào đầu deque
        pq.push(x);
        s.insert(x);       // số trùng chỉ giữ một lần
        cnt[x]++;          // đếm số lần xuất hiện
    }

    cout << "stack:";
    while (!st.empty()) { cout << ' ' << st.top(); st.pop(); }  // vào sau ra trước
    cout << "\\nqueue:";
    while (!q.empty()) { cout << ' ' << q.front(); q.pop(); }   // vào trước ra trước
    cout << "\\ndeque:";
    for (int x : d) cout << ' ' << x;
    cout << "\\npriority_queue:";
    while (!pq.empty()) { cout << ' ' << pq.top(); pq.pop(); } // lớn nhất ra trước
    cout << "\\nset:";
    for (int x : s) cout << ' ' << x;                           // tăng dần, không trùng
    cout << "\\nmap:";
    for (auto [k, v] : cnt) cout << ' ' << k << ':' << v;   // số:số lần
    cout << "\\n";

    int x = 2;
    cout << (s.count(x) ? "co " : "khong co ") << x << "\\n";   // tìm nhanh O(log n)
    return 0;
}
`,
      explain:
        'Với $n$ số, stack, queue, deque tốn tổng cộng $O(n)$, còn priority_queue, set, map tốn $O(n \\log n)$. Nhớ luôn kiểm tra `empty()` trước khi gọi `top()`, `front()` hay `pop()`.',
    },
  ],
};

export default content;
