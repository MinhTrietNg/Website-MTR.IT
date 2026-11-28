import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'digit-dp',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Bài toán: đếm các số nguyên trong đoạn $[L, R]$ (có thể tới $10^{18}$) thỏa một tính chất về chữ số. Không thể duyệt từng số. Ta gọi $f(X)$ là số lượng số trong $[0, X]$ thỏa tính chất, khi đó đáp án là $f(R) - f(L - 1)$.',
        },
        {
          type: 'p',
          text: 'Để tính $f(X)$, ta điền từng chữ số từ trái sang phải, như khi viết một số không vượt quá $X$. Ở mỗi vị trí chỉ cần nhớ bốn thông tin:',
        },
        {
          type: 'list',
          items: [
            'Đang ở vị trí nào.',
            'Các chữ số đã điền có còn bằng đúng phần đầu của $X$ hay không (cờ chặn trên).',
            'Đã viết chữ số khác 0 nào chưa (cờ đã bắt đầu).',
            'Thông tin riêng của bài.',
          ],
        },
        {
          type: 'p',
          text: 'Ví dụ: đếm các số trong $[1, 30]$ không có hai chữ số liền kề bằng nhau. Chỉ có 11 và 22 bị loại, nên đáp án là 28. Thông tin riêng cần nhớ ở đây là chữ số vừa điền.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Tách $X$ thành mảng chữ số $d[0..\\mathit{len}-1]$, bắt đầu từ hàng cao nhất.',
            'Viết hàm đệ quy `go(pos, prev, tight, started)`. Chữ số $c$ chọn ở vị trí `pos` chạy từ 0 đến `tight ? d[pos] : 9`.',
            'Chuyển trạng thái: `tight` mới là `tight && c == d[pos]`, `started` mới là `started || c != 0`. Khi chưa bắt đầu, chữ số 0 chỉ là số 0 ở đầu, không tính và không xét điều kiện.',
            'Loại các lựa chọn vi phạm tính chất (ở ví dụ là khi `started` đúng và `c == prev`). Khi `pos == len`, hàm trả về 1 vì đã tạo xong một số hợp lệ.',
            'Ghi nhớ kết quả vào `memo[pos][prev][tight][started]`. Số $X \\le 10^{18}$ có tối đa 19 chữ số, `prev` có 11 giá trị, hai cờ cho 4 tổ hợp. Vậy chỉ có khoảng $19 \\cdot 11 \\cdot 4$ trạng thái, mỗi trạng thái thử 10 chữ số. Riêng bài mẫu, `started` đúng khi và chỉ khi `prev` khác 10, nên có thể bỏ cờ này. Ta vẫn giữ để mẫu dùng lại được cho bài khác, ví dụ đếm chữ số 0, khi `prev` không còn cho biết số đã bắt đầu hay chưa.',
          ],
        },
        {
          type: 'table',
          headers: ['Thành phần', 'Vai trò', 'Nếu quên'],
          rows: [
            ['`pos`', 'Vị trí chữ số đang điền', 'Không có trạng thái'],
            ['`tight`', 'Phần đã điền còn bằng phần đầu của $X$, nên chữ số tiếp theo bị chặn bởi `d[pos]`', 'Đếm cả các số lớn hơn $X$'],
            ['`started`', 'Đã có chữ số khác 0 hay chưa', 'Coi số 7 là `007`, sai khi điều kiện liên quan tới số 0 hoặc độ dài'],
            ['Thông tin riêng (ở đây là `prev`)', 'Đủ để kiểm tra tính chất khi điền thêm chữ số', 'Không kiểm tra được điều kiện'],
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
          title: 'Mẹo cài đặt',
          text: 'Luôn đưa về $f(R) - f(L - 1)$ và xử lý riêng $L = 0$, khi đó $f(-1) = 0$. Xóa bảng nhớ trước mỗi lần tính $f(X)$, vì mảng chữ số $d$ đã đổi. Trạng thái chỉ nên chứa những gì cần để kiểm tra tính chất.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Quên cờ `started` thì số 0 ở đầu bị tính là chữ số thật. Ví dụ số 5 thành `05`, còn số 0 thành `00` và bị loại nhầm. Với $R$ tới $10^{18}$ phải dùng `long long` cho cả đầu vào và kết quả.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Đếm số không có hai chữ số liền kề bằng nhau trong [L, R]',
      source: `// Input: L R  (0 <= L <= R <= 10^18)
// Output: số các số trong [L, R] không có hai chữ số liền kề bằng nhau
#include <bits/stdc++.h>
using namespace std;

vector<int> d;
long long memo[20][11][2][2];
bool seen[20][11][2][2];

// prev = 10 nghĩa là chưa có chữ số nào trước đó
long long go(int pos, int prev, int tight, int started) {
    if (pos == (int)d.size()) return 1;          // đã điền xong một số
    if (seen[pos][prev][tight][started]) return memo[pos][prev][tight][started];
    long long res = 0;
    int lim = tight ? d[pos] : 9;                 // cờ chặn trên
    for (int c = 0; c <= lim; c++) {
        int ns = started || c != 0;
        if (started && c == prev) continue;       // vi phạm tính chất
        int np = ns ? c : 10;                     // số 0 ở đầu không tính
        res += go(pos + 1, np, tight && c == lim, ns);
    }
    seen[pos][prev][tight][started] = true;
    return memo[pos][prev][tight][started] = res;
}

long long f(long long x) {                        // đếm trong [0, x]
    if (x < 0) return 0;
    d.clear();
    string s = to_string(x);
    for (char ch : s) d.push_back(ch - '0');
    memset(seen, 0, sizeof(seen));                // d đổi nên xóa bảng nhớ
    return go(0, 10, 1, 0);
}

int main() {
    long long L, R;
    cin >> L >> R;
    cout << f(R) - f(L - 1) << "\\n";
    return 0;
}`,
      explain:
        'Mỗi lần tính $f$ có khoảng $19 \\cdot 11 \\cdot 4$ trạng thái, mỗi trạng thái thử 10 chữ số, tức dưới $10^4$ phép tính. Cờ `tight` giới hạn chữ số được chọn, cờ `started` bỏ qua các số 0 ở đầu.',
    },
  ],
};

export default content;
