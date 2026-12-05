import { lazy, Suspense, useEffect, useId, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import CodeBlock from '@/components/topic/CodeBlock';
import Breadcrumb from '@/components/ui/Breadcrumb';
import InlineText from '@/components/topic/InlineText';
import TheoryRenderer from '@/components/topic/TheoryRenderer';
import { hasExam, subtaskSim, useExam } from '@/content/exams';
import { hasPlaybookPattern, loadPlaybookPattern } from '@/content/playbook';
import type {
  ExamKind,
  ExamLicense,
  ExamProblem,
  ExamSubtask,
  ExamVerification,
  QuizQuestion,
} from '@/content/practice-types';
import {
  compareSheet,
  examTotal,
  readSheet,
  sumPoints,
  toggleId,
  writeSheet,
  type ExamSheet,
} from '@/lib/examSheet';
import { diffStats, lineDiff } from '@/lib/lineDiff';
import { patternLabels, playbookIdsIn } from '@/lib/patternLinks';
import NotFoundPage from './NotFoundPage';
import './ExamProblemPage.css';

// Trình mô phỏng nạp lười: chỉ tải khi học sinh mở mô phỏng của một subtask.
const CodeTracePlayer = lazy(() => import('@/visualizer/CodeTracePlayer'));

/** Số thứ tự hiển thị của subtask: bỏ tiền tố nội bộ "st" của id. */
const subtaskNo = (id: string): string => id.replace(/^st/i, '');

export const KIND_LABEL: Record<ExamKind, string> = {
  hsg9: 'HSG lớp 9',
  hsg12: 'HSG THPT',
  voi: 'VOI',
};

export const VERIFY_LABEL: Record<ExamVerification, string> = {
  'test-chinh-thuc': 'Đã chạy test chính thức',
  'oj-chap-nhan': 'Được OJ chấp nhận',
  'doi-chieu-trau': 'Đối chiếu với lời giải trâu',
  'chua-kiem': 'Chưa kiểm chứng',
};

const LICENSE_LABEL: Record<ExamLicense, string> = {
  'cc-by': 'CC BY',
  'cc-by-sa': 'CC BY-SA',
  'viet-lai': 'Đề viết lại, không dùng nguyên văn',
  'chi-dan-link': 'Chỉ dẫn link tới đề gốc',
};

/** Nút mở mô phỏng bước nhảy ý tưởng của subtask; player chỉ tải khi mở. */
function IdeaSim({ simId, subtask }: { simId: string; subtask: string }) {
  const [open, setOpen] = useState(false);
  const boxId = useId();
  return (
    <div className="xp-sim">
      <button
        type="button"
        className="xp-btn xp-btn--ghost xp-btn--fit xp-sim__toggle"
        aria-expanded={open}
        aria-controls={open ? boxId : undefined}
        onClick={() => setOpen((v) => !v)}
      >
        {open ? 'Ẩn mô phỏng' : 'Xem mô phỏng từng bước'}
      </button>
      {open && (
        <div id={boxId} className="xp-sim__box">
          <p className="xp-muted xp-sim__note">
            Mô phỏng chạy ý chính của subtask {subtask} trên dữ liệu nhỏ. Muốn tự đoán
            bước kế, bấm nút có dấu hỏi “?” ở thanh điều khiển cuối mô phỏng: mô phỏng
            sẽ dừng lại hỏi trước một số bước.
          </p>
          <Suspense fallback={<p className="xp-muted">Đang tải mô phỏng…</p>}>
            <CodeTracePlayer topicId={simId} />
          </Suspense>
        </div>
      )}
    </div>
  );
}

/** Số bước của bậc thang: các gợi ý, câu đoán, ý chính, bẫy, lời giải. */
function ladderSteps(st: ExamSubtask): string[] {
  const steps = st.ladder.hints.map((_, i) => `hint-${i}`);
  if (st.ladder.predict) steps.push('predict');
  steps.push('key');
  if (st.ladder.pitfalls.length) steps.push('pitfalls');
  steps.push('solution');
  return steps;
}

/** Loại bước để tô kiểu riêng: các gợi ý chung một kiểu. */
function stepKind(step: string): string {
  return step.startsWith('hint-') ? 'hint' : step;
}

function stepLabel(step: string): string {
  if (step.startsWith('hint-')) return `gợi ý ${Number(step.slice(5)) + 1}`;
  if (step === 'predict') return 'câu đoán';
  if (step === 'key') return 'ý chính';
  if (step === 'pitfalls') return 'bẫy thường gặp';
  return 'lời giải';
}

/** Biểu tượng ổ khóa nội dòng cho trạng thái chưa mở; chỉ để trang trí. */
function LockIcon() {
  return (
    <svg
      className="xp-icon"
      viewBox="0 0 16 16"
      width="16"
      height="16"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="3" y="7" width="10" height="7" rx="1.5" fill="currentColor" />
      <path
        d="M5 7V5a3 3 0 0 1 6 0v2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      />
    </svg>
  );
}

/** Mũi tên chỉ trạng thái đóng/mở của bậc thang; xoay bằng CSS. */
function Chevron() {
  return (
    <svg
      className="xp-icon xp-chevron"
      viewBox="0 0 16 16"
      width="16"
      height="16"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M6 3.5 10.5 8 6 12.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Câu đoán một lựa chọn: chọn xong thì hiện đúng/sai và giải thích. */
function Predict({
  q,
  picked,
  onPick,
}: {
  q: QuizQuestion;
  picked: number | undefined;
  onPick: (i: number) => void;
}) {
  const done = picked !== undefined;
  return (
    <div className="xp-predict">
      <p className="xp-step-title">Đoán trước</p>
      <p>
        <InlineText text={q.prompt} />
      </p>
      <ul className="xp-choices">
        {q.choices.map((c, i) => {
          const state = !done
            ? ''
            : i === q.answer
              ? 'is-correct'
              : i === picked
                ? 'is-wrong'
                : '';
          return (
            <li key={i}>
              <button
                type="button"
                className={`xp-choice ${state}`}
                disabled={done}
                aria-pressed={picked === i}
                onClick={() => onPick(i)}
              >
                <span className="xp-choice__mark" aria-hidden="true">
                  {state === 'is-correct' ? '✓' : state === 'is-wrong' ? '×' : ''}
                </span>
                <InlineText text={c} />
                {state === 'is-correct' && <span className="visually-hidden"> (đáp án)</span>}
                {state === 'is-wrong' && <span className="visually-hidden"> (đã chọn, sai)</span>}
              </button>
            </li>
          );
        })}
      </ul>
      {done && (
        <p className="xp-explain" role="status">
          <strong>{picked === q.answer ? 'Đúng rồi. ' : 'Chưa đúng. '}</strong>
          <InlineText text={q.explain} />
        </p>
      )}
    </div>
  );
}

/** Code lời giải: mặc định hiện phần thay đổi so với subtask trước (nếu có). */
function SolutionCode({ st, base }: { st: ExamSubtask; base?: ExamSubtask }) {
  const [full, setFull] = useState(!base);
  const diff = useMemo(
    () => (base ? lineDiff(base.solution.code, st.solution.code) : []),
    [base, st.solution.code],
  );
  const stats = diffStats(diff);
  const boxId = useId();
  return (
    <div className="xp-solution">
      {base && (
        <div className="xp-solution__bar">
          <p className="xp-muted">
            {full
              ? 'Toàn bộ code lời giải.'
              : `Phần thay đổi so với lời giải ${base.id}: +${stats.added} dòng, −${stats.removed} dòng.`}
          </p>
          <button
            type="button"
            className="xp-btn xp-btn--ghost"
            aria-expanded={full}
            aria-controls={boxId}
            onClick={() => setFull((v) => !v)}
          >
            {full ? 'Chỉ xem phần thay đổi' : 'Xem toàn bộ code'}
          </button>
        </div>
      )}
      {/* Cả hai chế độ cuộn ngang trong khung riêng, cuộn được bằng bàn phím:
          CodeBlock tự có khung cuộn `role="region"`; bản diff tự làm khung. */}
      <div id={boxId} className="xp-code-box">
        {full ? (
          <CodeBlock source={st.solution.code} title={`Lời giải subtask ${subtaskNo(st.id)}`} />
        ) : (
          <pre
            className="xp-diff"
            tabIndex={0}
            role="region"
            aria-label={`Phần thay đổi so với lời giải ${base?.id}`}
          >
            <code>
              {diff.map((d, i) => (
                <span key={i} className={`xp-diff__line is-${d.kind}`}>
                  <span className="xp-diff__sign" aria-hidden="true">
                    {d.kind === 'add' ? '+' : d.kind === 'del' ? '−' : ' '}
                  </span>
                  {d.kind === 'add' && <span className="visually-hidden">Thêm: </span>}
                  {d.kind === 'del' && <span className="visually-hidden">Bỏ: </span>}
                  {d.text || ' '}
                  {'\n'}
                </span>
              ))}
            </code>
          </pre>
        )}
      </div>
      <p className="xp-muted">
        Độ phức tạp: <InlineText text={`$${st.solution.complexity.replace(/\$/g, '')}$`} />
      </p>
    </div>
  );
}

/**
 * Tên các mẫu Sổ tay theo id, nạp lười; mẫu chưa nạp xong hoặc nạp lỗi thì
 * không có trong map (nhãn tạm hiện id).
 */
function usePatternTitles(ids: readonly string[]): ReadonlyMap<string, string> {
  const key = ids.join('|');
  const [titles, setTitles] = useState<ReadonlyMap<string, string>>(
    () => new Map(),
  );
  useEffect(() => {
    if (!key) return;
    let alive = true;
    void Promise.all(key.split('|').map(loadPlaybookPattern)).then((list) => {
      if (!alive) return;
      const entries = list.flatMap((p) => (p ? [[p.id, p.title] as const] : []));
      setTitles(new Map(entries));
    });
    return () => {
      alive = false;
    };
  }, [key]);
  return titles;
}

/** Nhãn mẫu của subtask: id Sổ tay thành link tên mẫu, nhãn khác giữ chữ thường. */
function PatternTags({
  patterns,
  titles,
}: {
  patterns: readonly string[];
  titles: ReadonlyMap<string, string>;
}) {
  const labels = patternLabels(patterns, hasPlaybookPattern, titles);
  if (labels.length === 0) return null;
  return (
    <div className="xp-patterns">
      <p className="xp-patterns__label">Mẫu ăn điểm</p>
      <ul className="xp-patterns__list">
        {labels.map((l) => (
          <li key={l.label}>
            {l.href ? (
              <Link to={l.href} className="xp-pattern is-link">
                <span className="visually-hidden">Sổ tay: </span>
                {l.text}
                <span aria-hidden="true"> →</span>
              </Link>
            ) : (
              <span className="xp-pattern">{l.text}</span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

interface LadderProps {
  st: ExamSubtask;
  base?: ExamSubtask;
  patternTitles: ReadonlyMap<string, string>;
  locked: boolean;
  solved: boolean;
  onSolved: () => void;
}

/** Bậc thang một subtask: accordion, mở từng bước theo thứ tự. */
function SubtaskLadder({
  st,
  base,
  patternTitles,
  locked,
  solved,
  onSolved,
}: LadderProps) {
  const steps = useMemo(() => ladderSteps(st), [st]);
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState(0);
  const [picked, setPicked] = useState<number | undefined>(undefined);
  const panelId = useId();
  const listId = useId();
  const { topic: viz, simId } = subtaskSim(st);
  // Câu đoán phải trả lời xong mới mở tiếp.
  const waiting = steps[shown - 1] === 'predict' && picked === undefined;
  const next = steps[shown];

  const renderStep = (step: string) => {
    if (step.startsWith('hint-')) {
      const i = Number(step.slice(5));
      return (
        <>
          <p className="xp-step-title">Gợi ý {i + 1}</p>
          <p>
            <InlineText text={st.ladder.hints[i]} />
          </p>
        </>
      );
    }
    if (step === 'predict' && st.ladder.predict)
      return <Predict q={st.ladder.predict} picked={picked} onPick={setPicked} />;
    if (step === 'key')
      return (
        <>
          <p className="xp-step-title">Ý chính</p>
          <p>
            <InlineText text={st.ladder.keyIdea} />
          </p>
          {simId && <IdeaSim simId={simId} subtask={subtaskNo(st.id)} />}
          <PatternTags patterns={st.patterns ?? []} titles={patternTitles} />
        </>
      );
    if (step === 'pitfalls')
      return (
        <>
          <p className="xp-step-title">
            <span className="xp-step__mark" aria-hidden="true">
              !
            </span>
            Bẫy thường gặp
          </p>
          <ul className="xp-bullets">
            {st.ladder.pitfalls.map((p, i) => (
              <li key={i}>
                <InlineText text={p} />
              </li>
            ))}
          </ul>
        </>
      );
    return (
      <>
        <p className="xp-step-title">Lời giải</p>
        <SolutionCode st={st} base={base} />
        {viz && (
          <p>
            Xem mô phỏng ở chủ đề <Link to={viz.href}>{viz.title}</Link>.
          </p>
        )}
        <label className="xp-check">
          <input
            type="checkbox"
            checked={solved}
            onChange={onSolved}
            aria-label={`Đã tự làm được subtask này (Subtask ${subtaskNo(st.id)})`}
          />
          <span>Đã tự làm được subtask này</span>
        </label>
      </>
    );
  };

  return (
    <li className={`xp-ladder${open ? ' is-open' : ''}`} data-subtask={st.id}>
      <h3 className="xp-ladder__head">
        <button
          type="button"
          className="xp-ladder__toggle"
          aria-expanded={open}
          aria-controls={panelId}
          disabled={locked}
          onClick={() => setOpen((v) => !v)}
        >
          <span className="xp-ladder__name">
            <Chevron />
            Subtask {subtaskNo(st.id)} · {st.points} điểm
          </span>
          <span className="xp-muted xp-ladder__state">
            {locked ? (
              <>
                <LockIcon />
                Chốt phiếu để mở gợi ý
              </>
            ) : (
              `${shown}/${steps.length} bước`
            )}
          </span>
        </button>
      </h3>
      {open && !locked && (
        <div id={panelId} className="xp-ladder__body">
          <ol id={listId} className="xp-steps">
            {steps.slice(0, shown).map((step) => (
              <li key={step} className={`xp-step is-${stepKind(step)}`}>
                {renderStep(step)}
              </li>
            ))}
          </ol>
          {next && (
            <button
              type="button"
              className="xp-btn"
              aria-expanded={false}
              aria-controls={listId}
              disabled={waiting}
              onClick={() => setShown((n) => n + 1)}
            >
              Mở {stepLabel(next)}
            </button>
          )}
          {waiting && <p className="xp-muted">Chọn một đáp án để mở bước tiếp.</p>}
        </div>
      )}
    </li>
  );
}

function ExamBody({ exam }: { exam: ExamProblem }) {
  const [sheet, setSheet] = useState<ExamSheet>(() => readSheet(exam.id));
  const [stratOpen, setStratOpen] = useState(false);
  const stratId = useId();
  useEffect(() => writeSheet(exam.id, sheet), [exam.id, sheet]);

  useEffect(() => {
    // Trả lại tiêu đề cũ khi rời trang, vì các trang khác không tự đặt tiêu đề.
    const prev = document.title;
    document.title = `${exam.title} · Kho đề · MTR.IT`;
    return () => {
      document.title = prev;
    };
  }, [exam.title]);

  const playbookIds = useMemo(
    () => playbookIdsIn(exam.subtasks, hasPlaybookPattern),
    [exam.subtasks],
  );
  const patternTitles = usePatternTitles(playbookIds);

  const total = examTotal(exam.subtasks, exam.totalPoints);
  const estimate = sumPoints(exam.subtasks, sheet.estimate);
  const cmp = compareSheet(exam.subtasks, sheet);
  const byId = new Map(exam.subtasks.map((s) => [s.id, s]));
  const { contest, source, limits } = exam;
  const showStatement = source.license !== 'chi-dan-link' && exam.statement?.length;

  return (
    <article className="xp xp--exam container">
      <Breadcrumb
        items={[
          { label: 'Trang chủ', to: '/' },
          { label: 'Kho đề', to: '/de-thi' },
          { label: exam.title },
        ]}
      />

      <header className="xp-head">
        <h1 className="xp-title">{exam.title}</h1>
        <p className="xp-muted">
          {KIND_LABEL[contest.kind]} · {contest.year}
          {contest.region ? ` · ${contest.region}` : ''}
        </p>
        <ul className="xp-tags">
          <li className="xp-tag">Thời gian {limits.timeMs / 1000} s/test</li>
          <li className="xp-tag">Bộ nhớ {limits.memoryMb} MB</li>
          <li className={`xp-tag xp-tag--verify is-${exam.verification}`}>
            {VERIFY_LABEL[exam.verification]}
          </li>
        </ul>
        <p className="xp-muted">
          Nguồn:{' '}
          <a href={source.url} target="_blank" rel="noopener noreferrer">
            đề gốc
          </a>{' '}
          · {LICENSE_LABEL[source.license]}
        </p>
      </header>

      <div className="xp-layout">
      <div className="xp-layout__main">
      <section className="xp-section" aria-labelledby="xp-statement">
        <h2 id="xp-statement" className="xp-h2">
          Đề bài
        </h2>
        {showStatement ? (
          <TheoryRenderer sections={[{ heading: '', blocks: exam.statement ?? [] }]} />
        ) : (
          <p>
            Đề không chép lại ở đây. Đọc đề tại{' '}
            <a href={source.url} target="_blank" rel="noopener noreferrer">
              trang gốc
            </a>
            .
          </p>
        )}
      </section>

      <section className="xp-section" aria-labelledby="xp-subtasks">
        <h2 id="xp-subtasks" className="xp-h2">
          Subtask
        </h2>
        <div className="xp-table-wrap">
          <table className="xp-table">
            <thead>
              <tr>
                <th scope="col">Subtask</th>
                <th scope="col">Điểm</th>
                <th scope="col">Ràng buộc</th>
                <th scope="col">Cần đạt</th>
              </tr>
            </thead>
            <tbody>
              {/* data-label: nhãn cột khi bảng xếp thành thẻ dọc ở màn hẹp. */}
              {exam.subtasks.map((st) => (
                <tr key={st.id}>
                  <th scope="row" data-label="Subtask">
                    {subtaskNo(st.id)}
                  </th>
                  <td data-label="Điểm">{st.points}</td>
                  <td data-label="Ràng buộc">
                    <InlineText text={st.constraints} />
                  </td>
                  <td data-label="Cần đạt">
                    <InlineText text={`$${st.targetComplexity.replace(/\$/g, '')}$`} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      </div>

      <aside className="xp-layout__side" aria-label="Phiếu ước lượng điểm và gợi ý">
      <section className="xp-section xp-card" aria-labelledby="xp-sheet">
        <h2 id="xp-sheet" className="xp-h2">
          Phiếu ước lượng điểm
        </h2>
        <p className="xp-muted">
          Tích các subtask tự tin làm được trong phòng thi, rồi chốt phiếu để mở gợi ý.
        </p>
        <fieldset className="xp-sheet" disabled={sheet.locked}>
          <legend className="visually-hidden">Subtask dự kiến làm được</legend>
          {exam.subtasks.map((st) => (
            <label key={st.id} className="xp-check">
              <input
                type="checkbox"
                checked={sheet.estimate.includes(st.id)}
                aria-label={`Subtask ${subtaskNo(st.id)} (${st.points} điểm)`}
                onChange={() =>
                  setSheet((s) => ({ ...s, estimate: toggleId(s.estimate, st.id) }))
                }
              />
              <span>
                Subtask {subtaskNo(st.id)} ({st.points} điểm)
              </span>
            </label>
          ))}
        </fieldset>
        <p className="xp-total" aria-live="polite">
          Điểm dự kiến: <strong>{estimate}</strong> / {total}
        </p>
        {sheet.locked ? (
          <p className="xp-muted">
            {sheet.skipped ? 'Đã bỏ qua phiếu.' : 'Đã chốt phiếu.'} Các bậc thang
            đã mở.
          </p>
        ) : (
          <div className="xp-row">
            <button
              type="button"
              className="xp-btn"
              onClick={() => setSheet((s) => ({ ...s, locked: true, skipped: false }))}
            >
              Chốt phiếu
            </button>
            <button
              type="button"
              className="xp-btn xp-btn--ghost"
              onClick={() =>
                setSheet((s) => ({ ...s, estimate: [], locked: true, skipped: true }))
              }
            >
              Bỏ qua phiếu
            </button>
          </div>
        )}
      </section>

      <section className="xp-section" aria-labelledby="xp-ladders">
        <h2 id="xp-ladders" className="xp-h2">
          Bậc thang từng subtask
        </h2>
        <ul className="xp-ladders">
          {exam.subtasks.map((st) => (
            <SubtaskLadder
              key={st.id}
              st={st}
              base={st.solution.diffFrom ? byId.get(st.solution.diffFrom) : undefined}
              patternTitles={patternTitles}
              locked={!sheet.locked}
              solved={sheet.solved.includes(st.id)}
              onSolved={() =>
                setSheet((s) => ({ ...s, solved: toggleId(s.solved, st.id) }))
              }
            />
          ))}
        </ul>
      </section>
      </aside>

      <div className="xp-layout__rest">
      <section className="xp-section xp-card" aria-labelledby="xp-strategy">
        <h2 id="xp-strategy" className="xp-h2">
          Chiến thuật phòng thi
        </h2>
        {sheet.locked ? (
          <button
            type="button"
            className="xp-btn xp-btn--ghost xp-btn--fit"
            aria-expanded={stratOpen}
            aria-controls={stratId}
            onClick={() => setStratOpen((v) => !v)}
          >
            {stratOpen ? 'Ẩn chiến thuật' : 'Xem chiến thuật'}
          </button>
        ) : (
          <p className="xp-muted xp-locked">
            <LockIcon />
            Chốt phiếu để xem chiến thuật.
          </p>
        )}
        {stratOpen && sheet.locked && (
          <div id={stratId} className="xp-strategy">
            <ol className="xp-bullets">
              {exam.strategy.steps.map((s, i) => (
                <li key={i}>
                  Subtask {subtaskNo(s.subtask)}: {s.minutes} phút
                  {byId.get(s.subtask) ? ` (${byId.get(s.subtask)?.points} điểm)` : ''}
                </li>
              ))}
            </ol>
            <p>
              Điểm kỳ vọng: <strong>{exam.strategy.expectedPoints}</strong> / {total}
            </p>
            {exam.strategy.note && (
              <p className="xp-muted">
                <InlineText text={exam.strategy.note} />
              </p>
            )}
          </div>
        )}
      </section>

      {exam.submit.length > 0 && (
        <section className="xp-section" aria-labelledby="xp-submit">
          <h2 id="xp-submit" className="xp-h2">
            Nộp bài
          </h2>
          <ul className="xp-row xp-plain">
            {exam.submit.map((s) => (
              <li key={s.url}>
                <a
                  className="xp-btn xp-btn--ghost"
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Nộp trên {s.oj}
                  <span className="xp-ext" aria-hidden="true">
                    ↗
                  </span>
                  <span className="visually-hidden"> (mở trang mới)</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      {sheet.locked && (
        <p className="xp-compare" aria-live="polite">
          {sheet.skipped ? 'Không có ước lượng' : `Ước lượng ban đầu: ${cmp.estimated} điểm`}{' '}
          · Thực tế: {cmp.actual} điểm
        </p>
      )}
      </div>
      </div>
    </article>
  );
}

/** Trang một bài trong kho đề: `/de-thi/:examId`. */
export default function ExamProblemPage() {
  const { examId = '' } = useParams();
  const exam = useExam(examId);
  if (!hasExam(examId) || exam === null) return <NotFoundPage />;
  if (exam === undefined) return <div className="page-loading">Đang tải…</div>;
  // key: đổi bài thì đọc lại phiếu từ đầu.
  return <ExamBody key={exam.id} exam={exam} />;
}
