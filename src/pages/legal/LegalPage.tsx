import { useEffect, useMemo, type MouseEvent, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import chinhSachDuLieu from '@/content/legal/chinh-sach-du-lieu.md?raw';
import dieuKhoanSuDung from '@/content/legal/dieu-khoan-su-dung.md?raw';
import danhChoPhuHuynh from '@/content/legal/danh-cho-phu-huynh.md?raw';
import { parseMarkdown, type Block, type Inline } from './markdown';
import './LegalPage.css';

export type LegalDocId = 'chinh-sach-du-lieu' | 'dieu-khoan' | 'phu-huynh';

const SOURCES: Record<LegalDocId, string> = {
  'chinh-sach-du-lieu': chinhSachDuLieu,
  'dieu-khoan': dieuKhoanSuDung,
  'phu-huynh': danhChoPhuHuynh,
};

function renderInline(nodes: Inline[]): ReactNode[] {
  return nodes.map((n, i) => {
    switch (n.kind) {
      case 'text':
        return n.text;
      case 'strong':
        return <strong key={i}>{renderInline(n.children)}</strong>;
      case 'em':
        return <em key={i}>{renderInline(n.children)}</em>;
      case 'code':
        return <code key={i}>{n.text}</code>;
      case 'link':
        // Đường dẫn trong trang (/tien-do) đi qua router; còn lại mở tab mới.
        return n.href.startsWith('/') ? (
          <Link key={i} to={n.href}>
            {renderInline(n.children)}
          </Link>
        ) : (
          <a key={i} href={n.href} target="_blank" rel="noopener noreferrer">
            {renderInline(n.children)}
          </a>
        );
    }
  });
}

function renderBlock(b: Block, i: number): ReactNode {
  if (b.kind === 'heading') {
    const Tag = `h${b.level}` as const;
    return (
      <Tag key={i} id={b.id} tabIndex={-1}>
        {renderInline(b.children)}
      </Tag>
    );
  }
  if (b.kind === 'paragraph') return <p key={i}>{renderInline(b.children)}</p>;
  const items = b.items.map((it, j) => <li key={j}>{renderInline(it)}</li>);
  return b.ordered ? <ol key={i}>{items}</ol> : <ul key={i}>{items}</ul>;
}

/** Văn bản có từ ngần này đề mục (h2, h3) thì hiện mục lục các mục h2. */
const TOC_MIN_HEADINGS = 5;

// HashRouter dùng phần # cho đường dẫn nên neo thường không cuộn được: tự cuộn tới đề mục
// và chuyển tiêu điểm vào đó; người dùng chọn giảm chuyển động thì nhảy thẳng.
function jumpTo(e: MouseEvent<HTMLAnchorElement>, id: string): void {
  const el = document.getElementById(id);
  if (!el) return;
  e.preventDefault();
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  el.focus({ preventScroll: true });
}

export default function LegalPage({ doc }: { doc: LegalDocId }) {
  const blocks = useMemo(() => parseMarkdown(SOURCES[doc]), [doc]);
  const title = blocks.find((b) => b.kind === 'heading' && b.level === 1);
  const { pathname } = useLocation();

  useEffect(() => {
    if (!title || title.kind !== 'heading') return;
    const prev = document.title;
    document.title = `${title.text} · MTR.IT`;
    return () => {
      document.title = prev;
    };
  }, [title]);

  const content = blocks.map(renderBlock);
  const headingCount = blocks.filter((b) => b.kind === 'heading' && b.level > 1).length;
  const toc =
    headingCount >= TOC_MIN_HEADINGS
      ? blocks.filter((b) => b.kind === 'heading' && b.level === 2)
      : [];
  if (toc.length) {
    const at = blocks.findIndex((b) => b.kind === 'heading' && b.level === 2);
    content.splice(
      at,
      0,
      <nav key="muc-luc" className="legal-toc" aria-labelledby="muc-luc">
        <p id="muc-luc" className="legal-toc-title">
          Mục lục
        </p>
        <ol>
          {toc.map((b) =>
            b.kind === 'heading' ? (
              <li key={b.id}>
                <a href={'#' + pathname + '#' + b.id} onClick={(e) => jumpTo(e, b.id)}>
                  {b.text}
                </a>
              </li>
            ) : null,
          )}
        </ol>
      </nav>,
    );
  }

  return (
    <div className="container legal-page">
      <p className="legal-draft" role="note">
        <span className="legal-draft-icon" aria-hidden="true">
          !
        </span>
        Bản nháp, chưa rà pháp lý. Chưa có hiệu lực.
      </p>
      <article className="legal-prose">{content}</article>
    </div>
  );
}
