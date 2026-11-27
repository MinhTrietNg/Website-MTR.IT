import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'flood-fill',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Loang (flood fill) là BFS hoặc DFS chạy trên lưới ô vuông. Mỗi ô là một đỉnh, hai ô chung cạnh là hai đỉnh kề. Giống công cụ đổ màu trong phần mềm vẽ: chọn một ô, màu lan ra mọi ô cùng loại nối liền với nó.',
        },
        {
          type: 'p',
          text: 'Bài thường gặp: đếm số hòn đảo, tìm diện tích vùng lớn nhất, đếm số phòng trong bản đồ. Không cần dựng danh sách kề. Hai mảng hướng `dx`, `dy` sinh ra 4 ô kề của một ô.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Đọc lưới $n \\times m$, gồm $n$ hàng và $m$ cột. Khai báo `dx[] = {-1, 1, 0, 0}` và `dy[] = {0, 0, -1, 1}`.',
            'Duyệt mọi ô. Gặp ô đúng loại mà chưa thăm thì tăng số vùng và chạy BFS từ ô đó.',
            'Trong BFS, từ ô $(x, y)$ sinh 4 ô $(x + \\mathit{dx}[k],\\ y + \\mathit{dy}[k])$ với $k$ từ 0 đến 3. Chỉ nhận ô nằm trong lưới, đúng loại và chưa thăm.',
            'Số ô lấy ra khỏi hàng đợi là diện tích của vùng. Độ phức tạp là $O(n m)$.',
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
          text: 'Viết hàm `inside(x, y)` kiểm tra biên cho gọn. Nếu đề cho đi cả 8 hướng thì thêm 4 hướng chéo vào `dx` và `dy`.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Lưới $1000 \\times 1000$ có $10^6$ ô, nên DFS đệ quy có thể sâu tới $10^6$ tầng và tràn stack. Dùng BFS thay cho DFS đệ quy. Kiểm tra biên trước khi truy cập mảng, và đánh dấu ô ngay khi đẩy vào hàng đợi.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Đếm số vùng và diện tích lớn nhất trên lưới',
      source: `// Input: n m, tiếp theo n dòng, mỗi dòng m ký tự ('.' là đất, '#' là tường)
// Output: số vùng đất và diện tích vùng lớn nhất (4 hướng)
#include <bits/stdc++.h>
using namespace std;

const int N = 1005;
int n, m;
string g[N];
bool vis[N][N];
int dx[] = {-1, 1, 0, 0}, dy[] = {0, 0, -1, 1};

bool inside(int x, int y) { return x >= 0 && x < n && y >= 0 && y < m; }

int bfs(int sx, int sy) {
    queue<pair<int, int>> q;
    q.push({sx, sy});
    vis[sx][sy] = true;
    int area = 0;
    while (!q.empty()) {
        auto [x, y] = q.front(); q.pop();
        area++;
        for (int k = 0; k < 4; k++) {
            int nx = x + dx[k], ny = y + dy[k];
            if (!inside(nx, ny) || g[nx][ny] != '.' || vis[nx][ny]) continue;
            vis[nx][ny] = true;   // đánh dấu khi đẩy vào queue
            q.push({nx, ny});
        }
    }
    return area;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    cin >> n >> m;
    for (int i = 0; i < n; i++) cin >> g[i];
    int regions = 0, best = 0;
    for (int i = 0; i < n; i++)
        for (int j = 0; j < m; j++)
            if (g[i][j] == '.' && !vis[i][j]) {
                regions++;
                best = max(best, bfs(i, j));
            }
    cout << regions << " " << best << "\\n";
    return 0;
}
`,
      explain:
        'Mỗi ô vào hàng đợi tối đa một lần nên độ phức tạp là $O(n m)$. Lưới đánh số từ 0 vì mỗi hàng được đọc vào một `string`.',
    },
  ],
};

export default content;
