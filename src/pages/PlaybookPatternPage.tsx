import { useEffect, useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import CodeBlock from '@/components/topic/CodeBlock';
import InlineText from '@/components/topic/InlineText';
import Breadcrumb from '@/components/ui/Breadcrumb';
import { getRoadmap } from '@/content';
import {
  complexityTex,
  hasPlaybookPattern,
  listPlaybookIds,
  playbookNeighbors,
  usePlaybookPattern,
} from '@/content/playbook';
import type { PlaybookPattern, PlaybookTopicLink } from '@/content/practice-types';
import { subjects } from '@/content/subjects';
import NotFoundPage from './NotFoundPage';
import './PlaybookPatternPage.css';

const subjectTitle = new Map(subjects.map((s) => [s.id, s.title]));

/** Liên kết tới chủ đề lý thuyết, tên lấy từ roadmap của chuyên đề. */
function topicLink(t: PlaybookTopicLink): { href: string; title: string; subject: string } {
  const meta = getRoadmap(t.subject).topics.find((x) => x.id === t.topic);
  return {
    href: `/hoc/${t.subject}/${t.topic}`,
    title: meta?.title ?? t.topic,
    subject: subjectTitle.get(t.subject) ?? t.subject,
  };
}

/** Một ô "Mẫu trước / Mẫu sau": tên mẫu nạp lười, đang nạp thì chỉ có nhãn. */
function NeighborLink({ id, dir }: { id: string; dir: 'prev' | 'next' }) {
  const pattern = usePlaybookPattern(id);
  const label = dir === 'prev' ? 'Mẫu trước' : 'Mẫu sau';
  return (
    <Link to={`/so-tay/${id}`} className={`pbd-nav__link is-${dir}`} rel={dir}>
      <span className="pbd-nav__dir">
        {dir === 'prev' && <span aria-hidden="true">← </span>}
        {label}
        {dir === 'next' && <span aria-hidden="true"> →</span>}
      </span>
      <span className="pbd-nav__title">{pattern?.title ?? ' '}</span>
    </Link>
  );
}

function PatternBody({ pattern: p }: { pattern: PlaybookPattern }) {
  const ids = useMemo(() => listPlaybookIds(), []);
  const { prev, next } = playbookNeighbors(ids, p.id);
  const no = ids.indexOf(p.id) + 1;
  const topics = useMemo(() => p.topics.map(topicLink), [p.topics]);

  useEffect(() => {
    // Trả lại tiêu đề cũ khi rời trang, vì các trang khác không tự đặt tiêu đề.
    const prevTitle = document.title;
    document.title = `${p.title} · Sổ tay ăn điểm · MTR.IT`;
    return () => {
      document.title = prevTitle;
    };
  }, [p.title]);

  return (
    <article className="container pbd">
      <header className="pbd-head">
        <Breadcrumb
          items={[
            { label: 'Trang chủ', to: '/' },
            { label: 'Sổ tay ăn điểm', to: '/so-tay' },
            { label: p.title },
          ]}
        />
        {no > 0 && (
          <p className="pbd-eyebrow">
            Mẫu {no} / {ids.length}
          </p>
        )}
        <h1 className="pbd-title">{p.title}</h1>
        <p className="pbd-lead">
          <InlineText text={p.summary} />
        </p>
      </header>

      <section className="pbd-signals" aria-labelledby="pbd-signals">
        <h2 id="pbd-signals" className="pbd-h2">
          Dấu hiệu nhận biết
        </h2>
        <ul className="pbd-signal-list">
          {p.signals.map((s, i) => (
            <li key={i} className="pbd-signal">
              <span className="pbd-signal__mark" aria-hidden="true">
                ▸
              </span>
              <span>
                <InlineText text={s} />
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="pbd-section" aria-labelledby="pbd-idea">
        <h2 id="pbd-idea" className="pbd-h2">
          Ý tưởng
        </h2>
        <div className="pbd-prose">
          {p.idea.map((para, i) => (
            <p key={i}>
              <InlineText text={para} />
            </p>
          ))}
        </div>
      </section>

      {p.examples.length > 0 && (
        <section className="pbd-section" aria-labelledby="pbd-examples">
          <h2 id="pbd-examples" className="pbd-h2">
            Ví dụ
          </h2>
          <ol className="pbd-examples">
            {p.examples.map((ex, i) => {
              const headId = `pbd-ex-${i + 1}`;
              return (
                <li key={i}>
                  <article className="pbd-example" aria-labelledby={headId}>
                    <h3 id={headId} className="pbd-h3">
                      Ví dụ {i + 1}
                    </h3>
                    <div className="pbd-block">
                      <p className="pbd-label">Đề</p>
                      <p className="pbd-text">
                        <InlineText text={ex.statement} />
                      </p>
                    </div>
                    <div className="pbd-block pbd-block--how">
                      <p className="pbd-label">Cách nhận ra</p>
                      <p className="pbd-text">
                        <InlineText text={ex.walkthrough} />
                      </p>
                    </div>
                    <div className="pbd-code">
                      <CodeBlock source={ex.code} title={`Ví dụ ${i + 1}`} />
                    </div>
                    <p className="pbd-complexity">
                      <span className="pbd-complexity__label">Độ phức tạp:</span>{' '}
                      <InlineText text={complexityTex(ex.complexity)} />
                    </p>
                  </article>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {p.pitfalls.length > 0 && (
        <section className="pbd-section" aria-labelledby="pbd-pitfalls">
          <h2 id="pbd-pitfalls" className="pbd-h2">
            Bẫy thường gặp
          </h2>
          <ul className="pbd-pitfalls">
            {p.pitfalls.map((s, i) => (
              <li key={i} className="pbd-pitfall">
                <span className="pbd-pitfall__mark" aria-hidden="true">
                  !
                </span>
                <span>
                  <span className="visually-hidden">Bẫy: </span>
                  <InlineText text={s} />
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {topics.length > 0 && (
        <section className="pbd-section" aria-labelledby="pbd-topics">
          <h2 id="pbd-topics" className="pbd-h2">
            Lý thuyết liên quan
          </h2>
          <ul className="pbd-topics">
            {topics.map((t) => (
              <li key={t.href}>
                <Link to={t.href} className="pbd-topic">
                  <span className="pbd-topic__title">{t.title}</span>
                  <span className="pbd-topic__subject">{t.subject}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {(prev || next) && (
        <nav className="pbd-nav" aria-label="Mẫu trước và mẫu sau">
          {prev ? <NeighborLink id={prev} dir="prev" /> : <span />}
          {next ? <NeighborLink id={next} dir="next" /> : <span />}
        </nav>
      )}
    </article>
  );
}

/** Trang một mẫu trong Sổ tay ăn điểm: `/so-tay/:patternId`. */
export default function PlaybookPatternPage() {
  const { patternId = '' } = useParams();
  const pattern = usePlaybookPattern(patternId);
  if (!hasPlaybookPattern(patternId) || pattern === null) return <NotFoundPage />;
  if (pattern === undefined) return <div className="page-loading">Đang tải…</div>;
  return <PatternBody key={pattern.id} pattern={pattern} />;
}
