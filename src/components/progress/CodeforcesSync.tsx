import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { loadProblems } from '@/content';
import type { Problem } from '@/content/types';
import {
  checkHandle,
  clearHandle,
  createSingleFlight,
  describeSync,
  readHandle,
  syncFailureMessage,
  syncSolved,
  writeHandle,
} from '@/lib/codeforces';
import {
  SafeStorage,
  defaultStorage,
  solvedProblemId,
  type LiveRecord,
  type LocalStore,
  type SolvedProblem,
} from '@/lib/store';
import { topicHref, type TopicIndex } from './topicIndex';

interface CodeforcesSyncProps {
  store: LocalStore | null;
  index: TopicIndex;
  /** Tăng mỗi khi kho đổi, để đọc lại danh sách bài đã qua. */
  version: number;
  onChange: () => void;
}

type Message = { tone: 'ok' | 'error'; text: string } | null;

/** Bài luyện của trang kèm chuyên đề chứa nó. */
interface CatalogProblem extends Problem {
  subjectId: string;
  problemId: string;
}

const KEEP = 'Tiến độ đã có vẫn giữ nguyên.';

async function loadCatalog(subjectIds: readonly string[]): Promise<CatalogProblem[]> {
  const lists = await Promise.all(
    subjectIds.map(async (subjectId) =>
      (await loadProblems(subjectId)).map((p) => ({ ...p, subjectId, problemId: p.id })),
    ),
  );
  return lists.flat();
}

function readSolved(store: LocalStore | null): Array<LiveRecord<SolvedProblem>> {
  if (!store) return [];
  try {
    return store.list('solvedProblems');
  } catch {
    return [];
  }
}

/**
 * Nối handle Codeforces: bấm nút thì tra bài đã nộp đúng rồi đánh dấu các bài
 * luyện trùng khớp. Không tự gọi mạng khi mở trang.
 */
export default function CodeforcesSync({
  store,
  index,
  version,
  onChange,
}: CodeforcesSyncProps) {
  const uid = useId();
  const storage = useMemo(() => new SafeStorage(defaultStorage()), []);
  const [saved, setSaved] = useState<string | null>(() => readHandle(storage));
  const [value, setValue] = useState(() => readHandle(storage) ?? '');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<Message>(null);
  const [catalog, setCatalog] = useState<ReadonlyMap<string, CatalogProblem>>(
    () => new Map(),
  );
  const inputRef = useRef<HTMLInputElement>(null);
  const runOnce = useMemo(() => createSingleFlight(), []);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  // `version` buộc đọc lại kho sau mỗi thay đổi.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const solved = useMemo(() => readSolved(store), [store, version]);

  // Tên bài lấy từ tệp bài luyện của chính trang (nạp lười theo chuyên đề).
  const solvedSubjects = useMemo(
    () => [...new Set(solved.map((r) => r.data.subjectId))].sort().join('|'),
    [solved],
  );
  useEffect(() => {
    if (!solvedSubjects) return;
    let cancelled = false;
    void loadCatalog(solvedSubjects.split('|'))
      .then((list) => {
        if (cancelled) return;
        setCatalog((prev) => {
          const next = new Map(prev);
          for (const p of list) next.set(solvedProblemId(p.subjectId, p.problemId), p);
          return next;
        });
      })
      .catch(() => {
        // Không nạp được tên bài: danh sách vẫn hiện bằng mã bài.
      });
    return () => {
      cancelled = true;
    };
  }, [solvedSubjects]);

  const fail = (text: string) => setMessage({ tone: 'error', text: `${text} ${KEEP}` });

  const sync = (e: FormEvent) => {
    e.preventDefault();
    const check = checkHandle(value);
    if (!check.ok) {
      setMessage({ tone: 'error', text: check.message });
      inputRef.current?.focus();
      return;
    }
    if (!store) {
      fail('Trình duyệt đang chặn lưu trữ nên không đánh dấu được.');
      return;
    }
    const handle = check.handle;
    // Chốt nằm ngoài state nên hai lần bấm liền nhau cũng chỉ gửi một yêu cầu.
    void runOnce(async () => {
      setValue(handle);
      setBusy(true);
      setMessage(null);
      const out = await syncSolved({
        handle,
        loadProblems: () => loadCatalog(index.subjects.map((s) => s.id)),
        store,
        // Chỉ lưu handle mà Codeforces đã nhận, để không nhớ một tên gõ nhầm.
        onAccepted: (h) => {
          writeHandle(storage, h);
          if (alive.current) setSaved(h);
        },
        now: Date.now,
      });
      if (!alive.current) return;
      setBusy(false);
      if (out.ok) {
        setMessage({ tone: 'ok', text: describeSync(out.added, out.matched, out.total) });
        onChange();
      } else {
        fail(syncFailureMessage(out.reason, handle));
      }
    });
  };

  const forget = () => {
    clearHandle(storage);
    setSaved(null);
    setValue('');
    setMessage({
      tone: 'ok',
      text: 'Đã gỡ handle khỏi máy này. Các bài đã đánh dấu vẫn được giữ.',
    });
    inputRef.current?.focus();
  };

  return (
    <div className="pp-cf">
      <p className="pp-note">
        Nhập handle Codeforces rồi bấm nút: trang tra những bài em đã nộp đúng và đánh
        dấu các bài luyện trùng với bài trên trang. Chỉ thêm dấu, không gỡ dấu nào.
      </p>
      <form className="pp-cf__form" onSubmit={sync} noValidate>
        <div className="pp-field">
          <label className="pp-label" htmlFor={`${uid}-handle`}>
            Handle Codeforces
          </label>
          <input
            ref={inputRef}
            id={`${uid}-handle`}
            className="pp-input"
            type="text"
            inputMode="text"
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            maxLength={64}
            placeholder="ví dụ: tourist"
            value={value}
            aria-describedby={`${uid}-privacy`}
            onChange={(e) => setValue(e.target.value)}
          />
        </div>
        <div className="pp-actions pp-cf__actions">
          <button type="submit" className="pp-btn pp-btn--primary" disabled={busy}>
            {busy ? 'Đang tra Codeforces…' : 'Đồng bộ bài đã qua'}
          </button>
          {saved !== null && (
            <button type="button" className="pp-btn" disabled={busy} onClick={forget}>
              Gỡ handle
            </button>
          )}
        </div>
      </form>
      <p id={`${uid}-privacy`} className="pp-hint">
        Riêng tư: khi em bấm nút, trang chỉ gửi đúng handle này tới codeforces.com để
        hỏi danh sách bài nộp công khai; không gửi dữ liệu nào khác đi đâu. Handle được
        lưu trên máy này.
      </p>
      <div role="status" aria-live="polite">
        {message?.tone === 'ok' && <p className="pp-ok">{message.text}</p>}
      </div>
      <div role="alert">
        {message?.tone === 'error' && <p className="pp-error">{message.text}</p>}
      </div>

      <h3 className="pp-h3">Bài luyện đã qua ({solved.length})</h3>
      {solved.length === 0 ? (
        <p className="pp-empty">Chưa có bài luyện nào được đánh dấu đã qua.</p>
      ) : (
        <ul className="pp-solved">
          {solved.map((r) => {
            const p = catalog.get(r.id);
            const topic = p ? index.byTopic.get(p.topic) : undefined;
            return (
              <li key={r.id} className="pp-solved__item">
                {p?.url ? (
                  <a
                    className="pp-solved__link"
                    href={p.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {p.title}
                    <span className="visually-hidden"> (mở tab mới)</span>
                  </a>
                ) : (
                  <span className="pp-solved__name">{p?.title ?? r.data.problemId}</span>
                )}
                <span className="pp-solved__meta">
                  {r.data.via === 'codeforces' ? 'Theo Codeforces' : 'Tự đánh dấu'}
                  {topic && (
                    <>
                      {' · chủ đề '}
                      <Link to={topicHref(topic.subjectId, topic.topicId)}>
                        {topic.title}
                      </Link>
                    </>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
