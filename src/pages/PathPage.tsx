import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { Link } from 'react-router-dom';
import { useNextStudy } from '@/components/layout/nextStudy';
import Breadcrumb from '@/components/ui/Breadcrumb';
import InlineText from '@/components/topic/InlineText';
import { subjects } from '@/content/subjects';
import {
  EMPTY_FORM,
  EXAM_LABEL,
  FORM_SUBJECTS,
  GRADE_MAX,
  GRADE_MIN,
  LEVEL_LABEL,
  PACE_LABEL,
  buildDiagnostic,
  clearProfile,
  getDiagnosticQuestions,
  profileToForm,
  readProfile,
  scoreDiagnostic,
  sortKnown,
  splitPrompt,
  stageGroups,
  suggestKnown,
  topicInfo,
  validateForm,
  writeProfile,
  type DiagnosticResult,
  type ExamTarget,
  type LearnerProfile,
  type Pace,
  type ProfileBase,
  type ProfileErrors,
  type ProfileField,
  type ProfileForm,
} from '@/lib/learnerProfile';
import PathSchedule from './PathSchedule';
import './PathPage.css';

type Step = 'form' | 'diag' | 'result';

const STEPS: { id: Step; label: string }[] = [
  { id: 'form', label: 'Thông tin' },
  { id: 'diag', label: 'Bài chẩn đoán' },
  { id: 'result', label: 'Kết quả' },
];

const FIELD_ORDER: ProfileField[] = [
  'exam',
  'grade',
  'weeks',
  'hoursPerWeek',
  'pace',
  'known',
];

/** Tên ngắn của từng câu trong biểu mẫu, dùng ở danh sách lỗi. */
const FIELD_LABEL: Record<ProfileField, string> = {
  exam: 'Câu 1: kỳ thi mục tiêu',
  grade: 'Câu 2: lớp đang học',
  weeks: 'Câu 3: số tuần tới kỳ thi',
  hoursPerWeek: 'Câu 4: số giờ mỗi tuần',
  pace: 'Câu 5: tốc độ học',
  known: 'Câu 6: những phần đã học',
};

const EXAMS = Object.keys(EXAM_LABEL) as ExamTarget[];
const PACES = Object.keys(PACE_LABEL) as Pace[];
const GRADES = Array.from({ length: GRADE_MAX - GRADE_MIN + 1 }, (_, i) => GRADE_MIN + i);

const subjectTitle = (id: string) => subjects.find((s) => s.id === id)?.title ?? id;
const topicTitle = (key: string) => topicInfo(key)?.topicTitle ?? key;

/** Gom khóa chủ đề theo chuyên đề, giữ thứ tự học. */
function groupBySubject(keys: readonly string[]): { subject: string; keys: string[] }[] {
  const out: { subject: string; keys: string[] }[] = [];
  for (const k of keys) {
    const s = k.split('/')[0];
    const last = out[out.length - 1];
    if (last && last.subject === s) last.keys.push(k);
    else out.push({ subject: s, keys: [k] });
  }
  return out;
}

function formatDate(iso: string): string {
  try {
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('vi-VN');
  } catch {
    return '';
  }
}

/** Đề câu hỏi: chữ có định dạng nội dòng, code nhiều lệnh thành khối cuộn ngang. */
function Prompt({ text }: { text: string }) {
  return (
    <>
      {splitPrompt(text).map((p, i) =>
        p.kind === 'text' ? (
          <p key={i}>
            <InlineText text={p.text} />
          </p>
        ) : (
          <pre key={i} className="lp-code" tabIndex={0} role="region" aria-label="Đoạn code">
            <code>{p.code}</code>
          </pre>
        ),
      )}
    </>
  );
}

// ---------- Chỉ báo tiến trình ----------

function Progress({ step }: { step: Step }) {
  const at = STEPS.findIndex((s) => s.id === step);
  return (
    <ol className="lp-progress" aria-label="Các bước">
      {STEPS.map((s, i) => {
        const state = i < at ? 'is-done' : i === at ? 'is-current' : '';
        return (
          <li
            key={s.id}
            className={`lp-progress__item ${state}`}
            aria-current={i === at ? 'step' : undefined}
          >
            <span className="lp-progress__no" aria-hidden="true">
              {i < at ? '✓' : i + 1}
            </span>
            <span>
              <span className="visually-hidden">Bước {i + 1}: </span>
              <span className="lp-progress__label">{s.label}</span>
              {i < at && <span className="visually-hidden"> (đã xong)</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

// ---------- Bước 1: biểu mẫu ----------

/**
 * Một chặng dạng `<details>` đóng sẵn: summary có tên chặng, số bài đã chọn và
 * nút chọn cả nhóm (chặn nổi bọt để bấm nút không đóng/mở nhóm).
 */
function StageDetails({
  title,
  topics,
  known,
  onChange,
}: {
  title: string;
  topics: { key: string; title: string }[];
  known: string[];
  onChange: (keys: string[], on: boolean) => void;
}) {
  const keys = topics.map((t) => t.key);
  const count = keys.filter((k) => known.includes(k)).length;
  const all = count === keys.length;
  const toggleAll = (e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    onChange(keys, !all);
  };
  return (
    <details className="lp-stage">
      <summary className="lp-stage__summary">
        <span className="lp-stage__title">{title}</span>
        <span className="lp-stage__count">
          đã chọn {count}/{keys.length}
        </span>
        <button
          type="button"
          className="lp-mini-btn"
          aria-label={`${all ? 'Bỏ chọn' : 'Chọn'} cả nhóm ${title}`}
          onClick={toggleAll}
        >
          {all ? 'Bỏ chọn cả nhóm' : 'Chọn cả nhóm'}
        </button>
      </summary>
      <div className="lp-stage__topics">
        {topics.map((t) => (
          <label key={t.key} className="lp-check">
            <input
              type="checkbox"
              checked={known.includes(t.key)}
              aria-label={t.title}
              onChange={(e) => onChange([t.key], e.target.checked)}
            />
            <span>{t.title}</span>
          </label>
        ))}
      </div>
    </details>
  );
}

interface FormStepProps {
  form: ProfileForm;
  errors: ProfileErrors;
  onChange: (patch: Partial<ProfileForm>) => void;
  onSubmit: () => void;
}

function FormStep({ form, errors, onChange, onSubmit }: FormStepProps) {
  const uid = useId();
  const id = (f: string) => `${uid}-${f}`;
  const errId = (f: ProfileField) => `${uid}-${f}-err`;
  const groups = useMemo(
    () => FORM_SUBJECTS.map((s) => ({ subject: s, stages: stageGroups(s) })),
    [],
  );
  const errorFields = FIELD_ORDER.filter((f) => errors[f]);

  const describedBy = (f: ProfileField, hint?: string) =>
    [hint, errors[f] ? errId(f) : undefined].filter(Boolean).join(' ') || undefined;

  const err = (f: ProfileField) =>
    errors[f] ? (
      <p id={errId(f)} className="lp-error">
        {errors[f]}
      </p>
    ) : null;

  const card = (f: ProfileField) => `lp-field lp-card${errors[f] ? ' has-error' : ''}`;

  const setKnown = (keys: string[], on: boolean) => {
    const set = new Set(form.known);
    for (const k of keys) {
      if (on) set.add(k);
      else set.delete(k);
    }
    onChange({ known: sortKnown(set) });
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit();
  };

  return (
    <form className="lp-form" noValidate onSubmit={submit}>
      {errorFields.length > 0 && (
        <div className="lp-error-summary" role="alert">
          <p className="lp-error-summary__title">
            Còn {errorFields.length} câu cần sửa:
          </p>
          <ul>
            {errorFields.map((f) => (
              <li key={f}>
                {/* HashRouter: không đổi hash, chỉ đưa tiêu điểm tới ô. */}
                <a
                  href={`#${id(f)}`}
                  onClick={(e) => {
                    e.preventDefault();
                    document.getElementById(id(f))?.focus();
                  }}
                >
                  {FIELD_LABEL[f]}
                </a>
                : {errors[f]}
              </li>
            ))}
          </ul>
        </div>
      )}

      <fieldset className={card('exam')}>
        <legend className="lp-q">1. Kỳ thi sẽ dự là kỳ nào?</legend>
        <div className="lp-seg" role="presentation">
          {EXAMS.map((ex, i) => (
            <label key={ex} className="lp-seg__opt">
              <input
                id={i === 0 ? id('exam') : undefined}
                type="radio"
                name={`${uid}-exam`}
                value={ex}
                checked={form.exam === ex}
                aria-invalid={errors.exam ? true : undefined}
                aria-describedby={describedBy('exam')}
                onChange={() => onChange({ exam: ex })}
              />
              <span>{SEG_LABEL[ex]}</span>
            </label>
          ))}
        </div>
        {err('exam')}
      </fieldset>

      {/* Ba câu ngắn (2–4) chung một lưới ở màn rộng; thứ tự DOM giữ nguyên. */}
      <div className="lp-short-qs">
        <div className={card('grade')}>
          <label htmlFor={id('grade')} className="lp-q">
            2. Đang học lớp mấy?
          </label>
          <select
            id={id('grade')}
            className="lp-input lp-input--short"
            value={form.grade}
            aria-invalid={errors.grade ? true : undefined}
            aria-describedby={describedBy('grade')}
            onChange={(e) => onChange({ grade: e.target.value })}
          >
            <option value="">Chọn lớp</option>
            {GRADES.map((g) => (
              <option key={g} value={String(g)}>
                Lớp {g}
              </option>
            ))}
          </select>
          {err('grade')}
        </div>

        <div className={card('weeks')}>
          <label htmlFor={id('weeks')} className="lp-q">
            3. Còn bao nhiêu tuần nữa tới kỳ thi?
          </label>
          <p id={id('weeks-hint')} className="lp-hint">
            Ước chừng cũng được, ví dụ còn 3 tháng thì nhập 12.
          </p>
          <input
            id={id('weeks')}
            className="lp-input lp-input--short"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={form.weeks}
            aria-invalid={errors.weeks ? true : undefined}
            aria-describedby={describedBy('weeks', id('weeks-hint'))}
            onChange={(e) => onChange({ weeks: e.target.value })}
          />
          {err('weeks')}
        </div>

        <div className={card('hoursPerWeek')}>
          <label htmlFor={id('hoursPerWeek')} className="lp-q">
            4. Mỗi tuần dành được bao nhiêu giờ để học?
          </label>
          <p id={id('hours-hint')} className="lp-hint">
            Tính cả giờ đọc bài và giờ làm bài tập, ví dụ 6.
          </p>
          <input
            id={id('hoursPerWeek')}
            className="lp-input lp-input--short"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            value={form.hoursPerWeek}
            aria-invalid={errors.hoursPerWeek ? true : undefined}
            aria-describedby={describedBy('hoursPerWeek', id('hours-hint'))}
            onChange={(e) => onChange({ hoursPerWeek: e.target.value })}
          />
          {err('hoursPerWeek')}
        </div>
      </div>

      <fieldset className={card('pace')}>
        <legend className="lp-q">5. Học bài mới nhanh hay chậm?</legend>
        <div className="lp-options">
          {PACES.map((p, i) => (
            <label key={p} className="lp-option">
              <input
                id={i === 0 ? id('pace') : undefined}
                type="radio"
                name={`${uid}-pace`}
                value={p}
                checked={form.pace === p}
                aria-invalid={errors.pace ? true : undefined}
                aria-describedby={describedBy('pace')}
                onChange={() => onChange({ pace: p })}
              />
              <span>{PACE_LABEL[p]}</span>
            </label>
          ))}
        </div>
        {err('pace')}
      </fieldset>

      <fieldset
        className={`${card('known')} lp-known-card`}
        aria-describedby={describedBy('known', id('known-hint'))}
      >
        <legend className="lp-q">6. Đã học những phần nào?</legend>
        <p id={id('known-hint')} className="lp-hint">
          Mở từng nhóm và chỉ tích bài đã học, tự làm được bài tập. Mới bắt đầu thì
          để trống.
        </p>
        {groups.map(({ subject, stages }, gi) => (
          <div key={subject} className="lp-known">
            <h3 className="lp-known__subject" id={gi === 0 ? id('known') : undefined} tabIndex={-1}>
              {subjectTitle(subject)}
            </h3>
            {stages.map((g) => (
              <StageDetails
                key={g.id}
                title={g.title}
                topics={g.topics}
                known={form.known}
                onChange={setKnown}
              />
            ))}
          </div>
        ))}
        <p className="lp-hint" aria-live="polite">
          Đã tích {form.known.length} bài.
        </p>
        {err('known')}
      </fieldset>

      <div className="lp-row">
        <button type="submit" className="lp-btn">
          Tiếp: làm bài chẩn đoán
        </button>
      </div>
    </form>
  );
}

// ---------- Bước 2: bài chẩn đoán ----------

interface DiagStepProps {
  answers: (number | null | undefined)[];
  index: number;
  onAnswer: (i: number, a: number | null) => void;
  onMove: (i: number) => void;
  /** Nộp bài; `last` là lựa chọn câu cuối nếu vừa đổi ở cùng lần bấm. */
  onFinish: (last?: number | null) => void;
  onSkip: () => void;
}

function DiagStep({ answers, index, onAnswer, onMove, onFinish, onSkip }: DiagStepProps) {
  const questions = getDiagnosticQuestions();
  const uid = useId();
  const q = questions[index];
  if (!q) return null;
  const picked = answers[index];
  const isLast = index === questions.length - 1;
  const promptId = `${uid}-prompt`;

  return (
    <div className="lp-diag">
      <p className="lp-hint">
        Mười câu từ dễ tới khó. Đáp án chỉ hiện sau khi làm xong cả bài. Chưa học tới
        phần nào thì bấm “Chưa học phần này”, không cần đoán.
      </p>
      {/* legend chỉ chứa số câu; đề (có thể có khối code) nối vào qua aria-describedby. */}
      <fieldset className="lp-card lp-question" aria-describedby={promptId}>
        <legend className="lp-question__no">
          Câu {index + 1}/{questions.length}
        </legend>
        <div id={promptId} className="lp-question__prompt">
          <Prompt text={q.prompt} />
        </div>
        <div className="lp-choices">
          {q.choices.map((c, k) => (
            <label key={k} className={`lp-choice${picked === k ? ' is-picked' : ''}`}>
              <input
                type="radio"
                name={`${uid}-q${index}`}
                value={k}
                checked={picked === k}
                onChange={() => onAnswer(index, k)}
              />
              <span className="lp-choice__text">
                <InlineText text={c} />
              </span>
              {picked === k && (
                <span className="lp-choice__mark" aria-hidden="true">
                  ●
                </span>
              )}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="lp-row">
        <button
          type="button"
          className="lp-btn"
          disabled={picked == null}
          onClick={() => (isLast ? onFinish() : onMove(index + 1))}
        >
          {isLast ? 'Nộp bài, xem kết quả' : 'Câu tiếp'}
        </button>
        <button
          type="button"
          className="lp-btn lp-btn--ghost"
          onClick={() => {
            onAnswer(index, null);
            // Câu cuối: truyền thẳng lựa chọn vì state chưa kịp cập nhật.
            if (isLast) onFinish(null);
            else onMove(index + 1);
          }}
        >
          Chưa học phần này
        </button>
        {index > 0 && (
          <button
            type="button"
            className="lp-btn lp-btn--ghost"
            onClick={() => onMove(index - 1)}
          >
            Câu trước
          </button>
        )}
      </div>
      {picked == null && <p className="lp-hint">Chọn một đáp án để sang câu tiếp.</p>}
      <div className="lp-skip">
        <button type="button" className="lp-link-btn" onClick={onSkip}>
          Bỏ qua cả bài chẩn đoán
        </button>
        <span className="lp-hint">
          Khi đó lộ trình chỉ dựa vào những bài đã tích ở bước 1.
        </span>
      </div>
    </div>
  );
}

// ---------- Bước 3: kết quả ----------

function DiagnosticReview({ diagnostic }: { diagnostic: DiagnosticResult }) {
  const questions = getDiagnosticQuestions();
  const { correct } = scoreDiagnostic(questions, diagnostic.answers);
  const ok = correct.filter(Boolean).length;
  return (
    <details className="lp-card lp-review-box">
      <summary className="lp-review-box__summary">
        Xem lại {questions.length} câu: đúng {ok}, sai {questions.length - ok}
      </summary>
      <ol className="lp-review">
        {questions.map((q, i) => {
          const right = correct[i];
          const a = diagnostic.answers[i];
          return (
            <li key={q.id} className={`lp-review__item ${right ? 'is-correct' : 'is-wrong'}`}>
              <p className="lp-review__head">
                <span className="lp-review__mark" aria-hidden="true">
                  {right ? '✓' : '✕'}
                </span>
                <span>
                  Câu {i + 1} · mức {q.level}: {right ? 'đúng' : 'sai'}
                </span>
              </p>
              <Prompt text={q.prompt} />
              {!right && (
                <p className="lp-review__line">
                  {a == null ? (
                    'Chưa học phần này.'
                  ) : (
                    <>
                      Đã chọn: <InlineText text={q.choices[a] ?? ''} />
                    </>
                  )}
                </p>
              )}
              <p className="lp-review__line">
                Đáp án: <InlineText text={q.choices[q.answer]} />
              </p>
              <p className="lp-review__explain">
                <InlineText text={q.explain} />
              </p>
            </li>
          );
        })}
      </ol>
    </details>
  );
}

/** Tóm tắt một nhóm chủ đề: vài tên đầu và số còn lại. */
function shortList(keys: string[], max = 3): string {
  const names = keys.slice(0, max).map(topicTitle);
  const rest = keys.length - names.length;
  return rest > 0 ? `${names.join('; ')} và ${rest} phần khác` : names.join('; ');
}

interface ResultStepProps {
  diagnostic: DiagnosticResult | null;
  candidates: string[];
  known: string[];
  onToggle: (key: string, on: boolean) => void;
  onSave: () => void;
  onBack: () => void;
}

function ResultStep({
  diagnostic,
  candidates,
  known,
  onToggle,
  onSave,
  onBack,
}: ResultStepProps) {
  const total = getDiagnosticQuestions().length;
  const [editing, setEditing] = useState(false);
  const editId = useId();
  const keptBySubject = groupBySubject(known);
  return (
    <div className="lp-result">
      <section className="lp-card lp-score" aria-labelledby="lp-score-h">
        <h3 id="lp-score-h" className="lp-h3">
          {diagnostic ? 'Bài chẩn đoán' : 'Chưa làm bài chẩn đoán'}
        </h3>
        {diagnostic ? (
          <>
            <p className="lp-score__line">
              <span className="lp-score__big">
                {diagnostic.score}/{total}
              </span>
              <span className="lp-score__unit">câu đúng</span>
              <span className="lp-score__level">mức {diagnostic.level}/5</span>
            </p>
            <p className="lp-score__label">{LEVEL_LABEL[diagnostic.level]}.</p>
            <p className="lp-hint">
              Mức là mức cao nhất mà ở mọi mức từ 1 tới đó đều đúng ít nhất hai phần ba số
              câu.
            </p>
          </>
        ) : (
          <p className="lp-muted">
            Danh sách bên dưới lấy từ những bài đã tích ở bước 1.
          </p>
        )}

        <h3 className="lp-h3 lp-known-h">Những phần đã vững</h3>
        {candidates.length === 0 ? (
          <p className="lp-muted">
            Chưa có phần nào. Lộ trình sẽ bắt đầu từ bài đầu tiên của Lập trình C++ cơ
            bản.
          </p>
        ) : (
          <>
            {known.length === 0 ? (
              <p className="lp-muted">Đã bỏ tích hết.</p>
            ) : (
              <ul className="lp-known-sum">
                {keptBySubject.map((g) => (
                  <li key={g.subject}>
                    <strong>
                      {subjectTitle(g.subject)}: {g.keys.length} phần.
                    </strong>{' '}
                    <span className="lp-muted">{shortList(g.keys)}</span>
                  </li>
                ))}
              </ul>
            )}
            <button
              type="button"
              className="lp-btn lp-btn--ghost lp-btn--fit"
              aria-expanded={editing}
              aria-controls={editId}
              onClick={() => setEditing((v) => !v)}
            >
              {editing ? 'Xong' : 'Sửa danh sách'}
            </button>
            {editing && (
              <div id={editId} className="lp-edit">
                <p className="lp-hint">
                  Bỏ tích phần nào còn chưa chắc. Muốn thêm bài nền tảng thì quay lại
                  bước 1.
                </p>
                {groupBySubject(candidates).map((g) => (
                  <fieldset key={g.subject} className="lp-group">
                    <legend className="lp-group__title">{subjectTitle(g.subject)}</legend>
                    <div className="lp-stage__topics">
                      {g.keys.map((k) => (
                        <label key={k} className="lp-check">
                          <input
                            type="checkbox"
                            checked={known.includes(k)}
                            aria-label={topicTitle(k)}
                            onChange={(e) => onToggle(k, e.target.checked)}
                          />
                          <span>{topicTitle(k)}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                ))}
              </div>
            )}
            <p className="lp-hint" aria-live="polite">
              Giữ {known.length}/{candidates.length} phần.
            </p>
          </>
        )}

        <div className="lp-row">
          <button type="button" className="lp-btn" onClick={onSave}>
            Lưu hồ sơ học
          </button>
          <button type="button" className="lp-btn lp-btn--ghost" onClick={onBack}>
            Sửa thông tin ở bước 1
          </button>
        </div>
      </section>

      {diagnostic && <DiagnosticReview diagnostic={diagnostic} />}
    </div>
  );
}

// ---------- Hồ sơ đã lưu ----------

function SavedProfile({
  profile,
  stored,
  onRedo,
  children,
}: {
  profile: LearnerProfile;
  stored: boolean;
  onRedo: () => void;
  /** Khối lịch học, đặt ngay dưới nút "Học tiếp", trên lưới hồ sơ. */
  children?: ReactNode;
}) {
  const [confirming, setConfirming] = useState(false);
  const confirmRef = useRef<HTMLParagraphElement>(null);
  const d = profile.diagnostic;
  const date = d ? formatDate(d.at) : '';
  const next = useNextStudy(profile);

  useEffect(() => {
    if (confirming) confirmRef.current?.focus();
  }, [confirming]);

  return (
    <section className="lp-section" aria-labelledby="lp-saved-h">
      <h2 id="lp-saved-h" className="lp-h2" tabIndex={-1}>
        Hồ sơ học
      </h2>
      {!stored && (
        <p className="lp-error" role="status">
          Trình duyệt không cho lưu, hồ sơ này sẽ mất khi đóng trang.
        </p>
      )}
      <div className="lp-row">
        {next ? (
          <Link to={next.href} className="lp-btn">
            Học tiếp: {next.title}
          </Link>
        ) : (
          <Link to="/de-thi" className="lp-btn">
            Đã vững hết, sang Kho đề
          </Link>
        )}
        <button
          type="button"
          className="lp-btn lp-btn--ghost"
          aria-expanded={confirming}
          onClick={() => setConfirming(true)}
        >
          Làm lại
        </button>
      </div>
      {confirming && (
        <div className="lp-confirm" role="group" aria-label="Xác nhận làm lại">
          <p ref={confirmRef} tabIndex={-1}>
            Làm lại sẽ xóa hồ sơ đang lưu, kể cả kết quả chẩn đoán. Chắc chắn chứ?
          </p>
          <div className="lp-row">
            <button type="button" className="lp-btn lp-btn--danger" onClick={onRedo}>
              Xóa và làm lại
            </button>
            <button
              type="button"
              className="lp-btn lp-btn--ghost"
              onClick={() => setConfirming(false)}
            >
              Thôi, giữ hồ sơ
            </button>
          </div>
        </div>
      )}
      <div className="lp-saved">
      <div className="lp-saved__main">{children}</div>
      <aside className="lp-saved__aside" aria-label="Tóm tắt tiến độ">
      <dl className="lp-card lp-summary">
        <div>
          <dt>Kỳ thi</dt>
          <dd>{EXAM_LABEL[profile.exam]}</dd>
        </div>
        <div>
          <dt>Lớp</dt>
          <dd>{profile.grade}</dd>
        </div>
        <div>
          <dt>Còn lại</dt>
          <dd>{profile.weeks} tuần</dd>
        </div>
        <div>
          <dt>Mỗi tuần</dt>
          <dd>{profile.hoursPerWeek} giờ</dd>
        </div>
        <div>
          <dt>Tốc độ</dt>
          <dd>{PACE_LABEL[profile.pace]}</dd>
        </div>
        <div>
          <dt>Chẩn đoán</dt>
          <dd>
            {d
              ? `Đúng ${d.score}/${d.answers.length} câu, mức ${d.level}/5${date ? ` (${date})` : ''}`
              : 'Chưa làm'}
          </dd>
        </div>
      </dl>
      <section className="lp-card lp-section" aria-labelledby="lp-saved-known-h">
        <h3 id="lp-saved-known-h" className="lp-h3">
          Đã vững {profile.known.length} phần
        </h3>
        {profile.known.length === 0 ? (
          <p className="lp-muted">Chưa có phần nào.</p>
        ) : (
          groupBySubject(profile.known).map((g) => (
            <details key={g.subject} className="lp-group">
              <summary className="lp-group__title">
                {subjectTitle(g.subject)}: {g.keys.length} phần
              </summary>
              <ul className="lp-bullets">
                {g.keys.map((k) => (
                  <li key={k}>{topicTitle(k)}</li>
                ))}
              </ul>
            </details>
          ))
        )}
      </section>
      </aside>
      </div>
    </section>
  );
}

/** Nhãn ngắn trên bộ chọn kỳ thi dạng phân đoạn. */
const SEG_LABEL: Record<(typeof EXAMS)[number], string> = {
  hsg9: 'HSG lớp 9',
  hsg12: 'HSG THPT',
  voi: 'HSG Quốc gia (VOI)',
};

// ---------- Trang ----------

const STEP_TITLE: Record<Step, string> = {
  form: 'Bước 1: Thông tin học',
  diag: 'Bước 2: Bài chẩn đoán',
  result: 'Bước 3: Kết quả',
};

/**
 * Trang "Lộ trình học" (`/lo-trinh`): biểu mẫu 6 câu, bài chẩn đoán 10 câu và
 * kết quả, lưu thành hồ sơ học cục bộ. Đã có hồ sơ thì hiện hồ sơ và bài học tiếp.
 */
export default function PathPage() {
  const questions = getDiagnosticQuestions();
  const [saved, setSaved] = useState<LearnerProfile | null>(() => readProfile());
  const [stored, setStored] = useState(true);
  const [flow, setFlow] = useState(() => saved === null);
  const [step, setStep] = useState<Step>('form');
  const [form, setForm] = useState<ProfileForm>(EMPTY_FORM);
  const [errors, setErrors] = useState<ProfileErrors>({});
  const [base, setBase] = useState<ProfileBase | null>(null);
  const [answers, setAnswers] = useState<(number | null | undefined)[]>([]);
  const [index, setIndex] = useState(0);
  const [diagnostic, setDiagnostic] = useState<DiagnosticResult | null>(null);
  const [candidates, setCandidates] = useState<string[]>([]);
  const [known, setKnown] = useState<string[]>([]);
  const headRef = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  useEffect(() => {
    // Trả lại tiêu đề cũ khi rời trang, vì các trang khác không tự đặt tiêu đề.
    const prev = document.title;
    document.title = 'Lộ trình học · MTR.IT';
    return () => {
      document.title = prev;
    };
  }, []);

  // Đổi bước, đổi câu hay lưu xong: đưa tiêu điểm tới tiêu đề mới (không ở lần dựng đầu).
  useEffect(() => {
    if (!moved.current) return;
    if (flow) headRef.current?.focus();
    else document.getElementById('lp-saved-h')?.focus();
  }, [flow, step, index]);

  const go = (s: Step) => {
    moved.current = true;
    setStep(s);
  };

  const submitForm = () => {
    const { errors: errs, value } = validateForm(form);
    setErrors(errs);
    if (!value) {
      const first = FIELD_ORDER.find((f) => errs[f]);
      // Ô sai đầu tiên: id do useId sinh, tìm theo phần đuôi.
      if (first) document.querySelector<HTMLElement>(`.lp-form [id$="-${first}"]`)?.focus();
      return;
    }
    setBase(value);
    setAnswers((a) => (a.length === questions.length ? a : questions.map(() => undefined)));
    setIndex(0);
    go('diag');
  };

  const enterResult = (diag: DiagnosticResult | null, b: ProfileBase) => {
    const suggested = diag ? suggestKnown(questions, diag.answers, diag.level) : [];
    const all = sortKnown([...b.known, ...suggested]);
    setDiagnostic(diag);
    setCandidates(all);
    setKnown(all);
    go('result');
  };

  const finishDiag = (last?: number | null) => {
    if (!base) return;
    const full = questions.map((_, i) =>
      i === questions.length - 1 && last !== undefined ? last : (answers[i] ?? null),
    );
    enterResult(buildDiagnostic(questions, full), base);
  };

  const skipDiag = () => {
    if (base) enterResult(null, base);
  };

  const save = () => {
    if (!base) return;
    const profile: LearnerProfile = { ...base, known: sortKnown(known) };
    if (diagnostic) profile.diagnostic = diagnostic;
    setStored(writeProfile(profile));
    setSaved(profile);
    moved.current = true;
    setFlow(false);
  };

  const redo = () => {
    // Đã xác nhận: xóa hồ sơ lưu, điền sẵn biểu mẫu từ hồ sơ cũ cho đỡ gõ lại.
    if (saved) setForm(profileToForm(saved));
    else setForm(EMPTY_FORM);
    clearProfile();
    setSaved(null);
    setErrors({});
    setAnswers([]);
    setDiagnostic(null);
    moved.current = true;
    setStep('form');
    setFlow(true);
  };

  return (
    <div className={flow ? 'container lp' : 'container lp lp--wide'}>
      <header className="lp-head">
        <Breadcrumb items={[{ label: 'Trang chủ', to: '/' }, { label: 'Lộ trình học' }]} />
        <span className="lp-eyebrow rise">Lộ trình theo kỳ thi</span>
        <h1 className="lp-title rise d1">Lộ trình học</h1>
        <p className="lp-lead rise d2">
          Chọn kỳ thi sẽ dự, trả lời vài câu về quỹ thời gian rồi làm bài chẩn đoán mười
          câu để xếp thứ tự chuyên đề và lịch học từng tuần. Hồ sơ chỉ lưu trong trình
          duyệt này.
        </p>
      </header>

      {flow ? (
        <section className="lp-section" aria-labelledby="lp-step-h">
          <Progress step={step} />
          <h2 id="lp-step-h" ref={headRef} tabIndex={-1} className="lp-h2">
            {STEP_TITLE[step]}
            {step === 'diag' && (
              <span className="visually-hidden">
                , câu {index + 1}/{questions.length}
              </span>
            )}
          </h2>
          {step === 'form' && (
            <FormStep
              form={form}
              errors={errors}
              onChange={(patch) => {
                setForm((f) => ({ ...f, ...patch }));
                // Sửa ô nào thì gỡ thông báo lỗi của ô đó.
                setErrors((e) => {
                  const next = { ...e };
                  for (const k of Object.keys(patch) as ProfileField[]) delete next[k];
                  return next;
                });
              }}
              onSubmit={submitForm}
            />
          )}
          {step === 'diag' && (
            <DiagStep
              answers={answers}
              index={index}
              onAnswer={(i, a) =>
                setAnswers((arr) => arr.map((x, k) => (k === i ? a : x)))
              }
              onMove={(i) => {
                moved.current = true;
                setIndex(i);
              }}
              onFinish={finishDiag}
              onSkip={skipDiag}
            />
          )}
          {step === 'result' && (
            <ResultStep
              diagnostic={diagnostic}
              candidates={candidates}
              known={known}
              onToggle={(k, on) =>
                setKnown((ks) => (on ? sortKnown([...ks, k]) : ks.filter((x) => x !== k)))
              }
              onSave={save}
              onBack={() => {
                if (base) setForm((f) => ({ ...f, known: base.known }));
                go('form');
              }}
            />
          )}
        </section>
      ) : (
        saved && (
          <SavedProfile profile={saved} stored={stored} onRedo={redo}>
            <PathSchedule profile={saved} onProfileChange={setSaved} />
          </SavedProfile>
        )
      )}
    </div>
  );
}
