import { useEffect, useMemo, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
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

export default function LegalPage({ doc }: { doc: LegalDocId }) {
  const blocks = useMemo(() => parseMarkdown(SOURCES[doc]), [doc]);
  const title = blocks.find((b) => b.kind === 'heading' && b.level === 1);

  useEffect(() => {
    if (!title || title.kind !== 'heading') return;
    const prev = document.title;
    document.title = `${title.text} · MTR.IT`;
    return () => {
      document.title = prev;
    };
  }, [title]);

  return (
    <div className="container legal-page">
      <p className="legal-draft" role="note">
        <span className="legal-draft-icon" aria-hidden="true">!</span>
        Bản nháp, chưa rà pháp lý. Chưa có hiệu lực.
      </p>
      <article className="legal-prose">{blocks.map(renderBlock)}</article>
    </div>
  );
}
