import {
  lazy,
  Suspense,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Link, useNavigationType, useParams, useSearchParams } from 'react-router-dom';
import {
  getCachedProblems,
  getOrderedTopics,
  getRoadmap,
  loadProblems,
  loadTopicContent,
} from '@/content';
import { getSubject } from '@/content/subjects';
import { useTopicQuiz } from '@/content/quizzes';
import type { Problem, TopicContent, TopicMeta } from '@/content/types';
import { recordVisit, useProgress } from '@/lib/progress';
import { useMediaQuery } from '@/lib/media';
import { jumpTo, keepBelowHeader } from '@/lib/scroll';
import { useAppMode } from '@/lib/appMode';
import { inferLevel } from '@/lib/taxonomy';
import { hasVisualization } from '@/visualizer/registry';
import { groupByStage } from '@/components/roadmap/model';
import CodeBlock from '@/components/topic/CodeBlock';
import InlineText from '@/components/topic/InlineText';
import ProblemList from '@/components/topic/ProblemList';
import TheoryRenderer from '@/components/topic/TheoryRenderer';
import TopicHeader from '@/components/topic/TopicHeader';
import TopicModel3D from '@/components/topic/TopicModel3D';
import TopicPager from '@/components/topic/TopicPager';
import TopicProgress from '@/components/topic/TopicProgress';
import TopicTabs, { panelId, tabId, type TabDef } from '@/components/topic/TopicTabs';
import TopicToc, { type TocItem } from '@/components/topic/TopicToc';
import './TopicPage.css';

const CodeTracePlayer = lazy(() => import('@/visualizer/CodeTracePlayer'));
const TopicQuiz = lazy(() => import('@/components/topic/TopicQuiz'));

/* Tab của trang chủ đề; tab mặc định không ghi lên URL. */
type TabKey = 'tong-quan' | 'mo-phong' | 'code' | 'bai-tap';
const DEFAULT_TAB: TabKey = 'tong-quan';
const TAB_PARAM = 'tab';
const ID_PREFIX = 'chu-de';
/** Bài giải thích ký hiệu O lớn, dẫn tới từ chú giải độ phức tạp ở bài mức THCS. */
const COMPLEXITY_TOPIC = { subject: 'algo-basics', topic: 'complexity' } as const;

type LoadState =
  | { key: string; status: 'loading' }
  | { key: string; status: 'ready'; content: TopicContent | null }
  | { key: string; status: 'error' };

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} tabIndex={-1} className="topic-section" aria-labelledby={`${id}-h`}>
      <h2 id={`${id}-h`} className="topic-section__title">
        {title}
      </h2>
      {children}
    </section>
  );
}

function Loading({ label }: { label: string }) {
  return (
    <div className="topic-loading" role="status">
      <span className="topic-loading__bar" />
      <span className="topic-loading__bar topic-loading__bar--short" />
      <span className="topic-loading__label">{label}</span>
    </div>
  );
}

function ArrowIcon({ dir = 'right' }: { dir?: 'left' | 'right' }) {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
      <path
        d={dir === 'right' ? 'M3 8h9.5M8.5 4l4 4-4 4' : 'M13 8H3.5M7.5 4l-4 4 4 4'}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function TopicPage() {
  const { subjectId = '', topicId = '' } = useParams();
  const subject = getSubject(subjectId);
  const meta = getRoadmap(subjectId).topics.find((t) => t.id === topicId);

  if (!meta) {
    return (
      <div className="container topic-page">
        <div className="topic-empty">
          <h1 className="topic-empty__title">Không tìm thấy chủ đề</h1>
          <p className="topic-empty__text">Chủ đề này không tồn tại hoặc đã được đổi tên.</p>
          <Link to={subject ? `/hoc/${subjectId}` : '/'} className="topic-empty__link">
            {subject ? `Về lộ trình ${subject.title}` : 'Về trang chủ'}
          </Link>
        </div>
      </div>
    );
  }

  // Khoá theo chủ đề: đổi bài thì trạng thái tab và player làm mới hoàn toàn.
  return (
    <TopicWorkspace
      key={`${subjectId}/${topicId}`}
      subjectId={subjectId}
      subjectTitle={subject?.title ?? subjectId}
      meta={meta}
    />
  );
}

interface WorkspaceProps {
  subjectId: string;
  subjectTitle: string;
  meta: TopicMeta;
}

function TopicWorkspace({ subjectId, subjectTitle, meta }: WorkspaceProps) {
  const topicId = meta.id;
  const roadmap = getRoadmap(subjectId);
  const { isDone, toggle, done } = useProgress(subjectId);
  const quizQuestions = useTopicQuiz(subjectId, meta.id);
  const [params, setParams] = useSearchParams();
  // > 960px: hai cột (nội dung + cột phụ dính); hẹp hơn thì một cột.
  const wide = useMediaQuery('(min-width: 961px)');
  const narrow = useMediaQuery('(max-width: 767px)');

  // Tiêu đề tab trình duyệt theo bài; rời trang thì trả lại tiêu đề gốc (index.html).
  useEffect(() => {
    const original = document.title;
    document.title = `${meta.title} · MTR.IT`;
    return () => {
      document.title = original;
    };
  }, [meta.title]);

  /* ---------- Dữ liệu ---------- */
  const [load, setLoad] = useState<LoadState>({ key: topicId, status: 'loading' });
  useEffect(() => {
    let alive = true;
    loadTopicContent(subjectId, topicId)
      .then((content) => alive && setLoad({ key: topicId, status: 'ready', content }))
      .catch(() => alive && setLoad({ key: topicId, status: 'error' }));
    return () => {
      alive = false;
    };
  }, [subjectId, topicId]);

  const ordered = useMemo(() => getOrderedTopics(subjectId), [subjectId]);
  const idx = ordered.findIndex((t) => t.id === topicId);
  const prev = idx > 0 ? ordered[idx - 1] : undefined;
  const next = idx >= 0 && idx < ordered.length - 1 ? ordered[idx + 1] : undefined;
  // Bài tập nạp lười theo chuyên đề; nạp song song với nội dung nên nhãn tab có số sớm.
  const [loaded, setLoaded] = useState<{ key: string; list: Problem[] } | null>(null);
  const problemKey = `${subjectId}/${topicId}`;
  const cached = getCachedProblems(subjectId, topicId);
  const hasCache = cached !== undefined;
  const problemsReady = hasCache || loaded?.key === problemKey;
  useEffect(() => {
    if (hasCache) return;
    let alive = true;
    loadProblems(subjectId, topicId)
      .then((list) => alive && setLoaded({ key: problemKey, list }))
      .catch(() => alive && setLoaded({ key: problemKey, list: [] }));
    return () => {
      alive = false;
    };
  }, [hasCache, subjectId, topicId, problemKey]);
  const problems: Problem[] = cached ?? (loaded?.key === problemKey ? loaded.list : []);
  const stage = useMemo(
    () => groupByStage(roadmap).find((s) => s.topics.some((t) => t.id === topicId)),
    [roadmap, topicId],
  );
  const viz = hasVisualization(topicId);

  const content = load.status === 'ready' ? load.content : null;
  const sections = content?.sections?.filter((s) => s.blocks?.length) ?? [];
  const code = content?.code?.filter((c) => c.source?.trim()) ?? [];
  const keyIdeas = (meta.keyIdeas ?? []).filter(Boolean);
  const pitfalls = (meta.pitfalls ?? []).filter(Boolean);
  const references = (meta.references ?? []).filter((r) => r.url);
  // Bài cú pháp ghi '—' vì không có độ phức tạp: coi như không có để ẩn mục này.
  const real = (v?: string) => (v && v.trim() !== '—' ? v.trim() : undefined);
  const time = real(meta.complexity?.time);
  const space = real(meta.complexity?.space);

  /* ---------- Tab và URL ---------- */
  const tabs: TabDef<TabKey>[] = [
    { id: 'tong-quan', label: 'Tổng quan' },
    ...(viz ? [{ id: 'mo-phong' as const, label: 'Mô phỏng' }] : []),
    { id: 'code', label: 'Code mẫu', short: 'Code' },
    { id: 'bai-tap', label: 'Bài tập', count: problems.length },
  ];
  const raw = params.get(TAB_PARAM);
  const active: TabKey = tabs.find((t) => t.id === raw)?.id ?? DEFAULT_TAB;

  // Tab sai hoặc không có ở bài này (kể cả ?tab=mo-phong ở bài chưa có mô phỏng: header
  // đã ghi nhãn "Chưa có mô phỏng"): thay URL về tab mặc định, không thêm lịch sử.
  useEffect(() => {
    if (raw !== null && raw !== active) {
      setParams(
        (p) => {
          p.delete(TAB_PARAM);
          return p;
        },
        { replace: true },
      );
    }
  }, [raw, active, setParams]);

  const select = (id: TabKey, mode: 'push' | 'replace') => {
    if (id === active) return;
    setParams(
      (p) => {
        if (id === DEFAULT_TAB) p.delete(TAB_PARAM);
        else p.set(TAB_PARAM, id);
        return p;
      },
      { replace: mode === 'replace' },
    );
  };

  // Giữ panel đã mở (đặc biệt là player) để đổi tab không mất trạng thái.
  const [visited, setVisited] = useState<Set<TabKey>>(() => new Set([active]));
  if (!visited.has(active)) setVisited(new Set(visited).add(active));

  useEffect(() => {
    recordVisit(subjectId, topicId, active === DEFAULT_TAB ? undefined : active);
  }, [subjectId, topicId, active]);

  // Tab Mô phỏng: một màn hình (khoá cuộn, ẩn footer) khi cửa sổ đủ cao.
  const simMode = active === 'mo-phong';
  useAppMode(simMode && viz);

  // Vào bài mới / Back-Forward do useScrollManager lo. Ở đây chỉ xử lý đổi tab bằng
  // thao tác (không phải POP): đã cuộn qua header thì đưa thanh tab về sát header.
  const navType = useNavigationType();
  const sentinelRef = useRef<HTMLDivElement>(null);
  const prevTab = useRef(active);
  useLayoutEffect(() => {
    if (prevTab.current === active) return;
    prevTab.current = active;
    if (navType === 'POP') return;
    if (simMode) {
      jumpTo(0);
      return;
    }
    const el = sentinelRef.current;
    if (el) keepBelowHeader(el);
  }, [active, simMode, navType]);

  /* ---------- Thanh tab ---------- */
  const doneCount = ordered.reduce((n, t) => n + (done.has(t.id) ? 1 : 0), 0);
  const pct = ordered.length ? Math.round((doneCount / ordered.length) * 100) : 0;
  const tabQuery = active === DEFAULT_TAB ? '' : `?${TAB_PARAM}=${active}`;
  const hrefOf = (t: TopicMeta) => `/hoc/${subjectId}/${t.id}${tabQuery}`;

  const lead = simMode ? (
    <p className="topic-bar-crumb">
      <Link to={`/hoc/${subjectId}`} className="topic-bar-crumb__subject">
        {subjectTitle}
      </Link>
      <span className="topic-bar-crumb__sep" aria-hidden="true">
        ›
      </span>
      <span className="topic-bar-crumb__title" title={meta.title}>
        {meta.title}
      </span>
    </p>
  ) : undefined;

  const trail = (
    <>
      {ordered.length > 0 && (
        <div
          className="topic-bar-progress"
          aria-label={`Đã học ${doneCount} trên ${ordered.length} chủ đề của chuyên đề ${subjectTitle}`}
          role="img"
        >
          <span
            className="topic-bar-progress__text"
            title={`Số chủ đề đã đánh dấu học xong trong chuyên đề ${subjectTitle} (không phải số bài tập)`}
          >
            <span className="topic-bar-progress__long">Chuyên đề: </span>
            {doneCount}/{ordered.length} chủ đề
            <span className="topic-bar-progress__long"> đã học</span>
          </span>
          <span className="topic-bar-progress__track" aria-hidden="true">
            <span className="topic-bar-progress__fill" style={{ width: `${pct}%` }} />
          </span>
        </div>
      )}
      <nav className="topic-bar-nav" aria-label="Chuyển bài">
        {prev ? (
          <Link
            to={hrefOf(prev)}
            className="topic-bar-nav__btn"
            aria-label={`Bài trước: ${prev.title}`}
            title={`Bài trước: ${prev.title}`}
          >
            <ArrowIcon dir="left" />
          </Link>
        ) : (
          <span className="topic-bar-nav__btn is-disabled" aria-hidden="true">
            <ArrowIcon dir="left" />
          </span>
        )}
        {next ? (
          <Link
            to={hrefOf(next)}
            className="topic-bar-nav__btn"
            aria-label={`Bài tiếp: ${next.title}`}
            title={`Bài tiếp: ${next.title}`}
          >
            <ArrowIcon />
          </Link>
        ) : (
          <span className="topic-bar-nav__btn is-disabled" aria-hidden="true">
            <ArrowIcon />
          </span>
        )}
      </nav>
    </>
  );

  /* ---------- Nút cuối tab ---------- */
  const nextTabOf = (id: TabKey): TabDef<TabKey> | undefined => {
    const i = tabs.findIndex((t) => t.id === id);
    return i >= 0 ? tabs[i + 1] : undefined;
  };
  const nextTabButton = (from: TabKey) => {
    const t = nextTabOf(from);
    if (!t) return null;
    return (
      <div className="topic-next">
        <button type="button" className="topic-next__btn" onClick={() => select(t.id, 'push')}>
          Tiếp theo: {t.label}
          <ArrowIcon />
        </button>
      </div>
    );
  };

  /* ---------- Tổng quan ---------- */
  const toc: TocItem[] = [];
  if (meta.intuition) toc.push({ id: 'truc-giac', label: 'Trực giác' });
  if (keyIdeas.length) {
    if (sections.length) toc.unshift({ id: 'y-chinh', label: 'Tóm tắt nhanh' });
    else toc.push({ id: 'y-chinh', label: 'Ý chính' });
  }
  if (sections.length) toc.push({ id: 'ly-thuyet', label: 'Lý thuyết' });
  if (time || space) toc.push({ id: 'do-phuc-tap', label: 'Độ phức tạp' });
  if (pitfalls.length) toc.push({ id: 'tu-kiem-tra', label: 'Lỗi hay gặp' });
  if (quizQuestions?.length) toc.push({ id: 'cau-hoi', label: 'Câu hỏi cuối bài' });
  if (references.length) toc.push({ id: 'tham-khao', label: 'Tham khảo' });
  const tocKey = toc.map((t) => t.id).join('|');
  // > 960: 3D ở cột phải (rộng --topic-aside-w = 280, 4:3). Nhỏ hơn: nằm trong luồng, sau phần mở đầu.
  const modelH = wide ? 210 : narrow ? 260 : 320;
  // Cột phụ luôn có thẻ tiến độ chuyên đề ở đầu.
  const hasAside = wide;

  const progressProps = {
    subjectId,
    subjectTitle,
    doneCount,
    total: ordered.length,
    stageTopics: stage?.topics ?? [],
    stageLabel: stage ? `Chặng ${stage.index} · ${stage.stage.title}` : undefined,
    currentId: topicId,
    isDone,
  };
  const progressCard = ordered.length > 0 && (
    <TopicProgress {...progressProps} variant="card" />
  );
  const progressDetails = !wide && ordered.length > 0 && (
    <TopicProgress {...progressProps} variant="details" />
  );

  const model = viz && (
    <TopicModel3D
      topicId={topicId}
      height={modelH}
      caption="Đồ thị dùng trong mô phỏng"
    />
  );
  const inlineModel = !wide && viz && <div className="topic-model-inline">{model}</div>;

  const complexity = (time || space) && (
    <ul className="topic-complexity">
      {time && (
        <li>
          <span className="topic-complexity__k">Thời gian</span>
          <span className="topic-complexity__v">
            <InlineText text={time} />
          </span>
        </li>
      )}
      {space && (
        <li>
          <span className="topic-complexity__k">Bộ nhớ</span>
          <span className="topic-complexity__v">
            <InlineText text={space} />
          </span>
        </li>
      )}
    </ul>
  );

  // Bài mức THCS: học sinh có thể chưa học ký hiệu O lớn, thêm một dòng cách đọc.
  const showComplexityNote =
    inferLevel(meta) === 'thcs' &&
    topicId !== COMPLEXITY_TOPIC.topic &&
    getRoadmap(COMPLEXITY_TOPIC.subject).topics.some((t) => t.id === COMPLEXITY_TOPIC.topic);
  const complexityNote = showComplexityNote && (
    <p className="topic-complexity-note">
      Cách đọc: <InlineText text="$O(n)$" /> là số bước tăng tỉ lệ với <InlineText text="$n$" />{' '}
      (dữ liệu gấp đôi thì chạy lâu gấp đôi); <InlineText text="$O(1)$" /> là số bước không
      đổi dù dữ liệu lớn.{' '}
      <Link to={`/hoc/${COMPLEXITY_TOPIC.subject}/${COMPLEXITY_TOPIC.topic}`}>
        Đọc bài Độ phức tạp
      </Link>
    </p>
  );

  const intro = meta.intuition && (
    <Section id="truc-giac" title="Trực giác">
      <p className="topic-intuition">
        <InlineText text={meta.intuition} />
      </p>
    </Section>
  );
  // Đã có lý thuyết: "Ý chính" thành khối tóm tắt gọn ở đầu tab, không như phần lý thuyết thứ hai.
  const summaryMode = sections.length > 0 && keyIdeas.length > 0;
  const ideas = summaryMode ? (
    <section id="y-chinh" tabIndex={-1} className="topic-summary" aria-labelledby="y-chinh-h">
      <h2 id="y-chinh-h" className="topic-summary__title">
        Tóm tắt nhanh
      </h2>
      <ul className="topic-summary__list">
        {keyIdeas.map((k, i) => (
          <li key={i}>
            <InlineText text={k} />
          </li>
        ))}
      </ul>
    </section>
  ) : keyIdeas.length > 0 && (
    <Section id="y-chinh" title="Ý chính">
      <ol className="topic-keyideas">
        {keyIdeas.map((k, i) => (
          <li key={i}>
            <InlineText text={k} />
          </li>
        ))}
      </ol>
    </Section>
  );

  const overview = (
    <div className={hasAside ? 'container topic-overview has-aside' : 'container topic-overview'}>
      <div className="topic-overview__main">
        {progressDetails}
        {summaryMode && ideas}
        {intro}
        {!summaryMode && ideas}
        {inlineModel}
        {load.status === 'loading' && <Loading label="Đang tải nội dung lý thuyết…" />}
        {load.status === 'error' && (
          <p className="topic-note">Không tải được nội dung chi tiết. Hãy thử tải lại trang.</p>
        )}
        {load.status === 'ready' && sections.length === 0 && (
          <p className="topic-note">Phần lý thuyết chi tiết của chủ đề đang được biên soạn.</p>
        )}
        {sections.length > 0 && (
          <Section id="ly-thuyet" title="Lý thuyết">
            <TheoryRenderer sections={sections} />
          </Section>
        )}
        {complexity && (
          <Section id="do-phuc-tap" title="Độ phức tạp">
            {complexity}
            {complexityNote}
          </Section>
        )}
        {pitfalls.length > 0 && (
          // Lỗi thường gặp của meta gộp thành danh sách tự kiểm tra thu gọn, tránh lặp với
          // callout cảnh báo trong phần lý thuyết.
          <section id="tu-kiem-tra" tabIndex={-1} className="topic-section">
            <details className="topic-check">
              <summary className="topic-check__summary">
                <span className="topic-section__title">Lỗi hay gặp trước khi nộp</span>
                <span className="topic-check__count">{pitfalls.length} mục</span>
              </summary>
              <ul className="topic-pitfalls">
                {pitfalls.map((p, i) => (
                  <li key={i}>
                    <InlineText text={p} />
                  </li>
                ))}
              </ul>
            </details>
          </section>
        )}
        <Suspense fallback={null}>
          <TopicQuiz subjectId={subjectId} topicId={meta.id} />
        </Suspense>
        {references.length > 0 && (
          <Section id="tham-khao" title="Tham khảo">
            <ul className="topic-refs">
              {references.map((r, i) => (
                <li key={i}>
                  <a href={r.url} target="_blank" rel="noopener noreferrer">
                    {r.label || r.url}
                  </a>
                </li>
              ))}
            </ul>
          </Section>
        )}
        {nextTabButton('tong-quan')}
      </div>

      {hasAside && (
        <aside className="topic-overview__aside" aria-label="Tiến độ, mô hình và mục lục">
          {/* Mô hình, hướng dẫn và thẻ tiến độ cuộn đi theo trang; chỉ mục lục dính,
              nên phần dính luôn vừa khung nhìn và không phải cuộn bên trong. */}
          {model}
          {!viz && (
            // Bài không có mô hình 3D: cột phải hướng dẫn thứ tự học thay vì để trống.
            <div className="topic-study">
              <p className="topic-study__title">Học bài này theo thứ tự</p>
              <ol className="topic-study__steps">
                <li className="topic-study__step is-current">
                  <span className="topic-study__no">1</span>
                  <span className="topic-study__label">Đọc lý thuyết</span>
                  <span className="topic-study__meta">đang xem</span>
                </li>
                {code.length > 0 && (
                  <li className="topic-study__step">
                    <button type="button" onClick={() => select('code', 'push')}>
                      <span className="topic-study__no">2</span>
                      <span className="topic-study__label">Xem code mẫu</span>
                      <span className="topic-study__meta">{code.length} chương trình</span>
                    </button>
                  </li>
                )}
                {problems.length > 0 && (
                  <li className="topic-study__step">
                    <button type="button" onClick={() => select('bai-tap', 'push')}>
                      <span className="topic-study__no">{code.length > 0 ? 3 : 2}</span>
                      <span className="topic-study__label">Làm bài tập</span>
                      <span className="topic-study__meta">{problems.length} bài</span>
                    </button>
                  </li>
                )}
              </ol>
            </div>
          )}
          {progressCard}
          <div className="topic-overview__pin">
            <TopicToc key={tocKey} items={toc} />
          </div>
        </aside>
      )}
    </div>
  );

  /* ---------- Code mẫu ---------- */
  const codePanel = (
    <div className="container topic-prose-panel">
      {complexity && <div className="topic-code-meta">{complexity}</div>}
      {load.status === 'loading' && <Loading label="Đang tải code mẫu…" />}
      {load.status !== 'loading' && code.length === 0 && (
        <p className="topic-note">Code mẫu của chủ đề đang được biên soạn.</p>
      )}
      {code.length > 0 && (
        <div className="topic-stack">
          {code.map((c, i) => (
            <CodeBlock key={i} source={c.source} title={c.title} explain={c.explain} />
          ))}
        </div>
      )}
      {nextTabButton('code')}
    </div>
  );

  /* ---------- Bài tập ---------- */
  const problemPanel = (
    <div className="container topic-prose-panel">
      {problems.length > 0 ? (
        <ProblemList problems={problems} subjectId={subjectId} />
      ) : !problemsReady ? (
        <p className="topic-note">Đang tải bài tập…</p>
      ) : (
        <p className="topic-note">Bài tập của chủ đề đang được tuyển chọn.</p>
      )}
      <TopicPager subjectId={subjectId} prev={prev} next={next} />
    </div>
  );

  /* ---------- Mô phỏng ---------- */
  const simPanel = (
    <div className="container container--wide topic-sim">
      <Suspense fallback={<Loading label="Đang tải mô phỏng…" />}>
        <CodeTracePlayer topicId={topicId} />
      </Suspense>
    </div>
  );

  const panels: Record<TabKey, ReactNode> = {
    'tong-quan': overview,
    'mo-phong': simPanel,
    code: codePanel,
    'bai-tap': problemPanel,
  };

  return (
    <div className={simMode ? 'topic-page is-sim' : 'topic-page'}>
      {!simMode && (
        <div className="container">
          <TopicHeader
            subjectId={subjectId}
            subjectTitle={subjectTitle}
            stageLabel={stage ? `Chặng ${stage.index}` : undefined}
            simHref={viz ? `/hoc/${subjectId}/${topicId}?${TAB_PARAM}=mo-phong` : undefined}
            meta={meta}
            done={isDone(topicId)}
            onToggleDone={() => toggle(topicId)}
          />
        </div>
      )}
      <div ref={sentinelRef} aria-hidden="true" />
      <TopicTabs
        tabs={tabs}
        active={active}
        onSelect={select}
        idPrefix={ID_PREFIX}
        label="Phần của bài"
        isMounted={(id) => visited.has(id)}
        lead={lead}
        trail={trail}
        wide={simMode}
      />
      {tabs.map((t) =>
        visited.has(t.id) ? (
          <div
            key={t.id}
            id={panelId(ID_PREFIX, t.id)}
            role="tabpanel"
            aria-labelledby={tabId(ID_PREFIX, t.id)}
            tabIndex={0}
            hidden={t.id !== active}
            className={`topic-panel topic-panel--${t.id}`}
          >
            {panels[t.id]}
          </div>
        ) : null,
      )}
    </div>
  );
}
