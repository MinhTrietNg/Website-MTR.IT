import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'two-sat',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Bài toán 2-SAT cho $n$ biến $x_1, x_2, \\dots, x_n$, mỗi biến nhận giá trị đúng hoặc sai, cùng $m$ điều kiện. Mỗi điều kiện có dạng $(a \\lor b)$, nghĩa là ít nhất một trong hai $a$, $b$ đúng. Ở đây $a$, $b$ là các literal, tức một biến hoặc phủ định của một biến; phủ định của $x$ viết là $\\lnot x$. Cần cho biết có cách gán làm mọi điều kiện đúng hay không, và chỉ ra một cách nếu có.',
        },
        {
          type: 'p',
          text: 'Điều kiện $(a \\lor b)$ tương đương hai phép suy ra $\\lnot a \\Rightarrow b$ và $\\lnot b \\Rightarrow a$, nghĩa là nếu $a$ sai thì $b$ buộc phải đúng và ngược lại. Ta dựng **đồ thị suy diễn** có $2n$ đỉnh: mỗi biến $x$ có một đỉnh $x$ và một đỉnh $\\lnot x$. Mỗi điều kiện cho hai cạnh có hướng $\\lnot a \\to b$ và $\\lnot b \\to a$.',
        },
        {
          type: 'p',
          text: 'Nếu từ $x$ đi tới được $\\lnot x$ và từ $\\lnot x$ đi tới được $x$ thì gán $x$ thế nào cũng mâu thuẫn. Điều này xảy ra khi và chỉ khi $x$ và $\\lnot x$ nằm trong cùng một thành phần liên thông mạnh (SCC).',
        },
        {
          type: 'p',
          text: 'Ví dụ: ba điều kiện $(x_1 \\lor x_2)$, $(\\lnot x_1 \\lor x_2)$ và $(\\lnot x_1 \\lor \\lnot x_2)$. Hai điều kiện đầu ép $x_2$ đúng; khi đó điều kiện thứ ba ép $x_1$ sai. Nghiệm là $x_1$ sai, $x_2$ đúng.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Đánh số đỉnh như code mẫu: biến thứ $i$ (đếm từ 0) ứng với đỉnh $2i$, phủ định của nó ứng với đỉnh $2i + 1$. Khi đó phủ định của đỉnh $k$ là đỉnh `k ^ 1`.',
            'Với mỗi điều kiện $(a \\lor b)$, thêm hai cạnh $\\lnot a \\to b$ và $\\lnot b \\to a$.',
            'Tìm SCC bằng Tarjan. Nếu có $i$ mà $\\mathit{comp}[2i] = \\mathit{comp}[2i + 1]$ thì bài toán vô nghiệm.',
            'Tarjan đánh số SCC theo thứ tự tô-pô ngược: SCC xong trước có số nhỏ hơn và nằm ở cuối đồ thị nén. Gán biến thứ $i$ là đúng nếu $\\mathit{comp}[2i] < \\mathit{comp}[2i + 1]$, ngược lại gán sai. Như vậy ta luôn chọn literal nằm sau trong thứ tự tô-pô.',
          ],
        },
        {
          type: 'table',
          headers: ['Ràng buộc đề cho', 'Mệnh đề 2-SAT'],
          rows: [
            ['Ít nhất một trong $a$, $b$', '$(a \\lor b)$'],
            ['Không được cả $a$ lẫn $b$', '$(\\lnot a \\lor \\lnot b)$'],
            ['$a$ bắt buộc đúng', '$(a \\lor a)$, tức cạnh $\\lnot a \\to a$'],
            ['$a$ kéo theo $b$', '$(\\lnot a \\lor b)$'],
            ['$a$ và $b$ khác nhau (XOR)', '$(a \\lor b)$ và $(\\lnot a \\lor \\lnot b)$'],
            ['$a$ và $b$ bằng nhau', '$(\\lnot a \\lor b)$ và $(a \\lor \\lnot b)$'],
          ],
        },
        {
          type: 'p',
          text: 'Vì sao chọn literal nằm sau? Giả sử chọn $x$ đúng trong khi $x$ đứng trước $\\lnot x$ theo thứ tự tô-pô. Khi đó có thể có đường đi từ $x$ tới $\\lnot x$, tức $x$ đúng buộc $\\lnot x$ đúng, mâu thuẫn. Chọn literal đứng sau thì không có đường nào từ nó dẫn về phủ định của nó.',
        },
      ],
    },
    {
      heading: 'Ghi nhớ khi thi',
      blocks: [
        {
          type: 'callout',
          tone: 'tip',
          title: 'Nhận dạng bài',
          text: 'Dấu hiệu của 2-SAT: mỗi đối tượng chỉ có hai lựa chọn, và mỗi ràng buộc chỉ liên quan tới tối đa hai đối tượng. Ràng buộc từ ba biến trở lên là bài 3-SAT, không giải nhanh được.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Nhớ thêm cả hai cạnh cho mỗi điều kiện. Kosaraju đánh số SCC theo thứ tự tô-pô xuôi, nên điều kiện chọn đảo thành $\\mathit{comp}[2i] > \\mathit{comp}[2i + 1]$. Trộn hai quy ước sẽ cho nghiệm sai.',
        },
      ],
    },
  ],
  code: [
    {
      title: '2-SAT bằng Tarjan',
      source: `// Input: n m, rồi m dòng "a b": số dương k là x_k, số âm -k là "không x_k"; điều kiện (a OR b)
// Output: NO, hoặc YES và giá trị 0/1 của x_1..x_n
#include <bits/stdc++.h>
using namespace std;

int n, m, timer_ = 0, compCnt = 0;
vector<vector<int>> g;
vector<int> num, low, comp, st;
vector<bool> onStack;

int lit(int a) {  // đổi số nguyên có dấu thành chỉ số đỉnh
    int i = abs(a) - 1;
    return a > 0 ? 2 * i : 2 * i + 1;
}

void tarjan(int u) {
    num[u] = low[u] = ++timer_;
    st.push_back(u); onStack[u] = true;
    for (int v : g[u]) {
        if (!num[v]) { tarjan(v); low[u] = min(low[u], low[v]); }
        else if (onStack[v]) low[u] = min(low[u], num[v]);
    }
    if (low[u] == num[u]) {  // u là gốc của một SCC
        while (true) {
            int v = st.back(); st.pop_back();
            onStack[v] = false; comp[v] = compCnt;
            if (v == u) break;
        }
        compCnt++;  // SCC xong trước có số nhỏ hơn
    }
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    cin >> n >> m;
    g.assign(2 * n, {});
    for (int i = 0; i < m; i++) {
        int a, b;
        cin >> a >> b;
        int A = lit(a), B = lit(b);
        g[A ^ 1].push_back(B);  // không a => b
        g[B ^ 1].push_back(A);  // không b => a
    }
    num.assign(2 * n, 0); low.assign(2 * n, 0);
    comp.assign(2 * n, -1); onStack.assign(2 * n, false);
    for (int u = 0; u < 2 * n; u++)
        if (!num[u]) tarjan(u);
    vector<int> val(n);
    for (int i = 0; i < n; i++) {
        if (comp[2 * i] == comp[2 * i + 1]) { cout << "NO\\n"; return 0; }
        val[i] = comp[2 * i] < comp[2 * i + 1];  // chọn literal đứng sau theo topo
    }
    cout << "YES\\n";
    for (int i = 0; i < n; i++) cout << val[i] << " ";
    cout << "\\n";
    return 0;
}
`,
      explain:
        'Đồ thị có $2n$ đỉnh và $2m$ cạnh, nên Tarjan chạy trong $O(n + m)$. Khi $n$ lớn, nên tăng giới hạn stack hoặc viết Tarjan không đệ quy để tránh tràn stack.',
    },
  ],
};

export default content;
