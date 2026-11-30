import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import InlineText from '@/components/topic/InlineText';
import {
  MISTAKE_KINDS,
  MISTAKE_NOTE_MAX,
  type LocalStore,
  type MistakeEntry,
  type MistakeKind,
} from '@/lib/store';
import {
  MISTAKE_KIND_LABELS,
  MISTAKE_SOURCE_LABELS,
  buildManualMistake,
  filterMistakes,
  isMistakeKind,
  type MistakeFilter,
  type MistakeItem,
} from '@/lib/progressSummary';
import { topicHref, type TopicIndex } from './topicIndex';

/** Thời gian giữ nút "Hoàn tác" sau khi xóa, ms. */
const UNDO_MS = 10_000;

function formatDate(ms: number): string {
  try {
    return new Date(ms).toLocaleDateString('vi-VN');
  } catch {
    return '';
  }
}

/** Ô chọn loại lỗi dùng chung cho form thêm và form sửa. */
function KindSelect(props: {
  id: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <select
      id={props.id}
      className="pp-input"
      value={props.value}
      onChange={(e) => props.onChange(e.target.value)}
    >
      {MISTAKE_KINDS.map((k) => (
        <option key={k} value={k}>
          {MISTAKE_KIND_LABELS[k]}
        </option>
      ))}
    </select>
  );
}

/** Ô ghi chú có đếm ký tự (đếm gắn qua `aria-describedby`). */
function NoteField(props: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  label: string;
}) {
  const countId = `${props.id}-count`;
  const left = MISTAKE_NOTE_MAX - props.value.length;
  return (
    <div className="pp-field">
      <label htmlFor={props.id} className="pp-label">
        {props.label}
      </label>
      <textarea
        id={props.id}
        className="pp-input pp-textarea"
        rows={4}
        maxLength={MISTAKE_NOTE_MAX}
        value={props.value}
        aria-describedby={countId}
        onChange={(e) => props.onChange(e.target.value)}
      />
      <p id={countId} className={`pp-count${left < 100 ? ' is-low' : ''}`}>
        {props.value.length}/{MISTAKE_NOTE_MAX} ký tự
      </p>
      {/* maxLength cắt phần dán thừa mà không báo: nói rõ khi đã chạm giới hạn. */}
      <p className="pp-count is-low" role="status">
        {left <= 0
          ? `Đã đủ ${MISTAKE_NOTE_MAX} ký tự: phần dán hoặc gõ thêm sẽ bị cắt bỏ.`
          : ''}
      </p>
    </div>
  );
}

interface AddFormProps {
  index: TopicIndex;
  onSave: (entry: MistakeEntry) => string | null;
  onClose: () => void;
}

function AddForm({ index, onSave, onClose }: AddFormProps) {
  const uid = useId();
  const [kind, setKind] = useState<string>('other');
  const [topicId, setTopicId] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const firstRef = useRef<HTMLSelectElement>(null);

  useEffect(() => {
    firstRef.current?.focus();
  }, []);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const { entry, error: err } = buildManualMistake(
      { kind, topicId, note },
      Date.now(),
      (t) => index.byTopic.has(t),
    );
    if (!entry) {
      setError(err);
      return;
    }
    const saveErr = onSave(entry);
    if (saveErr) setError(saveErr);
  };

  return (
    <form className="pp-form" onSubmit={submit} noValidate aria-labelledby={`${uid}-h`}>
      <h3 id={`${uid}-h`} className="pp-form__title">
        Mục tự ghi mới
      </h3>
      <div className="pp-form__row">
        <div className="pp-field">
          <label htmlFor={`${uid}-kind`} className="pp-label">
            Loại lỗi
          </label>
          <select
            ref={firstRef}
            id={`${uid}-kind`}
            className="pp-input"
            value={kind}
            onChange={(e) => setKind(e.target.value)}
          >
            {MISTAKE_KINDS.map((k) => (
              <option key={k} value={k}>
                {MISTAKE_KIND_LABELS[k]}
              </option>
            ))}
          </select>
        </div>
        <div className="pp-field">
          <label htmlFor={`${uid}-topic`} className="pp-label">
            Chủ đề (không bắt buộc)
          </label>
          <select
            id={`${uid}-topic`}
            className="pp-input"
            value={topicId}
            onChange={(e) => setTopicId(e.target.value)}
          >
            <option value="">Không gắn chủ đề</option>
            {index.subjects.map((s) => (
              <optgroup key={s.id} label={s.title}>
                {s.topics.map((t) => (
                  <option key={t.topicId} value={t.topicId}>
                    {t.title}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>
      </div>
      <NoteField id={`${uid}-note`} label="Ghi chú" value={note} onChange={setNote} />
      {error && (
        <p className="pp-error" role="alert">
          {error}
        </p>
      )}
      <div className="pp-actions">
        <button type="submit" className="pp-btn pp-btn--primary">
          Lưu mục
        </button>
        <button type="button" className="pp-btn" onClick={onClose}>
          Hủy
        </button>
      </div>
    </form>
  );
}

interface ItemProps {
  item: MistakeItem;
  index: TopicIndex;
  subjectTitle: string | undefined;
  onUpdate: (id: string, entry: MistakeEntry) => string | null;
  onDelete: (item: MistakeItem) => void;
}

function MistakeRow({ item, index, subjectTitle, onUpdate, onDelete }: ItemProps) {
  const uid = useId();
  const [mode, setMode] = useState<'view' | 'edit' | 'confirm'>('view');
  const [kind, setKind] = useState<string>(item.entry.kind);
  const [note, setNote] = useState(item.entry.note);
  const [error, setError] = useState<string | null>(null);
  const editRef = useRef<HTMLButtonElement>(null);
  const deleteRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const prevMode = useRef(mode);

  // Đổi chế độ: đưa tiêu điểm tới chỗ hợp lý, không để rơi về đầu trang.
  useEffect(() => {
    const from = prevMode.current;
    prevMode.current = mode;
    if (mode === 'confirm') confirmRef.current?.focus();
    else if (mode === 'edit') document.getElementById(`${uid}-kind`)?.focus();
    else if (from === 'edit') editRef.current?.focus();
    else if (from === 'confirm') deleteRef.current?.focus();
  }, [mode, uid]);

  const topic = item.entry.topicId ? index.byTopic.get(item.entry.topicId) : undefined;
  const kindLabel = MISTAKE_KIND_LABELS[item.entry.kind];

  const startEdit = () => {
    setKind(item.entry.kind);
    setNote(item.entry.note);
    setError(null);
    setMode('edit');
  };

  const save = (e: FormEvent) => {
    e.preventDefault();
    if (!isMistakeKind(kind)) {
      setError('Hãy chọn loại lỗi.');
      return;
    }
    if (note.length > MISTAKE_NOTE_MAX) {
      setError(`Ghi chú dài quá ${MISTAKE_NOTE_MAX} ký tự.`);
      return;
    }
    const err = onUpdate(item.id, { ...item.entry, kind: kind as MistakeKind, note });
    if (err) setError(err);
    else setMode('view');
  };

  return (
    <li className="pp-mistake">
      <div className="pp-mistake__head">
        <span className={`pp-kind pp-kind--${item.entry.kind}`}>{kindLabel}</span>
        <h3 id={`${uid}-t`} className="pp-mistake__title">
          {topic ? (
            <Link to={topicHref(topic.subjectId, topic.topicId)}>{topic.title}</Link>
          ) : (
            'Không gắn chủ đề'
          )}
        </h3>
      </div>
      <p className="pp-mistake__meta">
        {MISTAKE_SOURCE_LABELS[item.entry.source]}
        {subjectTitle && ` · ${subjectTitle}`}
        {` · ${formatDate(item.updatedAt)}`}
      </p>

      {mode === 'edit' ? (
        <form className="pp-form pp-form--inline" onSubmit={save} noValidate>
          <div className="pp-field">
            <label htmlFor={`${uid}-kind`} className="pp-label">
              Loại lỗi
            </label>
            <KindSelect id={`${uid}-kind`} value={kind} onChange={setKind} />
          </div>
          <NoteField
            id={`${uid}-note`}
            label="Ghi chú"
            value={note}
            onChange={setNote}
          />
          {error && (
            <p className="pp-error" role="alert">
              {error}
            </p>
          )}
          <div className="pp-actions">
            <button type="submit" className="pp-btn pp-btn--primary">
              Lưu
            </button>
            <button type="button" className="pp-btn" onClick={() => setMode('view')}>
              Hủy
            </button>
          </div>
        </form>
      ) : (
        <>
          {item.entry.note ? (
            <p className="pp-mistake__note">
              <InlineText text={item.entry.note} />
            </p>
          ) : (
            <p className="pp-mistake__note is-empty">Chưa có ghi chú.</p>
          )}
          {mode === 'confirm' ? (
            <div className="pp-confirm" role="group" aria-labelledby={`${uid}-q`}>
              <p id={`${uid}-q`} className="pp-confirm__q">
                Xóa mục này khỏi sổ lỗi?
              </p>
              <div className="pp-actions">
                <button
                  ref={confirmRef}
                  type="button"
                  className="pp-btn pp-btn--danger"
                  onClick={() => onDelete(item)}
                >
                  Xóa mục
                </button>
                <button
                  type="button"
                  className="pp-btn"
                  onClick={() => setMode('view')}
                >
                  Giữ lại
                </button>
              </div>
            </div>
          ) : (
            <div className="pp-actions">
              <button
                ref={editRef}
                type="button"
                className="pp-btn"
                onClick={startEdit}
              >
                Sửa<span className="visually-hidden"> mục {kindLabel}</span>
              </button>
              <button
                ref={deleteRef}
                type="button"
                className="pp-btn"
                onClick={() => setMode('confirm')}
              >
                Xóa<span className="visually-hidden"> mục {kindLabel}</span>
              </button>
            </div>
          )}
        </>
      )}
    </li>
  );
}

interface MistakeLogProps {
  store: LocalStore | null;
  items: MistakeItem[];
  index: TopicIndex;
  onChange: () => void;
}

/**
 * Sổ lỗi cá nhân: lọc theo loại và chuyên đề, thêm mục tự ghi, sửa, xóa mềm
 * có hoàn tác.
 */
export default function MistakeLog({ store, items, index, onChange }: MistakeLogProps) {
  const uid = useId();
  const [filter, setFilter] = useState<MistakeFilter>({ kind: 'all', subject: 'all' });
  const [adding, setAdding] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [undo, setUndo] = useState<{ id: string; entry: MistakeEntry } | null>(null);
  const addBtnRef = useRef<HTMLButtonElement>(null);
  const noticeRef = useRef<HTMLDivElement>(null);

  const shown = useMemo(() => filterMistakes(items, filter), [items, filter]);
  const subjectTitle = useMemo(
    () => new Map(index.subjects.map((s) => [s.id, s.title])),
    [index],
  );

  // "Hoàn tác" chỉ giữ một lúc rồi tự ẩn.
  useEffect(() => {
    if (!undo) return;
    const t = window.setTimeout(() => setUndo(null), UNDO_MS);
    return () => window.clearTimeout(t);
  }, [undo]);

  const fail = 'Không lưu được trên máy này (bộ nhớ trình duyệt bị chặn hoặc đã đầy).';

  const add = (entry: MistakeEntry): string | null => {
    if (!store) return fail;
    try {
      store.create('mistakes', entry);
    } catch {
      return fail;
    }
    setAdding(false);
    setUndo(null);
    setNotice('Đã thêm một mục vào sổ lỗi.');
    onChange();
    window.setTimeout(() => addBtnRef.current?.focus(), 0);
    return null;
  };

  const update = (id: string, entry: MistakeEntry): string | null => {
    if (!store) return fail;
    try {
      store.put('mistakes', id, entry);
    } catch {
      return fail;
    }
    setNotice('Đã lưu thay đổi.');
    onChange();
    return null;
  };

  const remove = (item: MistakeItem) => {
    let ok = false;
    try {
      ok = !!store && store.remove('mistakes', item.id);
    } catch {
      ok = false;
    }
    if (ok) {
      setUndo({ id: item.id, entry: item.entry });
      setNotice('Đã xóa một mục.');
      onChange();
    } else {
      setNotice('Không xóa được mục này. Hãy thử tải lại trang.');
    }
    // Mục vừa xóa biến mất: giữ tiêu điểm ở thông báo để bàn phím không bị lạc.
    window.setTimeout(() => noticeRef.current?.focus(), 0);
  };

  const restore = () => {
    if (!undo || !store) return;
    try {
      store.put('mistakes', undo.id, undo.entry);
      setNotice('Đã khôi phục mục vừa xóa.');
    } catch {
      setNotice('Không khôi phục được mục này.');
    }
    setUndo(null);
    onChange();
  };

  const kindId = `${uid}-fkind`;
  const subjId = `${uid}-fsubj`;
  const hasNone = items.some((m) => m.subjectId === undefined);

  return (
    <div className="pp-log">
      <div className="pp-log__bar">
        <button
          ref={addBtnRef}
          type="button"
          className="pp-btn pp-btn--primary"
          aria-expanded={adding}
          aria-controls={`${uid}-form`}
          onClick={() => setAdding((v) => !v)}
        >
          {adding ? 'Đóng form' : 'Thêm mục tự ghi'}
        </button>
      </div>

      <div id={`${uid}-form`}>
        {adding && (
          <AddForm
            index={index}
            onSave={add}
            onClose={() => {
              setAdding(false);
              addBtnRef.current?.focus();
            }}
          />
        )}
      </div>

      <div ref={noticeRef} tabIndex={-1} className="pp-notice" role="status">
        {notice && (
          <>
            <span>{notice}</span>
            {undo && (
              <button type="button" className="pp-btn pp-btn--link" onClick={restore}>
                Hoàn tác
              </button>
            )}
          </>
        )}
      </div>

      {items.length === 0 ? (
        <p className="pp-empty">
          Sổ lỗi đang trống: mỗi câu trả lời sai ở phần câu hỏi cuối bài sẽ tự ghi vào
          đây, và em có thể bấm “Thêm mục tự ghi” để ghi lỗi của riêng mình.
        </p>
      ) : (
        <>
          <div className="pp-filters" role="group" aria-label="Lọc sổ lỗi">
            <div className="pp-field">
              <label htmlFor={kindId} className="pp-label">
                Loại lỗi
              </label>
              <select
                id={kindId}
                className="pp-input"
                value={filter.kind}
                onChange={(e) => {
                  const v = e.target.value;
                  setFilter((f) => ({ ...f, kind: isMistakeKind(v) ? v : 'all' }));
                }}
              >
                <option value="all">Tất cả loại</option>
                {MISTAKE_KINDS.map((k) => (
                  <option key={k} value={k}>
                    {MISTAKE_KIND_LABELS[k]}
                  </option>
                ))}
              </select>
            </div>
            <div className="pp-field">
              <label htmlFor={subjId} className="pp-label">
                Chuyên đề
              </label>
              <select
                id={subjId}
                className="pp-input"
                value={filter.subject}
                onChange={(e) => setFilter((f) => ({ ...f, subject: e.target.value }))}
              >
                <option value="all">Tất cả chuyên đề</option>
                {index.subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
                {hasNone && <option value="none">Không gắn chủ đề</option>}
              </select>
            </div>
          </div>
          <p className="pp-count-line" aria-live="polite">
            Đang hiện {shown.length}/{items.length} mục, mới nhất trước.
          </p>
          {shown.length === 0 ? (
            <p className="pp-empty">Không có mục nào khớp bộ lọc; hãy chọn “Tất cả”.</p>
          ) : (
            <ul className="pp-mistakes">
              {shown.map((m) => (
                <MistakeRow
                  key={m.id}
                  item={m}
                  index={index}
                  subjectTitle={m.subjectId ? subjectTitle.get(m.subjectId) : undefined}
                  onUpdate={update}
                  onDelete={remove}
                />
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
