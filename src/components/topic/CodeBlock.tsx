import { useEffect, useMemo, useRef, useState } from 'react';
import { tokenizeCode } from '@/lib/cppHighlight';
import InlineText from './InlineText';
import './CodeBlock.css';

interface CodeBlockProps {
  source: string;
  title?: string;
  explain?: string;
}

/** Khối code C++ có tô màu, số dòng và nút sao chép. */
export default function CodeBlock({ source, title, explain }: CodeBlockProps) {
  const lines = useMemo(() => tokenizeCode(source.replace(/\n+$/, '')), [source]);
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(source);
    } catch {
      // Trình duyệt chặn clipboard: dùng vùng chọn tạm.
      const ta = document.createElement('textarea');
      ta.value = source;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
      } finally {
        ta.remove();
      }
    }
    setCopied(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 1500);
  };

  return (
    <figure className="topic-code">
      <figcaption className="topic-code__bar">
        <span className="topic-code__lang">C++</span>
        {title && <span className="topic-code__title">{title}</span>}
        <button
          type="button"
          className={copied ? 'topic-code__copy is-copied' : 'topic-code__copy'}
          onClick={copy}
          aria-live="polite"
        >
          {copied ? 'Đã chép' : 'Sao chép'}
        </button>
      </figcaption>
      <div className="topic-code__scroll" tabIndex={0} role="region" aria-label={title ?? 'Code C++'}>
        <pre className="topic-code__pre">
          <code>
            {lines.map((tokens, i) => (
              <span key={i} className="topic-code__line">
                <span className="topic-code__ln" aria-hidden="true">
                  {i + 1}
                </span>
                <span className="topic-code__src">
                  {tokens.length === 0
                    ? '​'
                    : tokens.map((t, j) =>
                        t.kind === 'plain' ? (
                          t.text
                        ) : (
                          <span key={j} className={`topic-tok-${t.kind}`}>
                            {t.text}
                          </span>
                        ),
                      )}
                </span>
              </span>
            ))}
          </code>
        </pre>
      </div>
      {explain && (
        <p className="topic-code__explain">
          <InlineText text={explain} />
        </p>
      )}
    </figure>
  );
}
