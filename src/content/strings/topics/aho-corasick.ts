import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'aho-corasick',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Cho nhiều mẫu $P_1, P_2, \\dots, P_k$ và một văn bản $T$, cần tìm mọi lần xuất hiện của mọi mẫu. Chạy KMP riêng cho từng mẫu tốn $O(k \\lvert T \\rvert)$, với $\\lvert T \\rvert$ là độ dài của $T$. Cách này quá chậm khi có hàng nghìn mẫu. Aho-Corasick làm được trong một lần quét $T$.',
        },
        {
          type: 'p',
          text: 'Trước hết dựng trie chứa mọi mẫu. Mỗi nút $u$ của trie ứng với một xâu, là đường đi từ gốc tới $u$. Mỗi nút có thêm một **liên kết hậu tố** $\\mathit{link}[u]$, trỏ tới nút ứng với hậu tố thật dài nhất của xâu $u$ mà cũng có trong trie.',
        },
        {
          type: 'p',
          text: 'Liên kết hậu tố giống hàm tiền tố $\\pi$ của KMP, nhưng làm trên cả cây chứ không trên một xâu. Khi đọc văn bản mà không đi tiếp được, ta nhảy theo liên kết hậu tố, không quay về gốc.',
        },
        {
          type: 'p',
          text: 'Ví dụ các mẫu `he`, `she`, `his`, `hers` và văn bản `ushers`. Đọc tới `ush` rồi `\'e\'`, ta ở nút `she`. Nút này khớp mẫu `she`, nhưng hậu tố `he` của nó cũng là một mẫu, và liên kết hậu tố của nút `she` là nút `he`.',
        },
        {
          type: 'p',
          text: 'Do đó ở mỗi nút phải xét cả dãy liên kết hậu tố để không bỏ sót mẫu ngắn nằm bên trong. Kết quả: `she` xuất hiện 1 lần, `he` 1 lần, `hers` 1 lần, `his` 0 lần.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Chèn mọi mẫu vào trie bằng mảng `nxt`, nhớ nút kết thúc của từng mẫu.',
            'BFS từ gốc; con trực tiếp của gốc có liên kết hậu tố là gốc (nút 0). Với nút $u$ đã có liên kết, xét từng chữ $c$: nếu có con $v = \\mathit{nxt}[u][c]$ thì $\\mathit{link}[v] = \\mathit{nxt}[\\mathit{link}[u]][c]$; nếu không có con thì gán luôn `nxt[u][c] = nxt[lnk[u]][c]`. Trong code mẫu, mảng $\\mathit{link}$ tên là `lnk`.',
            'Sau bước 2, `nxt` trở thành **automaton đầy đủ**: từ mọi trạng thái, chữ nào cũng có chỗ đi, nên không cần vòng `while` nhảy liên kết như KMP.',
            'Quét văn bản: với mỗi ký tự, chạy `u = nxt[u][T[i]]` rồi `hit[u]++`, với $\\mathit{hit}[u]$ là số lần đứng ở nút $u$.',
            'Duyệt các nút $v$ theo thứ tự BFS ngược và cộng `hit[lnk[v]] += hit[v]`. Khi đó $\\mathit{hit}$ tại nút cuối của mỗi mẫu là số lần mẫu đó xuất hiện. Tổng độ phức tạp là $O(26S + \\lvert T \\rvert)$, với $S$ là tổng độ dài các mẫu.',
          ],
        },
        {
          type: 'table',
          headers: ['Nút (xâu)', 'Liên kết hậu tố', 'Lý do'],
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
          text: '**Liên kết đầu ra** (output link, còn gọi là dictionary suffix link) của nút $u$ ký hiệu là $\\mathit{out}[u]$. Nó trỏ tới nút gần nhất trên dãy $\\mathit{link}[u], \\mathit{link}[\\mathit{link}[u]], \\ldots$ mà là nút kết thúc của một mẫu, bằng 0 nếu không có. Tính trong BFS: nếu $\\mathit{link}[u]$ là nút kết thúc thì $\\mathit{out}[u] = \\mathit{link}[u]$, ngược lại $\\mathit{out}[u] = \\mathit{out}[\\mathit{link}[u]]$. Trong bảng trên, $\\mathit{out}$ của nút `she` là nút `he`, còn $\\mathit{out}$ của `hers` là 0.',
        },
        {
          type: 'p',
          text: 'Cần liên kết đầu ra khi phải **liệt kê từng lần xuất hiện** (vị trí, mẫu nào) ngay lúc quét. Tại vị trí $i$ của văn bản, đứng ở nút $u$, ta báo mẫu kết thúc tại $u$ (nếu có) rồi nhảy $u \\to \\mathit{out}[u] \\to \\ldots$. Mỗi bước nhảy cho đúng một lần xuất hiện, nên tổng thời gian là $O(\\lvert T \\rvert + \\mathit{occ})$, với $\\mathit{occ}$ là tổng số lần xuất hiện. Nhảy theo $\\mathit{link}$ thì phải đi qua cả những nút không phải mẫu, có thể tốn $O(L \\lvert T \\rvert)$ với $L$ là độ dài mẫu dài nhất.',
        },
        {
          type: 'p',
          text: 'Nếu chỉ cần số lần xuất hiện của từng mẫu thì cách cộng $\\mathit{hit}$ ngược theo BFS ở trên nhanh hơn, vì $\\mathit{occ}$ có thể rất lớn.',
        },
        {
          type: 'p',
          text: '**Quy hoạch động trên automaton**: ví dụ đếm số xâu độ dài $L$ không chứa mẫu nào. Đánh dấu $\\mathit{bad}[u]$ là đúng nếu xâu của nút $u$ có một hậu tố là mẫu. Mảng này tính bằng `bad[u] |= bad[lnk[u]]` theo thứ tự BFS.',
        },
        {
          type: 'p',
          text: 'Gọi $\\mathit{dp}[i][u]$ là số cách viết $i$ chữ đầu mà đang đứng ở nút $u$. Chuyển trạng thái bằng `dp[i + 1][nxt[u][c]] += dp[i][u]` với mọi chữ $c$ mà nút đích không bị đánh dấu. Độ phức tạp $O(26L K)$, với $K$ là số nút của trie.',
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
          text: 'Luôn dựng automaton đầy đủ bằng BFS như trên: code ngắn, không có vòng `while`, và dùng thẳng được cho quy hoạch động. Thông tin cần gộp theo liên kết hậu tố, như số mẫu kết thúc, cờ $\\mathit{bad}$ hay tổng điểm, thì cộng dồn ngay trong BFS. Làm vậy được vì $\\mathit{link}[u]$ luôn nông hơn $u$, nên đã xử lý xong.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Không duyệt cả dãy liên kết ở mỗi ký tự của văn bản. Với mẫu `"aaa...a"` dài $m$ và văn bản toàn chữ `\'a\'`, dãy liên kết dài $m$ nên tốn $O(m \\lvert T \\rvert)$; thay vào đó, đếm $\\mathit{hit}$ rồi cộng ngược theo BFS. Mảng `nxt` kích thước $S \\times 26$ với $S = 10^6$ đã tốn khoảng 100 MB, nên ước lượng bộ nhớ trước. Số lần xuất hiện có thể vượt `int`, nên dùng `long long`.',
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
        'Dựng automaton mất $O(26S)$, với $S$ là tổng độ dài các mẫu; quét văn bản mất $O(\\lvert T \\rvert)$. Các mẫu trùng nhau dùng chung nút kết thúc nên vẫn đúng. Cộng ngược theo BFS thay cho việc nhảy liên kết ở từng ký tự.',
    },
  ],
};

export default content;
