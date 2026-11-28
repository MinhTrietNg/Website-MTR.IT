import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { subjects } from '@/content/subjects';
import { getRoadmap, getTopicMeta } from '@/content';
import { hasVisualization } from '@/visualizer/registry';
import Button from '@/components/ui/Button';
import TrackRoadmap from '@/components/home/TrackRoadmap';
import HeroScene from '@/three/HeroScene';
import { useInView, usePrefersReducedMotion } from '@/three/sceneEnv';
import { ROADMAP_ANCHOR, scrollToId, useGoToRoadmap, type ScrollState } from '@/lib/navigation';
import { useResumeTarget } from '@/lib/resume';
import { firstStart, orderedSubjects } from '@/lib/taxonomy';
import './HomePage.css';

/** Chuyên đề chứa chủ đề BFS (khối xem trước dẫn tới đó), tìm theo dữ liệu. */
function findTopicHref(topicId: string): string | undefined {
  const s = subjects.find((x) => getTopicMeta(x.id, topicId));
  return s ? `/hoc/${s.id}/${topicId}?tab=mo-phong` : undefined;
}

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
    text: 'Đỉnh 4 chưa thăm: đánh dấu và đẩy vào hàng đợi. Đỉnh 4 thuộc lớp 2.',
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
    text: 'u = 4: đỉnh 6 chưa thăm, đánh dấu và đẩy vào hàng đợi. Đỉnh 6 thuộc lớp 3.',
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

  const target = findTopicHref('bfs');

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
          Bước {index + 1}/{PREVIEW_STEPS.length}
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
          {target && (
            <Button to={target} variant="ghost" size="sm">
              Mở mô phỏng đầy đủ
              <ArrowIcon />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------- Trang chủ ---------- */

export default function HomePage() {
  const location = useLocation();
  const navigate = useNavigate();
  const goToRoadmap = useGoToRoadmap();
  const start = useMemo(() => firstStart(), []);

  // Số liệu thật trên mọi chuyên đề đang mở.
  const stats = useMemo(() => {
    const open = orderedSubjects().filter((o) => o.open);
    let topics = 0;
    let sims = 0;
    for (const o of open) {
      const list = getRoadmap(o.subject.id).topics;
      topics += list.length;
      sims += list.filter((t) => hasVisualization(t.id)).length;
    }
    // Ghi số có mô phỏng trên tổng số chủ đề để không hiểu nhầm là bài nào cũng có.
    return [
      { value: open.length, label: 'chuyên đề đang mở' },
      { value: topics, label: 'chủ đề' },
      { value: sims, label: `trên ${topics} chủ đề có mô phỏng code` },
    ].filter((s) => s.value > 0);
  }, []);

  // Đến từ trang khác qua nút "Lộ trình": cuộn tới khối lộ trình rồi xoá state.
  useEffect(() => {
    const target = (location.state as ScrollState | null)?.scrollTo;
    if (!target) return;
    const id = window.requestAnimationFrame(() => {
      scrollToId(target);
      navigate('.', { replace: true, state: null });
    });
    return () => window.cancelAnimationFrame(id);
  }, [location.state, navigate]);

  const primary = start
    ? {
        to: `/hoc/${start.subject.id}/${start.topic.id}`,
        label: start.isVeryFirst ? 'Bắt đầu từ số 0' : `Bắt đầu: ${start.subject.title}`,
      }
    : null;
  const target = useResumeTarget();
  const resume =
    target?.kind === 'resume' ? { to: target.href, label: `Học tiếp: ${target.title}` } : null;
  const showResume = resume && resume.to !== primary?.to;

  return (
    <div className="home">
      {/* Hero */}
      <section className="home-hero" aria-labelledby="home-title">
        <div className="home-hero-grid-bg" aria-hidden="true" />
        <div className="container home-hero-inner">
          <div className="home-hero-copy">
            <p className="home-eyebrow">Từ con số 0 tới kỳ thi Quốc gia</p>
            <h1 id="home-title" className="home-title">
              Học lập trình thi đấu bằng cách <em>nhìn</em> code chạy
            </h1>
            <p className="home-lead">
              Một lộ trình liền mạch từ C++ cơ bản tới các chủ đề của kỳ thi{' '}
              <abbr title="Kỳ thi chọn học sinh giỏi Quốc gia môn Tin học">VOI</abbr>: lý thuyết
              ngắn gọn, mô phỏng C++ từng bước và bài tập chọn lọc.
            </p>
            <div className="home-cta">
              {primary ? (
                <Button to={primary.to} size="lg">
                  {primary.label}
                  <ArrowIcon />
                </Button>
              ) : (
                <Button size="lg" onClick={goToRoadmap}>
                  Xem lộ trình
                  <ArrowIcon />
                </Button>
              )}
              {showResume && resume ? (
                <Button to={resume.to} variant="secondary" size="lg">
                  <span className="home-cta-text">{resume.label}</span>
                </Button>
              ) : (
                primary && (
                  <Button variant="secondary" size="lg" onClick={goToRoadmap}>
                    Xem lộ trình
                  </Button>
                )
              )}
            </div>
            {stats.length > 0 && (
              <ul className="home-facts" aria-label="Số liệu">
                {stats.map((s) => (
                  <li key={s.label}>
                    <strong>{s.value}</strong> {s.label}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <figure className="home-hero-figure">
            <div className="home-hero-visual">
              <HeroScene />
            </div>
            <figcaption className="home-hero-caption">
              <span className="home-chip-dot is-active" aria-hidden="true" />
              lớp 0
              <span className="home-chip-dot is-visited" aria-hidden="true" />
              lớp 1, 2, 3: BFS lan dần từ đỉnh nguồn
            </figcaption>
          </figure>
        </div>
      </section>

      {/* Lộ trình tổng */}
      <section
        id={ROADMAP_ANCHOR}
        className="container home-section home-roadmap"
        aria-labelledby="home-roadmap-title"
        tabIndex={-1}
      >
        <header className="home-section-head">
          <p className="home-eyebrow">Lộ trình</p>
          <h2 id="home-roadmap-title" className="home-h2">
            Lộ trình từ con số 0
          </h2>
          <p className="home-section-lead">
            Học theo thứ tự Nền tảng, Cốt lõi rồi Nâng cao. Mỗi chuyên đề là một lộ trình
            nhỏ với các chủ đề xếp theo phụ thuộc.
          </p>
        </header>
        <TrackRoadmap />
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
              Dòng đang chạy được tô sáng; đồ thị, hàng đợi và biến cập nhật ngay bên cạnh.
              Tua tới, tua lui để hiểu vì sao thuật toán đúng.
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

      {/* Học thế nào */}
      <section id="cach-hoc" className="container home-section" aria-labelledby="home-how-title">
        <header className="home-section-head">
          <p className="home-eyebrow">Quy trình</p>
          <h2 id="home-how-title" className="home-h2">
            Học thế nào
          </h2>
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
    </div>
  );
}
