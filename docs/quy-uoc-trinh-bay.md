# Quy ước trình bày nội dung

Tài liệu này quy định cách viết công thức, chữ và bố cục cho mọi nội dung trong `src/content` và lời mô tả trong `src/visualizer/algorithms`. Lệnh `npm run check:math` (script `scripts/check-math.mjs`) kiểm tự động phần lớn quy tắc dưới đây; các quy tắc còn lại cần người viết tự soát theo danh sách kiểm ở mục 7.

## 1. Phạm vi và cách dùng tài liệu

- **Áp dụng cho:** `roadmap.json`, `problems.json` (`summaryVi`, `hintVi`), `topics/<id>.ts` (văn bản, bảng, `explain`), `src/content/subjects.ts` (`tagline`, `description`), chuỗi mô tả trong `src/visualizer/algorithms` (mô tả bước, tiêu đề, tên cấu trúc) và chuỗi giao diện hiển thị cho học sinh.
- **Không sửa:** `code[].source` (khóa bằng `--snapshot`, kể cả dòng chú thích), hằng `code` của mô phỏng, `references[].label`, `title` và `source` của bài tập.
- Mục 2 và 3 dùng khi viết công thức; mục 4 và 5 khi viết chữ; mục 6 khi sửa giao diện; mục 7 là danh sách kiểm trước khi gửi thay đổi; mục 8 tóm tắt quy tắc cốt lõi và các quy tắc bổ sung về hiển thị.
- Số mục trong chú thích và thông báo của `scripts/check-math.mjs` ("mục 3E", "7A.1", "7C(a)", "mục 16"...) trỏ tới đúng các mục cùng tên trong tài liệu này.

### Escape trong chuỗi TS và JSON

Ví dụ trong tài liệu viết LaTeX một dấu `\`. Khi chép vào chuỗi TS hoặc JSON, mỗi `\` thành `\\`; lệnh xuống dòng `\\` thành bốn dấu. Không dùng template literal cho văn bản có `$`, vì `${` là nội suy.

| LaTeX mong muốn | Thiếu một `\` trong TS | Thiếu một `\` trong JSON |
|---|---|---|
| `\le \ge \in \dots \mathit \operatorname \lvert \approx \alpha \Rightarrow` | thành chữ trần, KaTeX vẫn dựng "1len" | lỗi parse |
| `\{ \} \, \; \! \ ` `\_` `\$` | bị nuốt: `{0, 2}`, `998,244,353`; `\$` thành `$` mở công thức | lỗi parse |
| `\ne \not \notin \nmid` | xuống dòng + chữ | như TS, vì JSON nhận `\n` |
| `\times \to \frac \binom \begin \bmod \bigl \rfloor \vec \varphi` | ký tự điều khiển (tab, form feed, backspace…) | `\t \f \b \r` như TS, qua được JSON.parse; `\v…` lỗi parse |
| `\underbrace \uparrow \xrightarrow` | tsc báo "Invalid Unicode/hexadecimal escape" | lỗi parse |
| `\\` trong `cases`, `aligned`, `pmatrix` viết hai dấu | thành `\ `, cả khối dồn một dòng | như TS |

Nguyên văn đúng (dựng bằng KaTeX `strict: 'error'`; block đo được rộng 311px ở cột 343px của màn 375, còn dạng `cases` một dòng rộng 506px nên phải cuộn):

```ts
{ type: 'p', text: 'Gọi $\\mathit{dp}[i][c]$ là giá trị lớn nhất khi chỉ xét $i$ vật đầu và sức chứa $c$. Khi $c < w[i]$ thì $\\mathit{dp}[i][c] = \\mathit{dp}[i-1][c]$. Khi $c \\ge w[i]$:' },
{ type: 'math', tex: '\\begin{aligned} \\mathit{dp}[i][c] = \\max\\bigl(&\\mathit{dp}[i-1][c],\\\\ &\\mathit{dp}[i-1][c-w[i]] + v[i]\\bigr) \\end{aligned}', caption: 'Truy hồi cái túi 0/1' },
{ type: 'p', text: 'Tập $\\{0, 2\\}$; giá \\$5. Đặt `MOD` bằng `998244353`.' },
```

```json
"summaryVi": "Cho $n$ ($1 \\le n \\le 2 \\cdot 10^5$) và dãy $a_1, a_2, \\dots, a_n$. Đếm cặp $i < j$ có $a_i + a_j = k$, in kết quả modulo $998\\,244\\,353$."
```

## 2. Toán hay code?

Xét theo thứ tự, dừng ở luật đầu tiên khớp:

1. **Code nguyên văn:** câu lệnh và phép gán ghi đè, tức vế trái xuất hiện lại ở vế phải hoặc kết quả phụ thuộc thứ tự duyệt (`dp[c] = max(dp[c], dp[c - w[i]] + v[i])`); biểu thức có toán tử riêng của C++ (`==`, `!=`, `%` hay `/` trong `(a + c - 1) / c * c`, `<<`, `&`, `|=`, `++`); lời gọi hàm khi câu nói về việc gọi hay cài hàm đó ("hàm `check(mid)` trả về…"); hằng và kiểu của chương trình (`MOD`, `INF`, `MAXN`, `1LL`, `1e18`, `long long`, `bitset<N>`); xâu và ký tự dữ liệu có nháy (`"abab"`, `'a'`), dữ liệu in ra (`-1`); lính canh và điều kiện chép từ code (`dp[i] = -1` nghĩa là chưa tính; `dp[mask][v] < INF`); tên nêu để đối chiếu với code mẫu hay mô phỏng, kể cả tên một chữ (bảng "Đọc mô phỏng" của knapsack); câu đang chỉ vào một dòng của code mẫu.
2. **Toán `$…$`:** định nghĩa ("Gọi $f[t]$ là khối lượng nhỏ nhất để đạt đúng giá trị $t$"), thế biến ("Đặt $x = S[i]$"), điều kiện biên ($\mathit{dp}[0] = 0$), truy hồi và đẳng thức đúng với mọi chỉ số, ràng buộc, độ phức tạp, đồng dư; phần tử mảng đứng một mình ($\mathit{dist}[v]$); hàm nằm trong đẳng thức hay bất đẳng thức; mọi biến một chữ cái trong câu văn; số có mũ.
3. **Văn xuôi:** còn lại ("vật thứ 3", "1 giây", "256 MB").

**Dấu `=` còn phân vân** (kể cả mục list không có động từ): câu nói chương trình làm gì ở bước này thì code; câu nói một đại lượng bằng bao nhiêu thì toán. Vế phải có toán tử riêng của C++ thì code, không có thì toán: `pw[i] = B^i mod M` (string-hashing) thành $\mathit{pw}[i] = B^i \bmod M$. "Đặt `MOD` bằng `998244353`" là code vì nhắc hằng của chương trình; "đặt $M = 10^9 + 7$" là toán vì đặt một ký hiệu. Không dùng `=` nối ký hiệu với lời: "`h[j]` = số ô 1 liên tiếp" thành "Gọi $h[j]$ là số ô 1 liên tiếp…".

**Một tên, một kiểu chữ trong khối** (`p`, mục list, mục steps, ô bảng). Câu lệnh trích nguyên (đoạn code có `=` gán, `+=`, `-=`, `++`, `--` hoặc `;`) luôn là code và đứng ngoài luật này. Phần còn lại xét theo thứ tự: khối có công thức chứa $\mathit{pre}[i]$ thì mọi chỗ khác trong khối viết toán, kể cả "mảng $\mathit{pre}$"; khối chỉ có câu lệnh chứa `pre` thì viết "mảng `pre`"; khối không có cả hai thì theo section (section có công thức chứa tên đó thì toán, không thì code). Checker cảnh báo chuỗi có đoạn code không phải câu lệnh chứa `dp[` cùng với `\mathit{dp}`.

Ví dụ (knapsack). SAI: "Trạng thái: `dp[c]` = giá trị lớn nhất khi tổng khối lượng không quá `c`. Xét từng vật: hoặc bỏ nó (`dp[c]` giữ nguyên), hoặc lấy nó (`dp[c - w] + v`)." ĐÚNG: "Gọi $\mathit{dp}[c]$ là giá trị lớn nhất khi tổng khối lượng không quá $c$. Xét vật nặng $w$, giá trị $v$: bỏ vật thì $\mathit{dp}[c]$ giữ nguyên, lấy vật thì được $\mathit{dp}[c - w] + v$."

| Trường hợp | Viết |
|---|---|
| Tên một chữ cái, kể cả sau danh từ | "mảng $a$", "xâu $s$", "deque $q$", "sức chứa $W$" |
| Tên nhiều chữ trong công thức, ngoặc vuông | `\mathit{dp}[i][j]`, `\mathit{dist}[v]`, `a[\mathit{mid}]`; camelCase giữ: `\mathit{invFact}[k]` |
| Tên có `_` | `\mathit{max\_len}` (TS: `'\\mathit{max\\_len}'`); thiếu `\_` thì "l" thành chỉ số dưới |
| Hàm tự định nghĩa trong đẳng thức, bất đẳng thức | `\operatorname{cost}(l, r)`. Ví dụ (dp-divide-conquer-opt): `cost(a,c) + cost(b,d) ≤ cost(a,d) + cost(b,c)` thành `\operatorname{cost}(a, c) + \operatorname{cost}(b, d) \le \operatorname{cost}(a, d) + \operatorname{cost}(b, c)` trong block |
| Mảng mang tên chữ Hy Lạp (`pi`, `phi`, `mu`) | chữ Hy Lạp, giữ ngoặc vuông: $\pi[i]$, $\varphi[i]$; hàm số học viết $\varphi(n)$. Lần đầu ghi "trong code là mảng `pi`". Cấm `\mathit{pi}`, `\mathit{phi}`, `\mathit{mu}` |
| Truy hồi đầy đủ | block `math` (ví dụ ở mục 1); nội dòng chỉ khi ≤ 36 ký tự hiển thị (mục 3B) |
| Pascal | $\binom{i}{j} = \binom{i-1}{j-1} + \binom{i-1}{j}$ trong block; dòng gán `C[i][j] = (C[i-1][j-1] + C[i-1][j]) % MOD` giữ code |
| Bitmask DP | trạng thái viết toán $\mathit{dp}[\mathit{mask}][v]$; chuyển trạng thái có phép bit (`mask \| (1 << u)`, `mask ^ (1 << i)`, `(mask >> i) & 1`) giữ câu lệnh code. Dạng toán nếu cần: $\mathit{mask} \cup \{u\}$, $\mathit{mask} \setminus \{i\}$, kèm lời "tập $\mathit{mask}$ thêm phần tử $u$" |
| Hằng có tên | cấm trong `$` mọi tên hằng từ hai chữ (`MOD`, `INF`, `MAXN`). Viết $10^9 + 7$, hoặc đặt $M = 10^9 + 7$ một lần trong bài rồi dùng $M$; vô cực viết $+\infty$, $-\infty$ |
| Chữ in hoa một chữ ($N$, $K$, $A$, $B$) | là biến của đề hay đại lượng của bài thì viết $N$, không đổi tên. Ví dụ (modular-inverse): $N$ là giá trị lớn nhất, $n$ là tham số truy vấn, bài có câu định nghĩa "$N$ là giá trị lớn nhất của $n$ trong các truy vấn" |
| `cpp-basics` | biểu thức minh họa hành vi C++ giữ code (`7 / 2` ra `3`); chỉ toán thật dùng `$`: $10^9$, $[0, m-1]$ |

- **Dấu phẩy ngăn đối số.** Có ít nhất một đối số chứa toán tử hai ngôi (`+`, `-`, `\cdot`, `/`, `\bmod`) nằm ngoài mọi ngoặc của đối số đó thì mọi dấu phẩy ngăn đối số viết `,\ `; ngược lại viết `, `. `\max(\mathit{dp}[c],\ \mathit{dp}[c - w] + v)` nhưng `\min(a[i], a[j])`, `\gcd(a, b)`.
- **Chỉ số.** Ngoặc vuông cho mọi mảng ở topics/*.ts, `explain`, mọi trường của roadmap.json và `hintVi`, kể cả dãy của đề nhắc lại trong gợi ý ($\mathit{dp}[i] = \mathit{dp}[i-1] + a[i]$) và khai triển ($a[1] + a[2] + \cdots + a[n]$). Chỉ số dưới chỉ ở `summaryVi` ($a_i$, chỉ số kép `a_{i,j}`) và dãy toán thuần không gắn với mảng của code: $F_n$, $x_1, \dots, x_n$ (two-sat), $p_1^{k_1} \cdots p_r^{k_r}$. Câu đầu bài nói mảng đánh số từ 0 hay 1, theo code mẫu. Không trộn hai kiểu trong một công thức.
- **Đoạn và dấu chấm:** đoạn con $a[l..r]$ (không `\dots` trong ngoặc vuông); khoảng chỉ số $[l, r]$, nửa mở $[l, r)$; miền chạy viết lời "với $i$ từ 1 đến $n$" (cấm `i = 1..n`); liệt kê $1, 2, \dots, n$.
- **Đồ thị và lưới.** Dùng $n$ đỉnh, $m$ cạnh khi code mẫu đọc đúng $n$ đỉnh, $m$ cạnh và trong bài $n$, $m$ không mang nghĩa khác; mọi độ phức tạp, kể cả luồng (Dinic $O(n^2 m)$, Edmonds-Karp $O(n m^2)$), viết theo $n$, $m$. Ngược lại giữ $V$, $E$ và thêm câu "$V$ là số đỉnh, $E$ là số cạnh": bipartite-matching có $n$ đỉnh trái, $k$ đỉnh phải, nên $O(V E)$ không thành $O(n m)$. Lưới giữ đúng biến của code: $O(R C)$, "lưới $n \times m$" (flood-fill), không rơi về $V$, $E$. `O(N)` của các bài cây viết theo biến mà code mẫu đọc. Cạnh có hướng $u \to v$, cạnh vô hướng $(u, v)$, trọng số $w(u, v)$, bậc $\deg u$, $G = (V, E)$, $\lvert V \rvert$. Counting sort viết $O(n + K)$, $K$ là giá trị lớn nhất.
- **Trường thuần** (không `$`, không backtick, viết theo 3C): `title`, `heading`, `stage.title`, `stage.goal`, `code[].title`, `callout.title`, `caption` của block `math`, `visualizationIdea`, `tagline` và `description` trong subjects.ts, mọi chuỗi mô tả trong `src/visualizer/algorithms`.
- **Được dùng `$`:** `p`, `list`, `steps`, `callout.text`, ô và tiêu đề bảng, `explain`, `keyIdeas`, `pitfalls`, `summaryVi`, `hintVi`; `summary`, `intuition`, `complexity` theo 3E. **Đậm và công thức:** Cụm đậm không được chỉ gồm công thức (`**$x$**` là LỖI); nhãn đậm có chữ kèm một biến thì được (`**Mỗi vật có $k$ cái**:`).

## 3. Quy ước ký hiệu LaTeX

| Nội dung | SAI | ĐÚNG (nguồn TeX) |
|---|---|---|
| Độ phức tạp | `O(n log n)`, `O(n·W)`, `O(E log V)`, `O(V * E^2)` | `O(n \log n)`, `O(n W)`, `O(m \log n)`, `O(n m^2)` (khi code đặt $n$ đỉnh, $m$ cạnh) |
| Độ phức tạp có chữ | `O(độ sâu đệ quy)`, `O(log(khoảng đáp án) × chi phí check)`, `O(căn n)` | "$O(h)$, với $h$ là độ sâu đệ quy"; "$O(T \log R)$, với $R$ là độ rộng khoảng đáp án, $T$ là chi phí một lần kiểm tra"; `O(\sqrt{n})`. Nhiều trường hợp: "$O(n)$ với deque, $O(n \log n)$ với segment tree", chữ nằm ngoài `$` |
| Log | `log2`, `O(log^2 n)` | `\log n` (cơ số 2), `\log_2 n` khi đếm bit, `\log^2 n`; `\ln n` chỉ cho tổng điều hòa: `n/1 + n/2 + \cdots + n/n \approx n \ln n` |
| Lũy thừa | `a^(p-2)`, `S[j]²`, `a^(-1)` | `a^{p-2}`, `S[j]^2`, `a^{-1}`; mũ nhiều ký tự luôn có `{}` |
| Chia, dư (không âm) | `22 % 7 = 1`, `ƯCLN(b, a % b)`, `p / i` | `22 \bmod 7 = 1`, `\gcd(b, a \bmod b)`, `\lfloor p/i \rfloor`. Vế nào của `\bmod` có `+`, `-`, `\cdot` thì vế đó có ngoặc: `(a + b) \bmod m`, `(a \cdot b) \bmod m`, `x \bmod (10^9 + 7)`; lũy thừa không cần: `a^{p-2} \bmod p`. Cấm `a + b \bmod m` |
| Chia, dư kiểu C++ | `((x % m) + m) % m`, `n % d == 0` | giữ code: `%`, `/` của C++ khác toán khi số âm |
| Chia hết | `d \| n`, "n chia hết d" | `d \mid n`, `d \nmid n`; lần đầu: "$d \mid n$ nghĩa là $n$ chia hết cho $d$" |
| Đồng dư; sàn, trần | `a ≡ 1 (mod p)`; `floor(n/2)` | `a \equiv 1 \pmod{p}`; `\lfloor n/2 \rfloor`, `\lceil n/k \rceil` |
| Tổng, tích | `s[0]·B^(m-1) + ... + s[m-1]`; phi Euler viết `n × (1 − 1/p)` | block: `\sum_{i=0}^{m-1} s[i] \cdot B^{m-1-i}`; `\varphi(n) = n \prod_{p \mid n} \left(1 - \frac{1}{p}\right)` |
| min, max, gcd | `min(…)`, `gcd(a, m) = 1` | `\min`, `\max`, `\gcd(a, m) = 1`, `\operatorname{lcm}(a, b)` |
| Tập | `{0, 2}`, `\|S\|` | `\{0, 2\}`, `x \in S`, `\lvert S \rvert` |
| So sánh | `<=`, `≤` ngoài `$`, `\leq`, `\neq` | chỉ `\le`, `\ge`, `\ne`; cấm `\leq \geq \neq` |
| Ràng buộc | `n <= 5000`, `abs(a[i]) <= 1e9` | `1 \le n \le 10^5`; `summaryVi`: `\lvert a_i \rvert \le 10^9`; nơi khác: `\lvert a[i] \rvert \le 10^9` |
| Số lớn | `10^9+7`, `998244353`, `200000` | `10^9 + 7`, `998\,244\,353`, `2 \cdot 10^5` |
| Số thập phân | `0.5`, `2.1 × 10^9` | `0{,}5`, `2{,}1 \cdot 10^9`; trong code giữ `3.5` |
| Tổ hợp | `C(n, k)` | `\binom{n}{k}`; chỉnh hợp `A_n^k` |
| Căn | `√n`, `O(n√n)` | `\sqrt{n}`, `O(n \sqrt{n})`; `sqrt(x)` ở cpp-basics giữ code |
| XOR | `x ^ x = 0`, `px[r] ^ px[l-1]` | `x \oplus x = 0`; lần đầu ghi "trong C++ viết `^`". Biểu thức bit chép từ code giữ code |
| AND, OR, dịch bit | `x & (x - 1)`, `1 << k` | giữ code; nói về giá trị thì `2^k`; nhị phân `101_2` |
| Logic (two-sat) | `(a ∨ b)`, `¬a → b`, `x1..xn` | `a \lor b`, `\lnot a \Rightarrow b`, `x_1, \dots, x_n` |
| Hàm số học | `phi(n)`, `α(n)` | `\varphi(n)`, `\alpha(n)` |
| Ma trận | `[[89, 55], [55, 34]]` | `\begin{pmatrix} 89 & 55 \\ 55 & 34 \end{pmatrix}` |
| Hình học | `cross(h[k-1]-h[k-2], …)`, `(x1,y1)`, `AB` | `\vec{u} \times \vec{v}` (lần đầu: "là số $x_u y_v - x_v y_u$"), `\overrightarrow{A B}`, đoạn `A B`, tam giác `A B C`, điểm `A(x_1, y_1)`. Bài có tọa độ thập phân thì mọi điểm, bộ số và khoảng trong bài ngăn bằng `;`: `A(0{,}5; 1)`, `[0{,}5; 1]`. `\operatorname{cross}` chỉ khi công thức nhắc đúng hàm `cross` của code |
| Xác suất; xấp xỉ, dấu trừ | `1/10^18`; `≈`, `−` (U+2212) | `P(A)`, `E(X)`, `10^{-18}`; `\approx`, `-` ASCII |
| Suy ra | `=>`, `→` trong câu | lời "suy ra", "nên"; trong công thức `\Rightarrow`, `\Leftrightarrow` |
| Ba chấm | `...`, `…` trong công thức | `1, 2, \dots, n`; `a[1] + \cdots + a[n]`; ngoại lệ $a[l..r]$ |

**Quy tắc nhân.** Nguồn TeX: hai chữ cái liền nhau luôn cách một dấu cách, kể cả sau hệ số: `n W`, `2n W`, `a b \equiv 1` (checker 7C(a) báo lỗi nếu gõ `2nW`). Hệ số đứng trước viết liền: `2n`, `3k + 1`. Dùng `\cdot` khi số đứng sau biến, giữa hai số, cạnh lũy thừa của số, cạnh tên `\mathit{}`: `n \cdot 2^n`, `2 \cdot 10^8`, `k \cdot \mathit{cnt}`. Biến trước ngoặc viết liền: `c(c-1)/2`. `\times` chỉ cho kích thước (`10^4 \times 10^4`, lưới `n \times m`) và tích có hướng.

**Gom nhóm số.** Số không tròn từ năm chữ số luôn nằm trong `$` và nhóm bằng `\,` ($65\,536$, $100\,000$ nếu không viết $10^5$); bốn chữ số không nhóm ($5000$); số tròn từ $10^4$ viết lũy thừa. Không viết "100 000" hay "1.000.000" trong câu. Ngoại lệ là code: `explain` và lời về hằng trong chương trình viết "đặt `MOD` bằng `998244353`", dữ liệu vào ra viết "in ra `166374060`". `summaryVi` và lời về đề viết "modulo $998\,244\,353$". Ngoài `$`, số thập phân viết "0,5 MB". Số âm trong câu viết $-1$, trừ dữ liệu in ra.

**A. Công thức đứng riêng** (`{ type: 'math', tex, caption? }`) khi là kết quả chính của đoạn, có `\sum`, `\prod`, `\frac`, `\binom`, `cases`, `pmatrix`, hoặc dài hơn 36 ký tự hiển thị. Tối đa 3 block mỗi section. Câu dẫn kết thúc bằng dấu hai chấm; không đặt dấu câu cuối công thức. Mỗi dòng của block cũng tối đa 36 ký tự hiển thị: dài hơn thì tách bằng `\begin{aligned} a &= b \\ &= c \end{aligned}` (căn theo `=`) hoặc xuống dòng sau dấu phẩy trong `\max\bigl(&…,\\ &…\bigr)` như ví dụ ở mục 1; điều kiện của `cases` rộng thì đưa ra câu dẫn. Block chỉ được cuộn ở 375px khi không còn cách tách dòng hợp lý. Không đánh số (`\tag`). `caption` là cụm ngắn, không chấm cuối. **Không có chữ (tiếng Việt hay tiếng Anh) trong công thức; không dùng `\text`, `\mathrm`, `\textrm`, `\mbox`**, vì font KaTeX thiếu glyph tiếng Việt và nội dung không trộn ngôn ngữ trong công thức; KaTeX `strict` vẫn nhận `\text{nếu}`, "đ", `≤` nên 7C(e) là chốt chặn duy nhất. Khi ký hiệu khó đọc hơn lời (bài THCS: "$i$ chẵn") thì bỏ `cases`, viết `list` hai trường hợp.

**B. Nội dòng:** không `\frac` (viết `a/b`), không `\sum`, `\prod`, `\min` có giới hạn chồng, tối đa 36 ký tự hiển thị. Lý do của số 36: công thức 43 ký tự hiển thị đo được 405px ở cỡ 1.13em, tức khoảng 9,4px mỗi ký tự, mà cột 375 chỉ rộng 343px. **Thuật toán đếm duy nhất, cài trong checker:** (1) xóa tên lệnh `\mathit`, `\operatorname`, `\left`, `\right`, `\bigl`, `\bigr`, `\begin{…}`, `\end{…}`, giữ nội dung trong ngoặc; (2) xóa `\,`, `\;`, `\!`, `\ ` và `\\`; (3) mỗi `\{`, `\}`, `\_`, `\$` tính 1; (4) mỗi lệnh `\[A-Za-z]+` còn lại tính 1; (5) xóa `{`, `}`, `^`, `_`, `&` và mọi khoảng trắng; (6) đếm phần còn lại. Đối chiếu: `\mathit{dp}[c - w] + v` là 9; `\mathit{dp}[c] = \max(\mathit{dp}[c],\ \mathit{dp}[c - w] + v)` là 24; `\binom{i}{j} = \binom{i-1}{j-1} + \binom{i-1}{j}` là 17; truy hồi hai chiều viết một dòng là 43. Vượt ngưỡng trong `p` là LỖI (đưa ra block). Ở trường không có block (`keyIdeas`, `pitfalls`, `intuition`, `summary`, `summaryVi`, `hintVi`, `explain`, ô bảng, mục `list`/`steps`, `callout.text`) là CẢNH BÁO: đặt tên trước ("Gọi $\mathit{dp}[i][c]$ là …") hoặc nói bằng lời. `\binom` nội dòng được dùng (xem mục 16).

**C. Trường thuần:** dùng Unicode `≤ ≥ ≠ × →`; mũ là chữ số viết chữ số mũ (n², n³, 10⁹), mũ $n$ viết 2ⁿ (U+207F), mũ chữ khác viết lời ("2 mũ k"); căn viết √n, n√n; "log" trần; khoảng viết "từ 1 đến n"; tổ hợp viết lời; cạnh vô hướng (u, v), có hướng u → v. Riêng mô phỏng: `·` chỉ làm dấu ngăn ("Q: hậu đã đặt · x: …"), phép nhân `×`, lấy dư "mod", đoạn `h[1..sz]`; trích đúng điều kiện trong code thì giữ toán tử C++ ("Kiểm i <= n"); không đụng `${…}`. Hợp lệ, giữ nguyên: `n × m` (profile-dp), "LCA O(1)", "Vì sao O(n)?" (kmp), "O(n + m)", "n ≤ 20", "Chia căn (sqrt decomposition)". Ví dụ viết lại:

| SAI | ĐÚNG |
|---|---|
| `O(n^2)`, `O(n^3)` trong tiêu đề, `goal` | `O(n²)`, `O(n³)` |
| `(n <= 40)`, `a[p] >= need` trong tiêu đề code | `(n ≤ 40)`, `a[p] ≥ need` |
| `1..n`, `1..N` | "từ 1 đến n", "từ 1 đến N" |
| "tính C(n, k) với n lớn"; "C(n, k) mod 1e9+7"; "modulo 1e9+7" | "tính tổ hợp với n lớn"; "tổ hợp modulo 10⁹ + 7"; "modulo 10⁹ + 7" |
| "a·x + b·y = c"; "n tới 1e18" | "ax + by = c"; "n tới 10¹⁸" |
| "BFS — duyệt theo chiều rộng"; "Xét cạnh u – v" (chuỗi mô phỏng) | "BFS: duyệt theo chiều rộng"; "Xét cạnh (u, v)"; `→` chỉ giữ cho cạnh có hướng, chuyển trạng thái |

**D. Ký hiệu cần giải thích.** Lần đầu $\lfloor\,\rfloor$, $\lceil\,\rceil$, $\bmod$, $\equiv$, $\mid$, $\sum$, $\prod$, $\binom{}{}$, $\oplus$, $\lvert\,\rvert$, $\log$, $\ln$, $n!$ xuất hiện trong `sections` của một bài phải có một câu bằng lời. Câu mẫu: "$\lfloor x \rfloor$ là phần nguyên của $x$, tức làm tròn xuống; trong C++ là `p / i` với số nguyên dương." "$\log n$ (cơ số 2) là số lần chia đôi $n$ cho tới khi còn 1; với $n = 10^6$ là khoảng 20." "$\prod_{p \mid n}$ là tích lấy trên mọi ước nguyên tố $p$ của $n$." "$n!$ là tích $1 \cdot 2 \cdots n$." "$\binom{n}{k}$ (SGK viết $C_n^k$)". keyIdeas, pitfalls không cần chú thích. Chủ đề level `thcs` và chặng đầu mỗi chuyên đề: viết lời trước rồi mới ghi ký hiệu ("số dư khi chia $x$ cho $p$, ký hiệu $x \bmod p$").

**E. Trường đầu trang.** `summary` hiện đủ, không cắt dòng, không `title=`. `summary` và `intuition` hiện trước `sections`, nên chỉ dùng biến, số, lũy thừa, `\sqrt`, $O(\cdot)$ có `\log`; mọi ký hiệu khác của 3D nói bằng lời ("chia $p$ dư 1"), checker báo LỖI. `complexity` dùng được mọi ký hiệu của bảng mục 3 (`\alpha`, `\deg`, `\log_2`, `\log^2 n`). Cả ba trường cấm lệnh cao dòng `\frac`, `\binom`, `\sum`, `\prod`, `cases`, `aligned`, `pmatrix` (LỖI). Giá trị `complexity` đúng bằng `—` giữ nguyên ký tự, vì trang chủ đề dựa vào nó để ẩn mục.

## 4. Tiếng Việt và chữ viết

| Dùng | Không dùng | Ghi chú |
|---|---|---|
| quy hoạch động | QHĐ (trừ ô bảng chật) | |
| tìm kiếm nhị phân; "chặt nhị phân theo đáp án" | trộn hai tên cho một việc | |
| xâu | chuỗi (khi nói `string`) | |
| segment tree | cây phân đoạn sau lần đầu | lần đầu: "cây phân đoạn (segment tree)" |
| mảng cộng dồn (mảng); tổng tiền tố (giá trị $\mathit{pre}[i]$) | | khớp tên chủ đề ở menu |
| đụng độ (collision); nới (relax) cạnh | va chạm; relax trần | |
| phép tính (đếm độ phức tạp); "phép tính trên số 64 bit" | thao tác, phép toán, "từ máy" | "q thao tác cập nhật" trong đề giữ |
| tỉ | tỷ | |

**Tên phép toán trong câu** (checker theo đúng bảng này): min, max làm danh từ được giữ ("truy vấn min", "min/max trên đoạn", "khi bài hỏi max"); theo sau là `(` hoặc một toán hạng thì phải vào `$` (`\min`, `\max`). XOR, AND, OR viết hoa là tên phép, giữ; `a xor b` thành $a \oplus b$. "gcd" trong câu thành ƯCLN, trong công thức `\gcd`. "mod" trong câu thành "modulo" hoặc `\bmod` trong công thức. "log" luôn nằm trong `$`.

**Xưng hô.** Không gọi người đọc là "bạn". Lập luận dùng "ta" (ta duyệt, ta có). Lời dặn trực tiếp gọi "em", chỉ ở cpp-basics và algo-basics; chuyên đề khác viết câu không chủ ngữ ("Nhớ đổi dấu khi bài hỏi max"). "Các bạn", "hai bạn" chỉ người trong đề bài thì giữ.

**Chính tả.** Chuẩn là kiểu đang chiếm đa số trong nội dung và trong code mẫu: hóa, tọa độ, thỏa mãn, lũy thừa, xóa, khóa, tùy, hòa, họa, khỏe, thủy; giữ ký, kỹ, lý. Hai regex chạy sau khi chuẩn hóa NFC, nằm trong `--style`, quét cả `src/visualizer` và chuỗi giao diện, kết quả phải rỗng: `/\p{L}*(?:o[áàảãạéèẻẽẹ]|u[ýỳỷỹỵ])(?!\p{L})/giu` (bỏ qua từ mở bằng "qu") và `/(?<!\p{L})(?:lí|kĩ|kí)(?!\p{L})/giu`. Các chỗ kiểu "xoá" nằm trong `code[].source` không sửa. Lựa chọn này đổi chiều được bằng một regex nếu chủ dự án muốn.

**Dấu câu.** Dấu câu ở cuối câu hay cuối vế đặt ngoài `$`: `$O(n)$.`; dấu phẩy ngăn đối số bên trong công thức là hợp lệ. Không cách trước dấu câu. Mỗi câu tối đa một dấu hai chấm. Mỗi mục `keyIdeas`, `pitfalls`, `list`, `steps` viết hoa chữ đầu và kết thúc bằng dấu chấm, kể cả khi kết thúc bằng công thức. Ngoại lệ: `list` mà mọi mục là cụm danh từ hay công thức ngắn thì không chấm, cả list một kiểu. **Ngoặc kép** chỉ dùng cho xâu dữ liệu, nhãn giao diện được trích và câu tự hỏi nguyên văn; từ dùng theo nghĩa bóng thì bỏ ngoặc và nói thẳng. `--style` liệt kê mọi chỗ dùng ngoặc kép để soát từng chỗ. **Dấu gạch.** Không dùng `—`, `–` trong câu. Khi bỏ thì tách câu hoặc dùng từ nối (vì, nên, tức là), không thay máy móc bằng ":" hay ";". Khoảng số viết "từ $10^7$ đến $10^8$". `—` chỉ còn ở ô trống của bảng và giá trị `complexity` "không áp dụng".

**In đậm.** Tối đa 1 cụm mỗi đoạn hoặc mỗi mục, chỉ cho: (a) thuật ngữ ở lần định nghĩa; (b) nhãn mở mục khi nhãn là thuật ngữ hay tên trường hợp VÀ mọi mục của danh sách đều có nhãn; dấu hai chấm đặt ngoài cụm đậm: `**Cái túi 0/1**:`; (c) một cảnh báo duy nhất. Không đậm số, từ phủ định lẻ ("**không**", "**ngược**"), cụm chỉ gồm công thức; ngoại lệ là ô đáp án trong bảng chạy tay (`**9**`).

**Viết hoa.** Chữ đầu câu, tên riêng (Dijkstra, Fermat), viết tắt (DFS, BFS, DSU, THCS). Tiêu đề chỉ hoa chữ đầu. **Số.** Số lượng từ một đến mười, không kèm đơn vị và không phải dữ liệu, viết bằng chữ ("hai con trỏ"). Luật này chỉ áp khi câu được viết lại vì lý do khác, không coi là lỗi. Số từ năm chữ số theo "Gom nhóm số" ở mục 3.

**Độ dài.** Đếm theo tiếng: tách bằng khoảng trắng sau khi thay mỗi cụm `$…$` và `` `…` `` bằng một tiếng; tách câu ở `. ! ?` theo sau là khoảng trắng và chữ hoa. Chủ đề level `thcs` và chặng đầu mỗi chuyên đề (checker đọc `level`, `stage` từ roadmap.json): câu trên 30 tiếng bắt buộc tách. Chủ đề khác: câu trên 40 tiếng bắt buộc tách, câu 31 đến 40 tiếng là cảnh báo, xem từng chỗ. Ngoại lệ duy nhất ở cả hai mức: tách làm đứt quan hệ điều kiện và kết quả của một lập luận kỹ thuật; khi đó ghi lý do lúc gửi thay đổi. Đoạn ≤ 4 câu. Ví dụ số đặt ngay sau ý tổng quát.

**Dùng khối nào.** Bước có thứ tự → `steps`; trường hợp ngang hàng → `list` (≥ 2 mục); callout `tip` cho mẹo cài đặt, `warn` cho lỗi mất điểm, `info` cho phần mở rộng, tối đa 2 callout mỗi section. Bảng có hai loại:

- **Bảng chữ** (so sánh, đối chiếu): ≤ 5 cột, tiêu đề cột ≤ 4 từ, không cuộn ở 1366px.
- **Bảng chạy tay** (cột là chỉ số, ô là số): ô tối đa 2 ký tự thì ≤ 13 cột, ô 3 đến 4 ký tự thì ≤ 10 cột; tiêu đề là chỉ số ($c = 0$); cột đầu là nhãn hàng ≤ 22 ký tự hiển thị ("Vật 2 ($w = 3$, $v = 4$)"), dài hơn thì đưa thông số ra một `list` ngay trên bảng. Vừa cột chính 624px ở 1366px; ở 375px cuộn trong `.topic-table`.
- **Bảng chuyển vị** (bảng rộng mà chỉ có một hoặc hai hàng dữ liệu, xoay thành 2 đến 3 cột nhiều hàng): coordinate-compression, euler-phi, spf-sieve, bảng `inv[i] mod 7` của modular-inverse. Mọi bảng khác giữ nguyên số hàng, số cột khi sửa.
- Bảng vết: không dùng `→` trong ô; viết "Đúng: `lo = 10`". Ô trống giữ `—`.

## 5. Cụm từ và cấu trúc sáo rỗng cần tránh

Giọng một giáo viên chuyên Tin nói với học sinh trong giờ học: câu ngắn, nói thẳng việc phải làm và lý do. Các mẫu dưới đây làm câu rườm, sáo, hoặc chiếm chỗ mà không thêm thông tin, nên cần bỏ hoặc viết lại. Chỉ bỏ từ đệm, không bỏ thông tin: số liệu, ví dụ, độ phức tạp, lý do kỹ thuật phải còn nguyên.

| Mẫu | SAI | ĐÚNG |
|---|---|---|
| Gạch dài nối vế, "rất" | "chi phí còn `2·10^8 / 64 ≈ 3·10^6` từ máy — chạy rất nhanh." | "chi phí còn khoảng $2 \cdot 10^8 / 64 \approx 3 \cdot 10^6$ phép tính trên số 64 bit, chạy dưới 0,1 giây." |
| "Như X:" mở đầu, đối lập giả "không chỉ… mà còn" | "Như ghép hai đoạn đường: muốn biết quãng đẹp nhất của cả tuyến, mỗi đoạn không chỉ báo quãng đẹp nhất bên trong mà còn báo phần đẹp nhất ở hai đầu mút…" | "Mỗi nút lưu ba số: tổng lớn nhất của một đoạn con bất kỳ, của một đoạn sát đầu trái và của một đoạn sát đầu phải. Khi gộp hai nút con, đoạn tốt nhất nằm trọn trong một con, hoặc vắt qua chỗ nối và gồm đoạn sát phải của con trái cộng đoạn sát trái của con phải." |
| Nhãn "then chốt, mấu chốt", "Điều quan trọng" | "Nhận xét then chốt: phần trong ngoặc chỉ phụ thuộc `j`…"; "Điều quan trọng nhất: trên đồ thị **vô hướng**, mọi cạnh…" | "Phần trong ngoặc chỉ phụ thuộc $j$, nên…"; "Trên đồ thị vô hướng, mọi cạnh…" |
| Câu kết lặp ý | "Đây chính là khuôn chia để trị, áp dụng cho trục thời gian." | gộp vào câu trước: "…, tức chia để trị trên trục thời gian." |
| Nhân hóa mơ hồ, ngoặc nháy nghĩa bóng | "Chia cho 4 cũng chính là nhân với 0.25; trong thế giới modulo, mỗi số … đều có một số đóng vai trò 'một phần' của nó." | "Chia cho 4 cũng là nhân với $0{,}25$, vì $4 \cdot 0{,}25 = 1$. Khi tính theo modulo $p$, mỗi số $a$ nguyên tố cùng nhau với $p$ có một số $a^{-1}$ để $a \cdot a^{-1}$ chia $p$ dư 1. Vì vậy chia cho $a$ được thay bằng nhân với $a^{-1}$." |
| Hô hào "Hãy coi, hình dung, tưởng tượng, tin" | "Hãy coi đề thi như một buổi đi chợ có giới hạn tiền…" | "Làm subtask dễ trước, …". "Hãy" trong lời dặn thao tác ("Hãy dùng `1LL * a * b % MOD`") giữ, hoặc đổi thành câu không chủ ngữ |
| Khẩu hiệu | "Câu thần chú: **0/1 chạy ngược, không giới hạn chạy xuôi**." | "Cần nhớ: bản 0/1 cho $c$ chạy ngược, bản không giới hạn cho $c$ chạy xuôi." |
| Đậm tràn lan | steps knapsack: "**0/1**: … chạy **ngược** … giá trị **chưa có** vật này" | bỏ cả đậm nhãn, vì mục "Khởi tạo…" không có nhãn: "Bản 0/1: với từng vật, cho $c$ chạy ngược…" |
| "Đây là, chính là" thay chủ ngữ | "Đây là bước chuẩn bị cho mảng đếm, cây Fenwick…" | "Nén tọa độ là bước chuẩn bị để dùng mảng đếm, cây Fenwick…" |
| Tiếng Anh trong công thức | "`min over j < i of`" | `\min_{j < i}` trong block |
| Gọi người đọc là "bạn", so sánh đứng đầu | "Thay vì bật từng bóng đèn một, bạn gạt một cầu dao điều khiển cả dãy 64 bóng cùng lúc." | "Một phép tính trên số 64 bit xử lý 64 bit cùng lúc, nên `bitset` làm xong 64 phép tính trên `bool` trong một lần. Giống gạt một cầu dao bật cả dãy 64 bóng đèn thay vì bật từng bóng." |
| Nhấn rỗng, sáo | "rất", "cực kỳ", "hoàn toàn", "thực sự", "kinh điển", "chìa khóa" | bỏ, hoặc thay bằng số và lý do ("chạy rất nhanh" → "chạy dưới 0,1 giây" khi đã ước lượng được) |

- **Từ nhấn có nghĩa thì giữ.** "Chắc chắn" là kết luận của một lập luận thì giữ hoặc thay bằng "luôn" (dijkstra: "người nhận tin sớm nhất chắc chắn đã nhận bằng đường nhanh nhất"). "Rất lớn", "rất âm" chỉ lính canh thì đổi thành "đủ lớn" hoặc ghi giá trị ($-\infty$, `-1e18`). "Vô cùng" chỉ giá trị vô cực là hợp lệ. Chỉ bỏ khi từ đó là lời nhấn không mang thông tin.
- **Liệt kê.** Bộ ba mà mỗi mục đều mang thông tin thì giữ (convex-hull-trick: "Li Chao tree ngắn, khó sai và không cần điều kiện đơn điệu nên là lựa chọn an toàn khi thi."). Không thêm mục cho đủ ba kiểu "nhanh, gọn và hiệu quả".
- **Intuition.** 1 đến 3 câu, mỗi câu dưới 30 tiếng, câu đầu nêu cơ chế bằng lời. So sánh không đứng đầu trường `intuition`; câu sau được mở bằng "Giống" hoặc "… cũng vậy:". So sánh được giữ khi mỗi phần của hình ảnh ứng với một phần của thuật toán. Ví dụ (complexity, gốc "Như đi chợ: mua n món mà mỗi món đi một chuyến là O(n); …"): "Một vòng lặp qua $n$ phần tử làm khoảng $n$ phép tính, hai vòng lồng nhau làm khoảng $n^2$. Đi chợ cũng vậy: mỗi món đi một chuyến thì tốn $n$ chuyến, mỗi món lại so giá với mọi món khác thì tốn khoảng $n^2$ lần so." Hai chủ đề liền nhau trong một chuyên đề không dùng cùng khuôn mở đầu.
- **Khuôn lặp khi viết lại.** Viết lại nhiều chủ đề dễ sinh khuôn lặp ("Gọi … là", "tức là", "nên"). `--style` in bảng tần suất hai tiếng mở câu và các cụm 5 tiếng lặp ở từ 6 chủ đề trở lên; so bảng này trước và sau khi sửa, khuôn mở câu nào tăng quá gấp đôi thì viết lại cho đa dạng.

## 6. Thiết kế chữ và bố cục đọc

| Thành phần | Giá trị |
|---|---|
| Thân bài (`p`, `list`, `steps`, `callout`) | 16px (`--fs-base`), line-height 1.7 cho mọi khối, màu `--text-muted` |
| Cột chữ | mục tiêu 65 đến 75 ký tự mỗi dòng. `--topic-prose-w: 33rem` (528px, khoảng 72 ký tự với số đo 7,33px mỗi ký tự) áp cho `p`, `list`, `steps`, `callout`, `summary`, `intuition`, keyIdeas, pitfalls, block `math` và caption. Đo vượt 75 ký tự thì hạ xuống 31rem (496px) |
| Cột chính | `--topic-main-w: 39rem` (624px) là `max-width` của `.topic-overview__main`; bảng và khối code được rộng tới đây |
| Tiêu đề | tiêu đề phần 22px/600; `heading` section 18px (`--fs-md`)/600, màu `--text` |
| Khoảng cách | giữa section 32px (`--space-6`); heading → khối đầu 12px; giữa khối 16px; giữa mục list 8px; giữa mục steps 12px |
| `summary` | 14px, line-height 1.6, hiện đủ; ở 375px không đẩy thanh tab xuống quá một màn hình. Chữ 14px (`summary`, danh sách Tóm tắt nhanh) rộng `--topic-prose-w-sm: 28.5rem` (456px, khoảng 72 ký tự), không dùng chung 33rem của thân 16px |
| Bảng | bảng chữ 14px, line-height 1.55, tiêu đề cột 12px; bảng chạy tay 14px, `font-variant-numeric: tabular-nums`, ô đệm 6px 8px, căn giữa |
| Callout; code nội dòng | callout viền trái 3px, đệm 12px 16px, tiêu đề 13px/600; code nội dòng là ô viền, 0.88em mono, chỉ cho code thật |
| KaTeX nội dòng | `.katex { font-size: 1.13em; color: inherit }`; trong bảng, pill, `summary` kế thừa em của chỗ chứa |
| Block `math` | `.topic-math`: căn giữa trong cột chữ, đệm 8px trên dưới, cách khối kề 16px; `overflow-x: auto; overflow-y: hidden; max-width: 100%`; `tabIndex=0`, `role="region"`, `aria-label` = caption hoặc "Công thức" |
| Caption | 14px, `--text-faint`, căn giữa, cách công thức 4px |
| Gói KaTeX | chỉ woff2 tự phục vụ, `font-display: swap`; output `htmlAndMathml`; nạp `katex/contrib/copy-tex` |

**Số đo làm căn cứ** (trang knapsack, font thân Segoe UI 16px). Chiều cao chữ "x" (đơn vị `1ex` trình duyệt tính trên trang): chữ thân 8,00px; KaTeX_Main ở 1.13em 7,99px; KaTeX_Math 7,96px; ở 1.21em là 8,55px. Vì vậy chốt 1.13em, không để khoảng. Dòng có $a^{p-2}$, $10^{-18}$, $\binom{n}{k}$ nội dòng, $\lfloor p/i \rfloor$ cao 27,2px, bằng dòng thường. Trên Android (Roboto, x-height 0,528em) công thức thấp hơn chữ thân khoảng 5%, chấp nhận. **Cách đo số ký tự mỗi dòng:** tạo Range cho từng ký tự của một đoạn `p` dài, gộp các rect vào một dòng khi đáy lệch nhau ≤ 8px (không gộp theo `top`, vì ô code và `.katex` lệch top), bỏ dòng cuối. Ở 375px: `scrollWidth` = 375; block `math` và bảng cuộn trong khung.

## 7. Danh sách kiểm

**A. Người viết nội dung (mỗi file):**

1. `node scripts/check-math.mjs <file> --snapshot <code-snapshot.json> --style`: 0 lỗi, 0 cảnh báo công thức. Về 0: `—`, `–` (trừ ô trống bảng và `complexity` bằng `—`), "không chỉ", "đóng vai trò", "Điều quan trọng", "then chốt", "mấu chốt", "thần chú", "chìa khóa", "bạn" (ngoài người trong đề), "em" ngoài cpp-basics/algo-basics, chuỗi có hơn 1 cụm đậm, `**` lẻ, cụm đậm chỉ gồm công thức. Theo dõi số lần xuất hiện trước và sau khi sửa của "thay vì", "chính là", "chắc chắn", "Đây là", "kinh điển", "Hãy", "rất", "cực kỳ", dấu ngoặc kép.
2. Tự soát escape theo bảng ở mục 1: `\\\\` trong `cases`/`aligned`/`pmatrix`; `\\{`, `\\,`, `\\$`, `\\_`, `\\ne`, `\\begin`, `\\bigl`; không template literal cho văn bản có `$`.
3. Chỉ áp cho trường được dùng `$`. Trên văn bản đã bỏ `` `…` `` và `$…$`, các mẫu sau không khớp: (a) chữ cái đơn `/(?<![\p{L}\p{N}_])[A-Za-z](?![\p{L}\p{N}_])/gu`, trừ danh sách trắng ở 7C(g); (b) `^`, `*` giữa hai toán hạng, `log`, `n!`, `min`/`max` theo sau là `(` hoặc toán hạng, `gcd`, `mod`; (c) toán tử C++ trần `|=`, `<<`, `>>`, `==`, `!=`, `++`, `+=`; (d) ngoài cpp-basics, chữ cái đơn trong backtick không có nháy (`` `a` ``), bỏ qua bảng và câu đối chiếu tên với code, mô phỏng; (e) `≤ ≥ ≠ ≡ × · ² √ ≈ −`; (f) số từ năm chữ số, kể cả dạng "100 000", "1.000.000".
4. Bên trong `$…$` chỉ có ASCII, không tab hay xuống dòng, không `\leq \geq \neq`, không `\text`, không `$dp[`, không tên hằng từ hai chữ, không `\mathit{pi|phi|mu}`. Tên nhiều chữ có `\mathit{}` (ngoặc vuông) hoặc `\operatorname{}` (ngoặc tròn); hai chữ cái liền nhau cách một dấu cách (`2n W`); `\bmod` có ngoặc đúng luật; dấu phẩy đối số đúng luật `,\ `.
5. Trường thuần không có `$`, backtick; viết theo 3C. `summary`, `intuition`, `complexity` theo 3E.
6. Code hay toán theo ba luật mục 2 và luật dấu `=`; một tên một kiểu trong khối; không có "ký hiệu = lời"; chỉ số dưới chỉ ở `summaryVi` và dãy toán thuần.
7. Ký hiệu đúng bảng mục 3; biến đồ thị, lưới theo luật đồ thị ở mục 2; ký hiệu mới có câu giải thích lần đầu (3D).
8. Block `math` khi đủ điều kiện 3A; nội dòng và mỗi dòng của block ≤ 36 ký tự hiển thị; không đánh số, không chấm cuối, không chữ trong công thức.
9. Thuật ngữ, tên phép toán trong câu, xưng hô, chính tả (hai regex mục 4), ngoặc kép, dấu chấm cuối mục danh sách.
10. Khi sửa nội dung có sẵn, so trước và sau theo 7C(h); đọc từng dòng báo số hay $O(\cdot)$ mất hoặc mới, và từng chỗ `^` đổi thành `\oplus` hay lũy thừa. Câu vượt ngưỡng bắt buộc (30 hoặc 40 tiếng theo mức): 0; câu cảnh báo và đoạn trên 4 câu: đã xem từng chỗ; bảng đúng loại và đúng số cột.
11. Không sửa `code[].source` và hằng `code` của mô phỏng.

**B. Kiểm bằng ảnh chụp.** Độ phủ: mọi chủ đề ở 1366 với cả ba tab Tổng quan, Bài tập, Code mẫu; thêm 375 cho chủ đề có block `math` hoặc bảng chạy tay. Ảnh chụp gồm màn hình đầu trang VÀ ảnh cuộn tới, zoom vào từng block `math`, từng bảng chạy tay, một đoạn có công thức nội dòng của mỗi section.

1. Trước khi chụp, quét DOM tự động mọi đường dẫn chủ đề, mỗi tab: số `.katex-error`; nút văn bản ngoài `code`, `pre`, `.katex` còn `$`, `\` hoặc `**`; `scrollWidth`; ở 375 liệt kê mọi `.topic-math` có `scrollWidth > clientWidth` và mọi `.katex` nội dòng rộng hơn khối chứa.
2. Công thức dựng KaTeX, không thấy `$`, `\`, `^` trần. Zoom: x-height KaTeX bằng chữ thân; dòng có công thức không cao hơn dòng thường quá 4px (`getBoundingClientRect` của `p`). Không còn ô code một chữ cái (trừ bảng đối chiếu), không còn công thức nằm trong ô code.
3. Block `math` căn giữa, cách 16px, `aligned` hiện đủ các dòng; block còn cuộn ở 375 phải có lý do. Bảng chữ và bảng chạy tay không cuộn ở 1366px; bảng chạy tay được cuộn ở 375px. Cột chữ 65 đến 75 ký tự mỗi dòng theo cách đo mục 6.
4. `summary` hiện đủ ở 1366 và 375, không còn tooltip; pill độ phức tạp không còn font mono cho chữ Việt.
5. Trang lộ trình: tiêu đề, goal không có `$`. Mở tab Mô phỏng của mọi chủ đề có mô phỏng, bấm tới bước cuối. Console không có lỗi.

**C. Những gì checker kiểm:**

- (a) Xóa `\begin{…}`, `\end{…}` cùng tên môi trường, `\[A-Za-z]+`, nội dung của `\mathit{}`, `\operatorname{}`, `\pmod{}`; còn dãy `[A-Za-z]{2,}` thì LỖI. LỖI khi có `\text`, `\mathrm`, `\textrm`, `\mbox`, `\leq`, `\geq`, `\neq`, `\mathit{pi|phi|mu}`. `\bmod`: quét sang trái và sang phải ở cùng mức ngoặc tới `=`, `\equiv`, dấu phẩy, ngoặc bao ngoài hoặc hết chuỗi; gặp `+`, `-`, `\cdot` thì LỖI. (b) tex chứa U+0009 hoặc U+000A là LỖI.
- (c) Quét nguồn thô. TS ngoài `source:`: dãy `\` độ dài lẻ là LỖI, trừ khi đứng trước dấu nháy cùng loại với dấu mở chuỗi. `roadmap.json`, `problems.json`: mọi escape khác `\"` và `\\` là LỖI.
- (d) `\begin{cases|aligned|pmatrix}` không có `\\` thì LỖI. (e) tex có ký tự ngoài ASCII thì LỖI. (f) Trường thuần có `$` hoặc backtick thì LỖI; `summary`, `intuition`, `complexity` sai 3E thì LỖI.
- (g) `--style` gồm: 7A.1, 7A.3, hai regex chính tả, đếm câu và đoạn theo mục 4 (ngưỡng theo `level` và `stage`), đếm ký tự hiển thị theo 3B (nội dòng trong `p` vượt 36 là LỖI, nơi khác và mỗi dòng của block là cảnh báo), luật một tên một kiểu, danh sách ngoặc kép, bảng tần suất mở câu; quét cả `src/visualizer/algorithms`, `subjects.ts`. Danh sách trắng của 7A.3(a) là một mảng regex trong checker, sửa ở đó chứ không tự hiểu: `C\+\+`; `y (hệt|như|nguyên)`; `(bài|câu|subtask|cách|bước|loại|nhóm|đội|điểm|đỉnh|tập) [A-Z]` khi đó là nhãn của đề; `hàm Z`, `Z-function`, `thuật toán Z`, `A\*`.
- (h) So trước và sau khi sửa hàng loạt: so theo túi (multiset) của từng chủ đề và từng nhóm trường (sections, explain, meta, từng bài tập), không theo đường dẫn. Chuẩn hóa trước khi so: bỏ `\,`, `{,}` → `.`, `1e9` = `10^9` = `10^{9}`, tính giá trị `a \cdot 10^b`, `²` = `^2`, "một".."mười" = 1..10, bỏ `\mathit{}` và dấu cách trong `O(…)`, ánh xạ biến theo luật đồ thị, đưa chính tả về kiểu chuẩn. Báo số và $O(\cdot)$ bị mất VÀ mới xuất hiện; liệt kê riêng mọi `^` cũ đổi thành `\oplus` hay lũy thừa. Không đổi cấu trúc: id, stage, order, prerequisites, difficulty, level, references, url, verified, `source`, `title` bài tập, tone của callout, số hàng và số cột của bảng. Riêng bốn bảng chuyển vị (mục 4): so theo túi ô và kiểm hàng × cột đổi chỗ.
- (i) Mô phỏng: khi sửa, số bước, số dòng được tô ở mỗi bước, mọi trường không phải văn bản mô tả và hằng `code` phải trùng khít với trước khi sửa; chỉ được đổi chuỗi mô tả bước, tiêu đề và tên cấu trúc. Lý do: hàng trăm lời gọi `L(needle)` ném lỗi lúc chạy nếu chuỗi code bị đổi, mà tsc và vite build không bắt được.

**D. Trước khi gửi thay đổi.** Chạy checker trên các file đã sửa; chạy `npm run build` và `npm run validate:content` tuần tự, mỗi lúc một tiến trình, vì cổng này dựng toàn repo và ghi chung thư mục `dist`. Người viết không tự duyệt thay đổi của mình.

## 8. Quy tắc tổng hợp và bổ sung

### 1. Biến một chữ cái viết toán

Biến một chữ viết `$n$`, kể cả "mảng $a$". Tên nhiều chữ giữ đúng tên trong code, đặt trong `\mathit{}`; tên nêu để đối chiếu với code hay mô phỏng giữ code; cpp-basics được miễn.

### 2. Ngoặc vuông và chỉ số dưới

Ngoặc vuông ở topics, `explain`, roadmap.json và `hintVi`; chỉ số dưới chỉ ở `summaryVi` và dãy toán thuần. `hintVi` theo luật của topics, vì gợi ý thường là lời giải viết theo mảng của chương trình. Không trộn $a_i$ với $\mathit{dp}[i]$ trong cùng một trường.

### 3. Ranh giới code và toán

Ba luật có thứ tự ở mục 2. Dấu `=` xét bằng câu hỏi "chương trình làm gì" hay "đại lượng bằng bao nhiêu", không xét theo động từ. Lời gọi hàm chỉ là code khi câu nói về việc gọi hay cài hàm; trong đẳng thức thì dùng `\operatorname`. Luật khối thắng luật section.

### 4. Quy ước nhỏ

Đoạn con $a[l..r]$; AND, OR giữ code, XOR viết `\oplus`, chia hết viết `\mid`; tên có `_` viết `\mathit{max\_len}`; tổ hợp $\binom{n}{k}$, lần đầu ghi "SGK viết $C_n^k$"; biến trước ngoặc viết liền $c(c-1)/2$; dấu phẩy `,\ ` theo tiêu chí toán tử hai ngôi ngoài ngoặc; `\bmod` có ngoặc ở cả hai vế; mảng chữ Hy Lạp viết $\pi[i]$, không viết $\pi(i)$; $N$ một chữ là biến hợp lệ, chỉ cấm tên hằng từ hai chữ.

### 5. Một module tách token duy nhất

`src/content/inline-tokens.ts` tách token cho cả giao diện (`InlineText`) và checker. Lượt 1 quét trái sang phải, khớp bên trái nhất giữa `` `…` ``, `$…$`, `\$` thành token code, toán, ký tự `$`. Lượt 2 ghép cặp `**` trên dãy token; cụm đậm được bao token code và token toán. Ca phải đúng: `\$5`; `$a$, $b$`; `$` trong backtick; `\$` trong backtick (hiện cả dấu `\`); `` `**` `` và `` `***` `` trong backtick; `**toán tử `<`**`; `**Mỗi vật có $k$ cái**:`. `**$x$**` và `**` lẻ là LỖI; `$` lẻ không đóng hiện nguyên văn và là LỖI.

### 6. Chính tả

Dấu thanh theo kiểu đa số "hóa, tọa, xóa", giữ ký, kỹ, lý; `code[].source` không sửa. Đổi chiều được bằng một regex.

### 7. Cỡ KaTeX

KaTeX nội dòng 1.13em, `color: inherit`, theo số đo x-height ở mục 6.

### 8. Hai độ rộng cột

Cột chữ 33rem (528px) cho văn bản, cột chính 39rem (624px) cho bảng và code; mép trái thẳng hàng, bảng và code được rộng hơn chữ như sách giáo trình.

### 9. Công thức và dấu gạch

Không đánh số công thức; không chữ nào trong công thức; bỏ `—`, `–` trong câu, giữ `—` ở ô trống bảng và `complexity` vì code dựa vào ký tự này.

### 10. Biến của đồ thị và lưới

$n$, $m$ khi code mẫu đặt đúng nghĩa, ngược lại giữ $V$, $E$ kèm câu giải thích; lưới và `N` theo biến của code (mục 2).

### 11. Ngưỡng công thức nội dòng

36 ký tự hiển thị, đếm bằng thuật toán sáu bước ở 3B; quét DOM là chốt cuối.

### 12. Không cắt `summary`

`summary` hiện đủ, không `line-clamp`, không `title=`. Không viết bộ chuyển TeX sang văn bản thuần.

### 13. Truy hồi hai dòng

Truy hồi dài dùng `aligned` hai dòng thay cho `cases`: ở cột 343px, `aligned` rộng 311px còn `cases` rộng 506px.

### 14. So trước và sau khi sửa

Sửa hàng loạt thì so theo túi sau chuẩn hóa (7C(h)) và giữ nguyên vết mô phỏng (7C(i)); chỉ bốn bảng chuyển vị ở mục 4 được đổi hàng × cột.

### 15. Độ dài câu và cổng build

Câu trên 30 tiếng bắt buộc tách ở mức `thcs` và chặng đầu; 40 ở mức khác. `npm run build` và `npm run validate:content` chạy tuần tự, mỗi lúc một tiến trình.

### 16. Hiển thị công thức, code và phạm vi checker

- `\binom` nội dòng được dùng (mục 3B chỉ cấm `\frac`, `\sum`, `\prod`, môi trường; dòng có $\binom{n}{k}$ cao 27,2px như dòng thường). Ở `summary`, `intuition`, `complexity` vẫn cấm theo 3E.
- `caption` của block `math` là **trường thuần** (đã có trong danh sách mục 2): nó còn là `aria-label` của khung công thức, có `$` thì trình đọc màn hình đọc nguyên "$n$". Viết "Nghịch đảo của mọi số từ 1 đến n".
- Công thức nội dòng ≤ 20 ký tự hiển thị không bao giờ gãy dòng; dài hơn thì KaTeX ngắt sau dấu quan hệ, phép toán hai ngôi. Ngoặc mở đứng sát trước và dấu câu, ngoặc đóng sát sau công thức luôn đi cùng dòng với công thức. Người viết không cần chèn ký tự đặc biệt.
- Mảnh công thức nội dòng không ngắt được (phần trong ngoặc giữ trọn một dòng) tối đa 30 ký tự cỡ thường, khoảng 282px, ký tự chỉ số tính 0,7, để vừa khung callout ở màn 375px; vượt thì checker cảnh báo.
- Code nội dòng và khối code tắt ligature (Cascadia Code từng hiện `!=` thành ≠, `<<` thành ≪).
- Bảng chạy tay nhận ra tự động: từ 4 cột và mọi ô ngoài cột đầu dài tối đa 4 ký tự hiển thị (bỏ `$`, `**`, lệnh TeX tính 1). Bảng chữ không cần đánh dấu gì.
- Khoảng cách giữa các mục `steps` 12px; vòng số căn giữa với dòng đầu 27,2px.
- Phần giải thích code (`explain`) cỡ 16px, dòng 1.7, dòng chữ giới hạn ở `--topic-prose-w` dù khung code rộng hết trang.
- Checker: khi nêu file `topics/<id>.ts` cùng `roadmap.json`/`problems.json`, phần meta và bài tập chỉ kiểm đúng các chủ đề đó. Từ "bạn" chỉ báo khi không đứng sau "các, hai, ba, bốn, năm, mấy, những, người, nhóm, mỗi, một, từng" và không kiểm ở `summaryVi`. Một chuỗi có hơn một cụm đậm là LỖI (ô bảng được miễn).
- Font KaTeX: chỉ phát hành woff2; `KaTeX_Size3` nhỏ hơn 4 KB nên được nhúng vào CSS. Không có file woff, ttf.

### 17. Không cắt chữ, ngắt code và bảng ở màn hẹp

- **Không cắt chữ ở bất kỳ đâu học sinh cần đọc.** Luật của `summary` (mục 12 ở trên) áp cho mọi trường: `stage.goal`, tên chủ đề trên thẻ lộ trình, `keyIdeas` (Tóm tắt nhanh hiện đủ mọi mục). Không `line-clamp`, không `title=` thay cho chữ bị cắt.
- **Code nội dòng ngắt ở đâu** (giao diện tự xử lý, người viết không cần làm gì): tối đa 24 ký tự thì không bao giờ gãy; dài hơn thì chỉ ngắt ở dấu cách sau dấu phẩy, dấu chấm phẩy hoặc dấu gán (`=`, `+=`…; không ngắt sau `==`, `!=`, `<=`, `>=`), mỗi mảnh tối đa 36 ký tự; có mảnh dài hơn thì cho gãy tự do. Ví dụ `dp[c] =` / `max(dp[c],` / `dp[c - w] + v)`. Ô gãy giữ viền ở cả hai mảnh.
- Code ≤ 24 ký tự có dấu cách sau dấu so sánh hay dấu gán (`dp[i][w] != dp[i - 1][w]`) vẫn một khối trong câu văn, nhưng trong ô bảng chữ ở màn ≤ 480px được xuống dòng sau dấu đó (`dp[i][w] !=` / `dp[i - 1][w]`). Code dài phải gãy thì từ đứng ngay trước nó đi cùng dòng với mảnh đầu, nên không còn mảnh như `inv[i] =` nằm một mình trên một dòng. Người viết vẫn nên đặt câu lệnh dài ở cuối câu, sau dấu hai chấm ("… được tính bằng câu lệnh: `…`."), để chỗ gãy không để lại dòng hụt giữa đoạn.
- **Bảng chạy tay ở màn ≤ 480px:** cột nhãn hàng tự xuống dòng để các cột số, kể cả cột đáp án cuối, vừa khung 342px.
- **Bảng chữ ở màn ≤ 480px:** đệm ngang ô 8px; cột cuối (cột lời giải thích) tối thiểu 10.5em (147px), các cột trước tối thiểu 5em (70px). Bảng vẫn rộng hơn khung thì cuộn ngang, và mép còn nội dung có dải sáng nhạt làm dấu hiệu cuộn (mọi bảng, cả bảng chạy tay). Vì vậy bảng chữ nên đặt cột nhiều chữ nhất ở cuối.
- **Ô bảng có đồng dư hay số dư:** ô không đứng riêng được thì ghi đủ ($8 \bmod 7 = 1$), không ghi $8 \equiv 1$ khi modulo chỉ nằm ở câu dẫn.
- **Ước lượng thời gian bằng số**, không viết "xong ngay", "chạy rất nhanh": $10^5$ phép tính là khoảng 1 mili giây (theo mốc $10^8$ phép tính mỗi giây). Thuật ngữ "theo modulo", không "dưới modulo".
- **Dấu cách quanh công thức:** sau dấu phẩy, dấu hai chấm luôn có dấu cách trước `$` (sai: `lại,$3 \cdot 5$`). Checker chưa bắt lỗi này; người viết tự soát bằng regex `/[,;:.]\$/` trên nguồn.
- **Câu chỉ vào một dòng của code mẫu thì trích đúng tên trong code mẫu** (ví dụ `inv[i] = (MOD - MOD / i) * inv[MOD % i] % MOD`) và nói rõ $p$ là hằng `MOD`; không trích bản đã đổi biến. Câu nói công thức tổng quát (`keyIdeas`) được viết theo biến của bài.
- **Suy luận nhiều bước:** không bỏ bước mà học sinh lớp 10 không tự thấy (ví dụ vế trái $p$ đồng dư 0 trước khi chuyển vế). Độ phức tạp nêu trong lý thuyết, `explain` và `complexity` phải khớp nhau.
- **Bài tập:** mọi `summaryVi` ghi ràng buộc chính của đề (đối chiếu đề gốc), vì học sinh cần nó để ước lượng độ phức tạp.
- **Từ "đối số"** không dùng ở chủ đề mức THCS và chặng đầu; nói "số thứ nhất trong $\max$".
- Checker không nhận `src/content/subjects.ts` làm đối số file; kiểm subjects.ts bằng `node scripts/check-math.mjs --style` không nêu file.
