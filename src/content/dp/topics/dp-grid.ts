import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'dp-grid',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Cho một bảng $n$ hàng, $m$ cột. Một robot đứng ở ô góc trên trái $(1, 1)$ và chỉ được đi sang phải hoặc xuống dưới để tới ô góc dưới phải $(n, m)$.',
        },
        {
          type: 'p',
          text: 'Robot chỉ có thể tới ô $(i, j)$ từ ô bên trên $(i - 1,\\ j)$ hoặc ô bên trái $(i,\\ j - 1)$. Vì vậy kết quả ở một ô được tính từ đúng hai ô đó. Nếu đi từng hàng, mỗi hàng từ trái sang phải, thì hai ô này luôn đã được tính xong.',
        },
        {
          type: 'p',
          text: 'Ví dụ bảng $3 \\times 3$ có ba hàng số `1 3 1`, `1 5 1` và `4 2 1`. Đường đi có tổng lớn nhất là $1 + 3 + 5 + 2 + 1 = 12$, ứng với các bước phải, xuống, xuống, phải.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            '**Đếm đường đi**: $\\mathit{cnt}[i][j]$ là số đường đi tới ô $(i, j)$. Ta có $\\mathit{cnt}[i][j] = \\mathit{cnt}[i-1][j] + \\mathit{cnt}[i][j-1]$ với cơ sở $\\mathit{cnt}[1][1] = 1$. Ô có vật cản thì $\\mathit{cnt}[i][j] = 0$.',
            '**Tổng lớn nhất**: $\\mathit{best}[i][j]$ là tổng lớn nhất của một đường đi tới ô $(i, j)$. Giá trị này bằng $a[i][j]$ cộng số lớn hơn trong hai ô bên trên và bên trái. Ô ngoài bảng (hàng 0, cột 0) coi như âm vô cùng để không bị chọn.',
            '**Truy vết**: đứng ở ô $(n, m)$, xem ô trên hay ô trái có $\\mathit{best}$ lớn hơn thì đường đi đến từ ô đó. Lùi dần về $(1, 1)$ rồi đảo ngược chuỗi bước.',
            '**Giảm bộ nhớ**: hàng $i$ chỉ cần hàng $i - 1$, nên chỉ cần một mảng $\\mathit{row}$. Trước khi cập nhật, $\\mathit{row}[j]$ đang là ô bên trên, còn $\\mathit{row}[j-1]$ vừa cập nhật là ô bên trái. Bộ nhớ còn $O(m)$, nhưng muốn truy vết thì vẫn cần cả bảng.',
          ],
        },
        {
          type: 'p',
          text: 'Viết thành công thức, bước tính tổng lớn nhất là:',
        },
        {
          type: 'math',
          tex: '\\begin{aligned} \\mathit{best}[i][j] = a[i][j] + \\max\\bigl(&\\mathit{best}[i-1][j],\\\\ &\\mathit{best}[i][j-1]\\bigr) \\end{aligned}',
          caption: 'Truy hồi đường đi tổng lớn nhất',
        },
        {
          type: 'table',
          headers: ['$\\mathit{best}$', 'Cột 1', 'Cột 2', 'Cột 3'],
          rows: [
            ['Hàng 1', '1', '$1 + 3 = 4$', '$4 + 1 = 5$'],
            ['Hàng 2', '$1 + 1 = 2$', '$5 + \\max(4, 2) = 9$', '$1 + \\max(5, 9) = 10$'],
            ['Hàng 3', '$2 + 4 = 6$', '$2 + \\max(9, 6) = 11$', '$1 + \\max(10, 11) = 12$'],
          ],
        },
        {
          type: 'p',
          text: 'Đáp án là 12 ở ô $(3, 3)$. Truy vết từ ô này như sau:',
        },
        {
          type: 'steps',
          items: [
            'Ô $(3, 3)$: $11 > 10$ nên đường đi đến từ bên trái, ghi bước `\'R\'`.',
            'Ô $(3, 2)$: $9 > 6$ nên đường đi đến từ bên trên, ghi bước `\'D\'`.',
            'Ô $(2, 2)$: $4 > 2$ nên đường đi đến từ bên trên, ghi bước `\'D\'`.',
            'Ô $(1, 2)$: nằm ở hàng đầu nên đến từ bên trái, ghi bước `\'R\'`.',
          ],
        },
        {
          type: 'p',
          text: 'Đảo ngược thứ tự các bước được `"RDDR"`.',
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
          text: 'Đánh chỉ số bảng từ 1 và dùng hàng 0, cột 0 làm viền. Khi đó công thức chạy đều cho mọi ô, không phải viết `if` riêng cho hàng đầu và cột đầu.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Nếu ô xuất phát có vật cản thì đáp án là 0. Ở bài tổng lớn nhất mà bảng có số âm, viền phải là âm vô cùng chứ không được là 0. Số đường đi trên bảng $1000 \\times 1000$ vượt xa `long long`, nên nhớ lấy dư.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Đếm đường đi có vật cản (dùng một hàng)',
      source: `// Input: n m, sau đó n dòng, mỗi dòng m ký tự ('.' là ô trống, '#' là vật cản)
// Output: số đường đi từ (1,1) tới (n,m) chỉ đi phải/xuống, mod 1e9+7
#include <bits/stdc++.h>
using namespace std;

const long long MOD = 1000000007;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m;
    cin >> n >> m;
    vector<string> g(n);
    for (auto &s : g) cin >> s;

    vector<long long> row(m + 1, 0);   // row[j]: số đường tới ô (i, j)
    for (int i = 1; i <= n; i++) {
        for (int j = 1; j <= m; j++) {
            if (g[i - 1][j - 1] == '#') { row[j] = 0; continue; }
            if (i == 1 && j == 1) { row[j] = 1; continue; }
            // row[j] cũ = ô trên, row[j-1] mới = ô trái
            row[j] = (row[j] + row[j - 1]) % MOD;
        }
    }
    cout << row[m] << "\\n";
    return 0;
}`,
      explain:
        'Chạy trong $O(n m)$ thời gian nhưng chỉ cần $O(m)$ bộ nhớ. Nếu ô $(1, 1)$ là vật cản thì nó vẫn được gán 0 trước, nên đáp án đúng bằng 0.',
    },
    {
      title: 'Đường đi tổng lớn nhất và truy vết',
      source: `// Input: n m, sau đó bảng n x m số nguyên (có thể âm)
// Output: tổng lớn nhất; chuỗi bước R (phải) / D (xuống)
#include <bits/stdc++.h>
using namespace std;

const long long NEG = LLONG_MIN / 4;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m;
    cin >> n >> m;
    vector<vector<long long>> a(n + 1, vector<long long>(m + 1));
    for (int i = 1; i <= n; i++)
        for (int j = 1; j <= m; j++) cin >> a[i][j];

    // viền hàng 0, cột 0 là âm vô cùng
    vector<vector<long long>> best(n + 1, vector<long long>(m + 1, NEG));
    for (int i = 1; i <= n; i++)
        for (int j = 1; j <= m; j++) {
            if (i == 1 && j == 1) { best[i][j] = a[i][j]; continue; }
            best[i][j] = a[i][j] + max(best[i - 1][j], best[i][j - 1]);
        }

    // Truy vết từ (n, m) về (1, 1)
    string path;
    int i = n, j = m;
    while (i > 1 || j > 1) {
        if (i > 1 && (j == 1 || best[i - 1][j] >= best[i][j - 1])) {
            path += 'D'; i--;
        } else {
            path += 'R'; j--;
        }
    }
    reverse(path.begin(), path.end());
    cout << best[n][m] << "\\n" << path << "\\n";
    return 0;
}`,
      explain:
        'Cần $O(n m)$ thời gian và $O(n m)$ bộ nhớ, vì phải giữ cả bảng để truy vết. Viền lấy giá trị `NEG = LLONG_MIN / 4` thay cho âm vô cùng, để cộng thêm vẫn không bị tràn.',
    },
  ],
};

export default content;
