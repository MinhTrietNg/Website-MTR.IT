import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'stl-containers',
  sections: [
    {
      heading: 'Khái niệm',
      blocks: [
        {
          type: 'p',
          text: 'STL có sẵn nhiều "hộp đựng" dữ liệu. Mỗi hộp có một cách cất và lấy đồ riêng. Chọn đúng hộp thì code ngắn và chạy nhanh.',
        },
        {
          type: 'list',
          items: [
            '**stack** (ngăn xếp) giống chồng đĩa: đặt lên trên cùng, lấy ra cũng từ trên cùng. Vào sau, ra trước.',
            '**queue** (hàng đợi) giống hàng người mua vé: ai đến trước được phục vụ trước.',
            '**deque** là hàng đợi hai đầu: thêm và bớt được ở cả đầu lẫn cuối.',
            '**priority_queue** giống phòng cấp cứu: người nặng nhất luôn được gọi trước. Mặc định lấy ra số **lớn nhất**.',
            '**set** là tập hợp: không có phần tử trùng, luôn tự sắp tăng dần.',
            '**map** là cuốn từ điển: mỗi **khóa** đi kèm một **giá trị**, ví dụ tên học sinh đi kèm điểm.',
          ],
        },
        {
          type: 'p',
          text: 'Ví dụ: đẩy lần lượt 3, 1, 2 vào. `stack` lấy ra 2, 1, 3. `queue` lấy ra 3, 1, 2. `priority_queue` lấy ra 3, 2, 1. `set` chứa {1, 2, 3}.',
        },
      ],
    },
    {
      heading: 'Cú pháp và ví dụ',
      blocks: [
        {
          type: 'table',
          headers: ['Cấu trúc', 'Khai báo', 'Thao tác chính', 'Tốc độ mỗi thao tác'],
          rows: [
            ['stack', '`stack<int> st;`', '`push(x)`, `top()`, `pop()`, `empty()`, `size()`', 'Rất nhanh, `O(1)`'],
            ['queue', '`queue<int> q;`', '`push(x)`, `front()`, `back()`, `pop()`', 'Rất nhanh, `O(1)`'],
            ['deque', '`deque<int> d;`', '`push_back`, `push_front`, `pop_back`, `pop_front`, `d[i]`', 'Rất nhanh, `O(1)`'],
            ['priority_queue', '`priority_queue<int> pq;`', '`push(x)`, `top()` (lớn nhất), `pop()`', '`top` là `O(1)`; `push`, `pop` là `O(log n)`'],
            ['set', '`set<int> s;`', '`insert(x)`, `erase(x)`, `count(x)`, `find(x)`, duyệt tăng dần', '`O(log n)`'],
            ['map', '`map<string,int> m;`', '`m[k] = v`, `m[k]++`, `count(k)`, `erase(k)`, duyệt theo khóa tăng dần', '`O(log n)`'],
          ],
        },
        {
          type: 'steps',
          items: [
            'Cần "lấy cái vừa cất gần nhất" (ví dụ kiểm tra ngoặc) thì dùng `stack`.',
            'Cần "xử lý theo thứ tự đến" thì dùng `queue`; cần thêm bớt ở cả hai đầu thì dùng `deque`.',
            'Cần liên tục lấy số lớn nhất thì dùng `priority_queue`. Muốn lấy số nhỏ nhất: `priority_queue<int, vector<int>, greater<int>> pq;`.',
            'Cần bỏ trùng hoặc hỏi "x có xuất hiện không?" thì dùng `set`; cần đếm hay gắn thông tin cho từng khóa thì dùng `map`.',
            'Với `n` khoảng `1e5` – `1e6`, `O(log n)` vẫn rất nhanh. Còn tìm `x` bằng cách duyệt cả `vector` là `O(n)` mỗi lần, hỏi nhiều lần sẽ chậm.',
          ],
        },
      ],
    },
    {
      heading: 'Lỗi hay gặp',
      blocks: [
        {
          type: 'callout',
          tone: 'warn',
          title: 'Lấy từ hộp rỗng',
          text: 'Gọi `top()`, `front()` hay `pop()` khi hộp đang rỗng sẽ làm chương trình lỗi (thường bị RE). Luôn kiểm tra `!st.empty()` trước. Nhớ: `queue` dùng `front()`, không có `top()`.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'map tự thêm khóa',
          text: 'Chỉ cần viết `m[k]` (kể cả để đọc) là khóa `k` được thêm vào với giá trị 0. Muốn hỏi "có khóa này chưa" thì dùng `m.count(k)`.',
        },
        {
          type: 'callout',
          tone: 'tip',
          title: 'Mẹo nhớ',
          text: '`set` không giữ phần tử trùng: chèn số 5 hai lần thì `s.size()` chỉ tăng thêm 1. Cần giữ trùng thì dùng `multiset` (học kỹ ở chuyên đề Cấu trúc dữ liệu).',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Thử cả 6 cấu trúc trên cùng một dãy số',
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
        'Với `n` số: stack, queue, deque mất `O(n)` tổng cộng; priority_queue, set, map mất `O(n log n)`. Chú ý luôn kiểm tra `empty()` trước khi `top()`/`front()`/`pop()`.',
    },
  ],
};

export default content;
