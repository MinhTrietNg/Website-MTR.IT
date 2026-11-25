import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { subjects } from '@/content/subjects';
import { getOrderedTopics, getProblems, getRoadmap, getTopicMeta } from '@/content';
import { listVisualizationIds } from '@/visualizer/registry';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import Card from '@/components/ui/Card';
import HeroScene from '@/three/HeroScene';
import { useInView, usePrefersReducedMotion } from '@/three/sceneEnv';
import './HomePage.css';

const MAIN_SUBJECT = 'graph';

/* ---------- Dữ liệu minh hoạ cho khối xem trước mô phỏng ---------- */

const PREVIEW_CODE = [
  'queue<int> q; q.push(s);',
  'vis[s] = true;',
  'while (!q.empty()) {',
  '  int u = q.front(); q.pop();',
  '  for (int v : adj[u])',
  '    if (!vis[v]) {',
  '      vis[v] = true;',
  '      q.push(v);',
  '    }',
  '}',
];

type PNode = 'default' | 'frontier' | 'active' | 'done';
type PEdge = 'default' | 'tree' | 'rejected';

interface PreviewStep {
  lines: number[];
  text: string;
  queue: number[];
  nodes: Partial<Record<number, PNode>>;
  edges: Partial<Record<string, PEdge>>;
  u?: number;
  v?: number;
}

const P_NODES: Record<number, [number, number]> = {
  1: [14, 40],
  2: [40, 16],
  3: [40, 64],
  4: [68, 30],
  5: [68, 70],
  6: [90, 44],
};
const P_EDGES: [number, number][] = [
  [1, 2],
  [1, 3],
  [2, 4],
  [3, 4],
  [3, 5],
  [4, 6],
];

const PREVIEW_STEPS: PreviewStep[] = [
  {
    lines: [1, 2],
    text: 'Đưa đỉnh nguồn 1 vào hàng đợi và đánh dấu đã thăm.',
    queue: [1],
    nodes: { 1: 'frontier' },
    edges: {},
  },
  {
    lines: [4],
    text: 'Lấy u = 1 ra khỏi đầu hàng đợi.',
    queue: [],
    nodes: { 1: 'active' },
    edges: {},
    u: 1,
  },
  {
    lines: [7, 8],
    text: 'Đỉnh 2 chưa thăm: đánh dấu và đẩy vào hàng đợi.',
    queue: [2],
    nodes: { 1: 'active', 2: 'frontier' },
    edges: { '1-2': 'tree' },
    u: 1,
    v: 2,
  },
  {
    lines: [7, 8],
    text: 'Đỉnh 3 chưa thăm: đánh dấu và đẩy vào hàng đợi.',
    queue: [2, 3],
    nodes: { 1: 'active', 2: 'frontier', 3: 'frontier' },
    edges: { '1-2': 'tree', '1-3': 'tree' },
    u: 1,
    v: 3,
  },
  {
    lines: [4],
    text: 'Xong đỉnh 1. Lấy u = 2 ra khỏi hàng đợi.',
    queue: [3],
    nodes: { 1: 'done', 2: 'active', 3: 'frontier' },
    edges: { '1-2': 'tree', '1-3': 'tree' },
    u: 2,
  },
  {
    lines: [7, 8],
    text: 'Đỉnh 4 chưa thăm: đánh dấu, khoảng cách d[4] = 2.',
    queue: [3, 4],
    nodes: { 1: 'done', 2: 'active', 3: 'frontier', 4: 'frontier' },
    edges: { '1-2': 'tree', '1-3': 'tree', '2-4': 'tree' },
    u: 2,
    v: 4,
  },
  {
    lines: [4],
    text: 'Lấy u = 3 ra khỏi hàng đợi.',
    queue: [4],
    nodes: { 1: 'done', 2: 'done', 3: 'active', 4: 'frontier' },
    edges: { '1-2': 'tree', '1-3': 'tree', '2-4': 'tree' },
    u: 3,
  },
  {
    lines: [6],
    text: 'Đỉnh 4 đã thăm rồi: bỏ qua cạnh (3, 4).',
    queue: [4],
    nodes: { 1: 'done', 2: 'done', 3: 'active', 4: 'frontier' },
    edges: { '1-2': 'tree', '1-3': 'tree', '2-4': 'tree', '3-4': 'rejected' },
    u: 3,
    v: 4,
  },
  {
    lines: [7, 8],
    text: 'Đỉnh 5 chưa thăm: đánh dấu và đẩy vào hàng đợi.',
    queue: [4, 5],
    nodes: { 1: 'done', 2: 'done', 3: 'active', 4: 'frontier', 5: 'frontier' },
    edges: {
      '1-2': 'tree',
      '1-3': 'tree',
      '2-4': 'tree',
      '3-4': 'rejected',
      '3-5': 'tree',
    },
    u: 3,
    v: 5,
  },
  {
    lines: [4, 7, 8],
    text: 'u = 4: đỉnh 6 chưa thăm, đẩy vào hàng đợi. Sóng lan tới lớp 3.',
    queue: [5, 6],
    nodes: {
      1: 'done',
      2: 'done',
      3: 'done',
      4: 'active',
      5: 'frontier',
      6: 'frontier',
    },
    edges: {
      '1-2': 'tree',
      '1-3': 'tree',
      '2-4': 'tree',
      '3-4': 'rejected',
      '3-5': 'tree',
      '4-6': 'tree',
    },
    u: 4,
    v: 6,
  },
  {
    lines: [3, 10],
    text: 'Hàng đợi rỗng: BFS kết thúc, mọi đỉnh đã có khoảng cách ngắn nhất.',
    queue: [],
    nodes: { 1: 'done', 2: 'done', 3: 'done', 4: 'done', 5: 'done', 6: 'done' },
    edges: {
      '1-2': 'tree',
      '1-3': 'tree',
      '2-4': 'tree',
      '3-4': 'rejected',
      '3-5': 'tree',
      '4-6': 'tree',
    },
  },
];

const STEPS_HOW = [
  {
    title: 'Lộ trình',
    text: 'Các chủ đề xếp theo thứ tự phụ thuộc, biết rõ cần học gì trước.',
  },
  {
    title: 'Lý thuyết trực quan',
    text: 'Ý tưởng cốt lõi, độ phức tạp và lỗi hay gặp, trình bày ngắn gọn.',
  },
  {
    title: 'Mô phỏng code từng bước',
    text: 'Mã C++ chạy từng dòng, đồ thị và cấu trúc dữ liệu đổi trạng thái theo.',
  },
  {
    title: 'Luyện bài',
    text: 'Bài tập chọn lọc theo chủ đề, có tóm tắt đề và gợi ý tiếng Việt.',
  },
];

/* ---------- Thành phần con ---------- */

function ArrowIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path
        d="M3 8h9.5M8.5 4l4 4-4 4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CodePreview() {
  const reduced = usePrefersReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const inView = useInView(rootRef);
  const [index, setIndex] = useState(0);
  const [auto, setAuto] = useState(true);
  const step = PREVIEW_STEPS[index];
  const last = PREVIEW_STEPS.length - 1;

  useEffect(() => {
    if (!auto || reduced || !inView) return;
    const id = window.setTimeout(
      () => setIndex((i) => (i >= last ? 0 : i + 1)),
      index === last ? 2600 : 1500,
    );
    return () => window.clearTimeout(id);
  }, [auto, reduced, inView, index, last]);

  const go = (delta: number) => {
    setAuto(false);
    setIndex((i) => Math.min(Math.max(i + delta, 0), last));
  };

  const bfsMeta = getTopicMeta(MAIN_SUBJECT, 'bfs');
  const target = bfsMeta ? `/hoc/${MAIN_SUBJECT}/bfs` : `/hoc/${MAIN_SUBJECT}`;

  return (
    <div ref={rootRef} className="home-sim">
      <div className="home-sim-head">
        <div className="home-sim-dots" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <span className="home-sim-file">bfs.cpp</span>
        <span className="home-sim-counter">
          Bước {index + 1} / {PREVIEW_STEPS.length}
        </span>
      </div>

      <div className="home-sim-body">
        <pre className="home-sim-code" aria-label="Mã C++ của BFS">
          {PREVIEW_CODE.map((line, i) => {
            const n = i + 1;
            const on = step.lines.includes(n);
            return (
              <span key={n} className={on ? 'home-sim-line is-on' : 'home-sim-line'}>
                <span className="home-sim-ln">{n}</span>
                <code>{line}</code>
              </span>
            );
          })}
        </pre>

        <div className="home-sim-viz">
          <svg className="home-sim-graph" viewBox="0 0 104 84" role="img"
            aria-label="Đồ thị minh hoạ trạng thái BFS">
            {P_EDGES.map(([a, b]) => {
              const key = `${a}-${b}`;
              const st = step.edges[key] ?? 'default';
              const [x1, y1] = P_NODES[a];
              const [x2, y2] = P_NODES[b];
              return (
                <line key={key} x1={x1} y1={y1} x2={x2} y2={y2}
                  className={`home-sim-edge is-${st}`} />
              );
            })}
            {Object.entries(P_NODES).map(([id, [x, y]]) => {
              const st = step.nodes[Number(id)] ?? 'default';
              return (
                <g key={id} transform={`translate(${x} ${y})`}
                  className={`home-sim-node is-${st}`}>
                  <circle r={6.5} />
                  <text dy="0.35em">{id}</text>
                </g>
              );
            })}
          </svg>

          <div className="home-sim-state">
            <div className="home-sim-queue">
              <span className="home-sim-label">queue</span>
              <ol className="home-sim-cells">
                {step.queue.length === 0 ? (
                  <li className="home-sim-cell is-empty">rỗng</li>
                ) : (
                  step.queue.map((q) => (
                    <li key={q} className="home-sim-cell">
                      {q}
                    </li>
                  ))
                )}
              </ol>
            </div>
            <dl className="home-sim-vars">
              <div>
                <dt>u</dt>
                <dd>{step.u ?? '–'}</dd>
              </div>
              <div>
                <dt>v</dt>
                <dd>{step.v ?? '–'}</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>

      <div className="home-sim-foot">
        <p className="home-sim-desc" aria-live="polite">
          {step.text}
        </p>
        <div className="home-sim-actions">
          <Button variant="secondary" size="sm" onClick={() => go(-1)}
            disabled={index === 0} aria-label="Bước trước">
            Trước
          </Button>
          <Button variant="secondary" size="sm" onClick={() => go(1)}
            disabled={index === last} aria-label="Bước sau">
            Sau
          </Button>
          <Button to={target} variant="ghost" size="sm">
            Mở mô phỏng đầy đủ
            <ArrowIcon />
          </Button>
        </div>
      </div>
    </div>
  );
}

/* ---------- Trang chủ ---------- */

export default function HomePage() {
  const roadmap = getRoadmap(MAIN_SUBJECT);
  const firstTopic = getOrderedTopics(MAIN_SUBJECT)[0];
  const stats = [
    { value: roadmap.topics.length, label: 'chủ đề đồ thị', hint: 'theo lộ trình' },
    { value: roadmap.stages.length, label: 'chặng học', hint: 'từ nền tảng tới nâng cao' },
    {
      value: listVisualizationIds().length,
      label: 'mô phỏng code',
      hint: 'chạy từng bước',
    },
    {
      value: getProblems(MAIN_SUBJECT).length,
      label: 'bài tập chọn lọc',
      hint: 'kèm gợi ý',
    },
  ];

  const scrollToHow = () => {
    document.getElementById('cach-hoc')?.scrollIntoView({ block: 'start' });
  };

  return (
    <div className="home">
      {/* Hero */}
      <section className="home-hero" aria-labelledby="home-title">
        <div className="home-hero-grid-bg" aria-hidden="true" />
        <div className="container home-hero-inner">
          <div className="home-hero-copy">
            <p className="home-eyebrow">Luyện thi HSG Tin học · THPT</p>
            <h1 id="home-title" className="home-title">
              MTR<span className="home-title-dot">.</span>IT
            </h1>
            <p className="home-tagline">
              Học thuật toán bằng cách <em>nhìn</em> code chạy.
            </p>
            <p className="home-lead">
              Lộ trình rõ ràng, lý thuyết ngắn gọn và mô phỏng C++ từng bước: thấy
              hàng đợi đổi ra sao, đỉnh nào được thăm, vì sao thuật toán đúng.
            </p>
            <div className="home-cta">
              <Button to={`/hoc/${MAIN_SUBJECT}`} size="lg">
                Bắt đầu với Lý thuyết đồ thị
                <ArrowIcon />
              </Button>
              <Button variant="secondary" size="lg" onClick={scrollToHow}>
                Xem cách học
              </Button>
            </div>
          </div>

          <div className="home-hero-visual">
            <HeroScene />
            <span className="home-hero-chip home-hero-chip--tl">bfs(s)</span>
            <span className="home-hero-chip home-hero-chip--br">
              <i className="home-chip-dot is-active" />
              lớp 0
              <i className="home-chip-sep" />
              <i className="home-chip-dot is-visited" />
              lớp 1, 2, 3 …
            </span>
          </div>
        </div>
      </section>

      {/* Số liệu */}
      <section className="container home-section home-stats-wrap" aria-label="Số liệu">
        <ul className="home-stats">
          {stats.map((s) => (
            <li key={s.label} className="home-stat">
              <span className="home-stat-value">{s.value}</span>
              <span className="home-stat-label">{s.label}</span>
              <span className="home-stat-hint">{s.hint}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Học thế nào */}
      <section id="cach-hoc" className="container home-section"
        aria-labelledby="home-how-title">
        <header className="home-section-head">
          <p className="home-eyebrow">Quy trình</p>
          <h2 id="home-how-title" className="home-h2">Học thế nào</h2>
          <p className="home-section-lead">
            Mỗi chủ đề đi qua bốn bước, từ biết mình ở đâu tới tự tay giải bài.
          </p>
        </header>
        <ol className="home-how">
          {STEPS_HOW.map((s, i) => (
            <li key={s.title} className="home-how-step">
              <span className="home-how-index">{String(i + 1).padStart(2, '0')}</span>
              <h3 className="home-h3">{s.title}</h3>
              <p className="home-how-text">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Chuyên đề */}
      <section className="container home-section" aria-labelledby="home-subjects-title">
        <header className="home-section-head">
          <p className="home-eyebrow">Chuyên đề</p>
          <h2 id="home-subjects-title" className="home-h2">Chọn chuyên đề</h2>
          <p className="home-section-lead">
            Bắt đầu với đồ thị; các chuyên đề khác đang được biên soạn.
          </p>
        </header>
        <ul className="home-subjects">
          {subjects.map((s) => {
            const available = s.status === 'available';
            const topicCount = getRoadmap(s.id).topics.length;
            return (
              <li key={s.id} className="home-subject-item">
                <Card
                  to={available ? `/hoc/${s.id}` : undefined}
                  disabled={!available}
                  className="home-subject"
                >
                  <div className="home-subject-top">
                    <span className="home-subject-glyph" aria-hidden="true">
                      {s.glyph}
                    </span>
                    {available ? (
                      <Badge tone="accent">Đang mở</Badge>
                    ) : (
                      <Badge tone="neutral">Sắp ra mắt</Badge>
                    )}
                  </div>
                  <h3 className="home-h3">{s.title}</h3>
                  <p className="home-subject-tagline">{s.tagline}</p>
                  <p className="home-subject-desc">{s.description}</p>
                  <div className="home-subject-foot">
                    {available ? (
                      <>
                        <span className="home-subject-meta">{topicCount} chủ đề</span>
                        <span className="home-subject-go">
                          Vào học
                          <ArrowIcon />
                        </span>
                      </>
                    ) : (
                      <span className="home-subject-meta">Đang biên soạn</span>
                    )}
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Xem trước mô phỏng */}
      <section className="container home-section" aria-labelledby="home-sim-title">
        <div className="home-sim-layout">
          <header className="home-section-head home-sim-intro">
            <p className="home-eyebrow">Mô phỏng code</p>
            <h2 id="home-sim-title" className="home-h2">
              Từng dòng code, từng thay đổi trạng thái
            </h2>
            <p className="home-section-lead">
              Dòng đang chạy được tô sáng; đồ thị, hàng đợi và biến cập nhật ngay
              bên cạnh. Tua tới, tua lui để hiểu vì sao thuật toán đúng.
            </p>
            <ul className="home-sim-points">
              <li>Mã C++ đầy đủ, biên dịch được</li>
              <li>Giải thích tiếng Việt cho từng bước</li>
              <li>Hàng đợi, ngăn xếp, mảng hiển thị trực tiếp</li>
            </ul>
          </header>
          <CodePreview />
        </div>
      </section>

      {/* Lời kêu gọi cuối */}
      <section className="container home-section">
        <div className="home-final">
          <div>
            <h2 className="home-h2">Sẵn sàng bắt đầu?</h2>
            {firstTopic && (
              <p className="home-section-lead">
                Chủ đề đầu tiên: {firstTopic.title}, khoảng{' '}
                {firstTopic.estimatedHours} giờ.
              </p>
            )}
          </div>
          <Link to={`/hoc/${MAIN_SUBJECT}`} className="home-final-link">
            Mở lộ trình Lý thuyết đồ thị
            <ArrowIcon />
          </Link>
        </div>
      </section>
    </div>
  );
}
