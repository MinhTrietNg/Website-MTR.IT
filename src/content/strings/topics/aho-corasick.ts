import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'aho-corasick',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Bài toán: cho **nhiều mẫu** `P1, P2, ..., Pk` và một văn bản `T`, tìm mọi lần xuất hiện của mọi mẫu. Chạy KMP riêng cho từng mẫu tốn `O(k * |T|)`, quá chậm khi có hàng nghìn mẫu. Aho-Corasick làm được trong **một lần quét** `T`.',
        },
        {
          type: 'p',
          text: 'Cách làm: dựng trie chứa mọi mẫu. Mỗi nút của trie là một xâu `u` (đường đi từ gốc). Thêm cho mỗi nút một **liên kết hậu tố** `link[u]`: nút ứng với **hậu tố thật dài nhất** của `u` mà cũng có trong trie. Đây chính là hàm tiền tố `pi` của KMP, nhưng làm trên cả cây thay vì trên một xâu. Khi đọc văn bản mà không đi tiếp được, ta nhảy theo `link` thay vì quay về gốc.',
        },
        {
          type: 'p',
          text: 'Ví dụ: mẫu `he`, `she`, `his`, `hers`, văn bản `ushers`. Đọc tới `ush` rồi `e` ta ở nút `she`. Nút này khớp mẫu `she`, nhưng hậu tố `he` của nó cũng là một mẫu: `link[she] = he`. Vì vậy ở mỗi nút phải xét **cả chuỗi liên kết** để không bỏ sót mẫu ngắn nằm bên trong. Kết quả: `she` 1 lần, `he` 1 lần, `hers` 1 lần, `his` 0 lần.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Chèn mọi mẫu vào trie bằng mảng `nxt[u][c]`, nhớ nút kết thúc của từng mẫu.',
            'BFS từ gốc. Con trực tiếp của gốc có `link = 0` (gốc). Với nút `u` đã có link, xét từng chữ `c`: nếu có con `v = nxt[u][c]` thì `link[v] = nxt[link[u]][c]`; nếu không có con thì gán luôn `nxt[u][c] = nxt[link[u]][c]`.',
            'Sau bước 2, `nxt` trở thành **automaton đầy đủ**: từ mọi trạng thái, mọi chữ đều có chỗ đi, không cần vòng `while` nhảy link như KMP.',
            'Quét văn bản: `u = nxt[u][T[i]]`, cộng `hit[u]++` (số lần đứng ở nút `u`).',
            'Duyệt các nút theo **thứ tự BFS ngược** và cộng `hit[link[u]] += hit[u]`. Khi đó `hit` tại nút cuối của mẫu chính là số lần mẫu xuất hiện. Tổng độ phức tạp `O((tổng độ dài mẫu) * 26 + |T|)`.',
          ],
        },
        {
          type: 'table',
          headers: ['Nút (xâu)', 'link', 'Lý do'],
          rows: [
            ['`h`, `s`', 'gốc', 'Con của gốc, không có hậu tố thật khác rỗng'],
            ['`he`', 'gốc', 'Hậu tố `e` không có trong trie'],
            ['`sh`', '`h`', 'Hậu tố `h` có trong trie'],
            ['`she`', '`he`', 'Hậu tố `he` là nút (và là mẫu)'],
            ['`his`', '`s`', 'Hậu tố `is` không có, `s` thì có'],
            ['`hers`', '`s`', 'Hậu tố `ers`, `rs` không có, `s` thì có'],
          ],
        },
        {
          type: 'p',
          text: '**Quy hoạch động trên automaton.** Ví dụ: đếm số xâu độ dài `L` không chứa mẫu nào. Đánh dấu `bad[u] = true` nếu xâu của `u` có một hậu tố là mẫu (tính bằng `bad[u] |= bad[link[u]]` theo thứ tự BFS). Gọi `dp[i][u]` là số cách viết `i` chữ đầu mà đang đứng ở nút `u`; chuyển `dp[i+1][nxt[u][c]] += dp[i][u]` với mọi `c` sao cho đích không `bad`. Độ phức tạp `O(L * số nút * 26)`.',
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
          text: 'Luôn dựng automaton đầy đủ bằng BFS như trên: code ngắn, không có vòng `while`, và dùng thẳng cho quy hoạch động. Thông tin cần gộp theo link (số mẫu kết thúc, cờ `bad`, tổng điểm) thì cộng dồn **ngay trong BFS** vì `link[u]` luôn nông hơn `u` nên đã xử lý xong.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Không được duyệt cả chuỗi `link` ở mỗi ký tự của văn bản: với mẫu `aaa...a` dài `m` và văn bản toàn chữ `a`, chuỗi link dài `m` nên tốn `O(|T| * m)`. Hãy đếm `hit` rồi cộng ngược theo BFS. Nhớ ước lượng bộ nhớ: `nxt[S][26]` với `S = 10^6` đã tốn khoảng 100 MB. Số lần xuất hiện có thể vượt `int`, dùng `long long`.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Aho-Corasick: đếm số lần xuất hiện của từng mẫu',
      source: `// Input: n, tiếp theo n mẫu (chữ thường a-z), cuối cùng là văn bản T
// Output: n dòng, dòng i là số lần mẫu i xuất hiện trong T
#include <bits/stdc++.h>
using namespace std;

const int MAXS = 200005; // tổng độ dài các mẫu + 1
int nxt[MAXS][26], lnk[MAXS], sz = 1; // nút 0 là gốc
long long hit[MAXS];
vector<int> order; // các nút theo thứ tự BFS

int insertPattern(const string& p) {
    int u = 0;
    for (char ch : p) {
        int c = ch - 'a';
        if (!nxt[u][c]) nxt[u][c] = sz++;
        u = nxt[u][c];
    }
    return u;
}

void build() {
    queue<int> q;
    for (int c = 0; c < 26; c++)
        if (nxt[0][c]) q.push(nxt[0][c]); // lnk = 0 (gốc)
    while (!q.empty()) {
        int u = q.front(); q.pop();
        order.push_back(u);
        for (int c = 0; c < 26; c++) {
            int v = nxt[u][c];
            if (v) {
                lnk[v] = nxt[lnk[u]][c]; // lnk[u] nông hơn nên đã xong
                q.push(v);
            } else {
                nxt[u][c] = nxt[lnk[u]][c]; // cạnh "ảo" của automaton
            }
        }
    }
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<int> endNode(n);
    for (int i = 0; i < n; i++) {
        string p;
        cin >> p;
        endNode[i] = insertPattern(p);
    }
    build();
    string t;
    cin >> t;
    int u = 0;
    for (char ch : t) {
        u = nxt[u][ch - 'a'];
        hit[u]++;
    }
    // đẩy số lần ghé từ nút sâu về nút link, đi theo BFS ngược
    for (int i = (int)order.size() - 1; i >= 0; i--) {
        int v = order[i];
        hit[lnk[v]] += hit[v];
    }
    for (int i = 0; i < n; i++) cout << hit[endNode[i]] << "\\n";
    return 0;
}
`,
      explain:
        'Dựng automaton `O(26 * S)` với `S` là tổng độ dài mẫu, quét văn bản `O(|T|)`. Mẫu trùng nhau dùng chung nút kết thúc nên vẫn đúng; cộng ngược theo BFS thay cho việc nhảy link ở từng ký tự.',
    },
  ],
};

export default content;
