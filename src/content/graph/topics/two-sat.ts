import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'two-sat',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Bài toán 2-SAT: có `n` biến đúng/sai `x1..xn` và `m` điều kiện, mỗi điều kiện có dạng `(a ∨ b)` với `a, b` là một biến hoặc phủ định của biến. Hỏi có cách gán làm mọi điều kiện đúng không, và chỉ ra một cách.',
        },
        {
          type: 'p',
          text: 'Mấu chốt: `(a ∨ b)` tương đương hai phép suy diễn `¬a → b` và `¬b → a` ("nếu `a` sai thì `b` buộc phải đúng"). Dựng **đồ thị suy diễn** có `2n` đỉnh (mỗi biến một đỉnh `x`, một đỉnh `¬x`) và thêm hai cạnh cho mỗi điều kiện. Nếu từ `x` đi tới được `¬x` và từ `¬x` đi tới được `x` thì gán gì cũng mâu thuẫn. Điều này đúng khi và chỉ khi `x` và `¬x` nằm trong **cùng một thành phần liên thông mạnh** (SCC).',
        },
        {
          type: 'p',
          text: 'Ví dụ: `(x1 ∨ x2)`, `(¬x1 ∨ x2)`, `(¬x1 ∨ ¬x2)`. Hai điều kiện đầu ép `x2` đúng, điều kiện ba khi đó ép `x1` sai. Nghiệm: `x1 = 0, x2 = 1`.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Đánh số đỉnh: `x_i` là `2i`, `¬x_i` là `2i + 1`; phủ định của đỉnh `k` là `k ^ 1`.',
            'Với mỗi điều kiện `(a ∨ b)`: thêm cạnh `¬a → b` và `¬b → a`.',
            'Tìm SCC bằng Tarjan. Nếu tồn tại `i` mà `comp[2i] == comp[2i+1]` thì vô nghiệm.',
            'Tarjan đánh số SCC theo **thứ tự topo ngược** (SCC xong trước có số nhỏ, nằm "cuối" đồ thị). Gán `x_i = 1` nếu `comp[2i] < comp[2i+1]`, ngược lại `x_i = 0`: luôn chọn literal nằm **sau** trong thứ tự topo.',
          ],
        },
        {
          type: 'table',
          headers: ['Ràng buộc đề cho', 'Mệnh đề 2-SAT'],
          rows: [
            ['Ít nhất một trong `a`, `b`', '`(a ∨ b)`'],
            ['Không được cả `a` lẫn `b`', '`(¬a ∨ ¬b)`'],
            ['`a` bắt buộc đúng', '`(a ∨ a)`, tức cạnh `¬a → a`'],
            ['`a` kéo theo `b`', '`(¬a ∨ b)`'],
            ['`a` và `b` khác nhau (XOR)', '`(a ∨ b)` và `(¬a ∨ ¬b)`'],
            ['`a` và `b` bằng nhau', '`(¬a ∨ b)` và `(a ∨ ¬b)`'],
          ],
        },
        {
          type: 'p',
          text: 'Vì sao chọn literal nằm sau? Nếu chọn `x` đúng mà `x` đứng trước `¬x` theo topo, có thể có đường `x → ... → ¬x`, tức `x` đúng buộc `¬x` đúng: mâu thuẫn. Chọn literal đứng sau thì không có đường nào từ nó dẫn về phủ định của nó.',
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
          text: 'Dấu hiệu 2-SAT: mỗi đối tượng chỉ có **hai lựa chọn** và mọi ràng buộc chỉ liên quan **tối đa hai** đối tượng. Ràng buộc ba biến trở lên là 3-SAT, không giải nhanh được.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Nhớ thêm **cả hai** cạnh cho mỗi điều kiện. Với Kosaraju, thứ tự SCC là topo xuôi nên điều kiện chọn đảo lại thành `comp[2i] > comp[2i+1]`; trộn lẫn hai quy ước là sai nghiệm.',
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
        'Đồ thị có `2n` đỉnh và `2m` cạnh, Tarjan chạy `O(n + m)`. Với `n` lớn nên tăng giới hạn stack hoặc viết Tarjan không đệ quy để tránh tràn stack.',
    },
  ],
};

export default content;
