import { useEffect, useState } from 'react';
import './TopicToc.css';

export interface TocItem {
  id: string;
  label: string;
}

interface TopicTocProps {
  items: TocItem[];
}

/** Mục lục dính có scroll-spy: mục đang đọc là mục cuối đã vượt mốc trên. */
export default function TopicToc({ items }: TopicTocProps) {
  const [current, setCurrent] = useState<string | null>(items[0]?.id ?? null);
  const idKey = items.map((it) => it.id).join('|');

  useEffect(() => {
    const ids = idKey ? idKey.split('|') : [];
    let frame = 0;
    const update = () => {
      frame = 0;
      const mark = window.innerHeight * 0.3;
      let found: string | null = ids[0] ?? null;
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= mark) found = id;
      }
      // Cuộn chạm đáy trang: chọn mục cuối.
      const atBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      if (atBottom && ids.length) found = ids[ids.length - 1];
      setCurrent(found);
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [idKey]);

  if (items.length === 0) return null;

  return (
    <nav className="topic-toc" aria-label="Mục lục">
      <p className="topic-toc__title">Trong bài này</p>
      <ol className="topic-toc__list">
        {items.map((it) => (
          <li key={it.id}>
            <a
              href={`#${it.id}`}
              className={current === it.id ? 'topic-toc__link is-current' : 'topic-toc__link'}
              aria-current={current === it.id ? 'location' : undefined}
              onClick={(e) => {
                // HashRouter dùng hash cho route: cuộn thủ công thay vì đổi hash.
                e.preventDefault();
                const el = document.getElementById(it.id);
                if (!el) return;
                el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                el.focus({ preventScroll: true });
              }}
            >
              {it.label}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
