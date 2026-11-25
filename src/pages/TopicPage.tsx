import { lazy, Suspense, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getOrderedTopics, getProblems, getRoadmap, loadTopicContent } from '@/content';
import { getSubject } from '@/content/subjects';
import type { TopicContent } from '@/content/types';
import { useProgress } from '@/lib/progress';
import { hasVisualization, loadVisualization } from '@/visualizer/registry';
import type { VizGraph } from '@/visualizer/types';
import { groupByStage } from '@/components/roadmap/model';
import CodeBlock from '@/components/topic/CodeBlock';
import InlineText from '@/components/topic/InlineText';
import ProblemList from '@/components/topic/ProblemList';
import TheoryRenderer from '@/components/topic/TheoryRenderer';
import TopicHeader from '@/components/topic/TopicHeader';
import TopicPager from '@/components/topic/TopicPager';
import TopicToc, { type TocItem } from '@/components/topic/TopicToc';
import './TopicPage.css';

const Graph3D = lazy(() => import('@/three/Graph3D'));
const CodeTracePlayer = lazy(() => import('@/visualizer/CodeTracePlayer'));

type LoadState =
  | { key: string; status: 'loading' }
  | { key: string; status: 'ready'; content: TopicContent | null }
  | { key: string; status: 'error' };

interface SectionProps {
  id: string;
  title: string;
  children: ReactNode;
  wide?: boolean;
}

function Section({ id, title, children, wide }: SectionProps) {
  return (
    <section
      id={id}
      tabIndex={-1}
      className={wide ? 'topic-section topic-section--wide' : 'topic-section'}
      aria-labelledby={`${id}-h`}
    >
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

export default function TopicPage() {
  const { subjectId = '', topicId = '' } = useParams();
  const subject = getSubject(subjectId);
  const roadmap = getRoadmap(subjectId);
  const meta = roadmap.topics.find((t) => t.id === topicId);
  const { isDone, toggle } = useProgress(subjectId);
  const key = `${subjectId}/${topicId}`;
  const [load, setLoad] = useState<LoadState>({ key, status: 'loading' });

  useEffect(() => {
    let alive = true;
    setLoad({ key, status: 'loading' });
    loadTopicContent(subjectId, topicId)
      .then((content) => alive && setLoad({ key, status: 'ready', content }))
      .catch(() => alive && setLoad({ key, status: 'error' }));
    window.scrollTo(0, 0);
    return () => {
      alive = false;
    };
  }, [key, subjectId, topicId]);

  // Mô hình 3D dựng lại đúng đồ thị mà phần mô phỏng code của chủ đề sử dụng.
  const [graph3d, setGraph3d] = useState<{ key: string; graph: VizGraph }>();
  useEffect(() => {
    let alive = true;
    loadVisualization(topicId)
      .then((v) => alive && v && setGraph3d({ key, graph: v.graph }))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [key, topicId]);

  const ordered = useMemo(() => getOrderedTopics(subjectId), [subjectId]);
  const idx = ordered.findIndex((t) => t.id === topicId);
  const problems = useMemo(() => getProblems(subjectId, topicId), [subjectId, topicId]);
  const stageLabel = useMemo(() => {
    const g = groupByStage(roadmap).find((s) => s.topics.some((t) => t.id === topicId));
    return g ? `Giai đoạn ${g.index} · ${g.stage.title}` : undefined;
  }, [roadmap, topicId]);

  if (!meta) {
    return (
      <div className="container topic-page">
        <div className="topic-empty">
          <h1 className="topic-empty__title">Không tìm thấy chủ đề</h1>
          <p className="topic-empty__text">
            Chủ đề này không tồn tại hoặc đã được đổi tên.
          </p>
          <Link
            to={subject ? `/hoc/${subjectId}` : '/'}
            className="topic-empty__link"
          >
            {subject ? `Về lộ trình ${subject.title}` : 'Về trang chủ'}
          </Link>
        </div>
      </div>
    );
  }

  const current = load.key === key ? load : { key, status: 'loading' as const };
  const content = current.status === 'ready' ? current.content : null;
  const sections = content?.sections?.filter((s) => s.blocks?.length) ?? [];
  const code = content?.code?.filter((c) => c.source?.trim()) ?? [];
  const keyIdeas = (meta.keyIdeas ?? []).filter(Boolean);
  const pitfalls = (meta.pitfalls ?? []).filter(Boolean);
  const references = (meta.references ?? []).filter((r) => r.url);
  const viz = hasVisualization(topicId);
  const loading = current.status === 'loading';

  // Thứ tự mục cố định; mục không có dữ liệu thì không render.
  const toc: TocItem[] = [];
  if (meta.intuition || keyIdeas.length) toc.push({ id: 'truc-giac', label: 'Trực giác' });
  if (viz) toc.push({ id: 'mo-hinh-3d', label: 'Mô hình 3D' });
  if (sections.length) toc.push({ id: 'ly-thuyet', label: 'Lý thuyết' });
  if (viz) toc.push({ id: 'mo-phong', label: 'Mô phỏng code' });
  if (code.length) toc.push({ id: 'code-mau', label: 'Code mẫu C++' });
  if (pitfalls.length) toc.push({ id: 'loi-thuong-gap', label: 'Lỗi thường gặp' });
  if (problems.length) toc.push({ id: 'bai-tap', label: 'Bài tập' });
  if (references.length) toc.push({ id: 'tham-khao', label: 'Tham khảo' });
  const tocKey = toc.map((t) => t.id).join('|');

  return (
    <div className="container topic-page">
      <TopicHeader
        subjectId={subjectId}
        subjectTitle={subject?.title ?? subjectId}
        stageLabel={stageLabel}
        meta={meta}
        done={isDone(meta.id)}
        onToggleDone={() => toggle(meta.id)}
      />

      <div className="topic-page__layout">
        <div className="topic-page__main">
          {(meta.intuition || keyIdeas.length > 0) && (
            <Section id="truc-giac" title="Trực giác">
              {meta.intuition && (
                <p className="topic-intuition">
                  <InlineText text={meta.intuition} />
                </p>
              )}
              {keyIdeas.length > 0 && (
                <ul className="topic-keyideas">
                  {keyIdeas.map((k, i) => (
                    <li key={i}>
                      <span className="topic-keyideas__no">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <span>
                        <InlineText text={k} />
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Section>
          )}

          {viz && (
            <Section id="mo-hinh-3d" title="Mô hình 3D">
              <div className="topic-frame">
                <Suspense fallback={<Loading label="Đang tải mô hình 3D…" />}>
                  <Graph3D
                    key={topicId}
                    height={360}
                    graph={graph3d?.key === key ? graph3d.graph : undefined}
                  />
                </Suspense>
              </div>
            </Section>
          )}

          {loading && <Loading label="Đang tải nội dung lý thuyết…" />}
          {current.status === 'error' && (
            <p className="topic-note">
              Không tải được nội dung chi tiết. Hãy thử tải lại trang.
            </p>
          )}
          {current.status === 'ready' && !content && (
            <p className="topic-note">Nội dung chi tiết của chủ đề đang được biên soạn.</p>
          )}

          {sections.length > 0 && (
            <Section id="ly-thuyet" title="Lý thuyết">
              <TheoryRenderer sections={sections} />
            </Section>
          )}

          {viz && (
            <Section id="mo-phong" title="Mô phỏng code" wide>
              <Suspense fallback={<Loading label="Đang tải mô phỏng…" />}>
                <CodeTracePlayer key={topicId} topicId={topicId} />
              </Suspense>
            </Section>
          )}

          {code.length > 0 && (
            <Section id="code-mau" title="Code mẫu C++">
              <div className="topic-stack">
                {code.map((c, i) => (
                  <CodeBlock key={i} source={c.source} title={c.title} explain={c.explain} />
                ))}
              </div>
            </Section>
          )}

          {pitfalls.length > 0 && (
            <Section id="loi-thuong-gap" title="Lỗi thường gặp">
              <ul className="topic-pitfalls">
                {pitfalls.map((p, i) => (
                  <li key={i}>
                    <InlineText text={p} />
                  </li>
                ))}
              </ul>
            </Section>
          )}

          {problems.length > 0 && (
            <Section id="bai-tap" title="Bài tập">
              <ProblemList problems={problems} />
            </Section>
          )}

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

          <TopicPager
            subjectId={subjectId}
            prev={idx > 0 ? ordered[idx - 1] : undefined}
            next={idx >= 0 && idx < ordered.length - 1 ? ordered[idx + 1] : undefined}
          />
        </div>

        <aside className="topic-page__aside">
          <TopicToc key={tocKey} items={toc} />
        </aside>
      </div>
    </div>
  );
}
