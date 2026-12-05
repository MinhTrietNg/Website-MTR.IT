import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { listExamIds, loadExam } from '@/content/exams';
import type { ExamProblem } from '@/content/practice-types';
import { loadTopicsForExam } from '@/content/topicExtras';
import {
  EXAM_LABEL,
  HOURS_MAX,
  topicInfo,
  writeProfile,
  type LearnerProfile,
} from '@/lib/learnerProfile';
import { Reveal } from '@/components/ui/Reveal';
import { useAllProgress } from '@/lib/progress';
import {
  DROP_REASON_LABEL,
  PULLED_LABEL,
  SLOW_DOWN_RATIO,
  loadScheduleTopics,
  slowDown,
  topicKey,
  type ScheduleTopic,
  type ScheduleWeek,
} from '@/lib/schedule';
import {
  PRIORITY_LABEL,
  appliedHours,
  currentWeek,
  droppedHigh,
  examUnlocks,
  formatHours,
  hoursToFitHigh,
  partLabel,
  scheduleForProfile,
  scheduleInputFromProfile,
  scheduleToText,
  slowDownChange,
  sortDropped,
  summarizeSchedule,
  unscheduledNotice,
  weekHoursLabel,
  weekReasons,
  weekSummaries,
  type ExamRef,
} from '@/lib/scheduleView';
import './PathSchedule.css';

const topicTitle = (subjectId: string, topicId: string): string =>
  topicInfo(topicKey(subjectId, topicId))?.topicTitle ?? topicId;

const fullTitle = (subjectId: string, topicId: string): string => {
  const info = topicInfo(topicKey(subjectId, topicId));
  return info ? `${info.subjectTitle} / ${info.topicTitle}` : topicKey(subjectId, topicId);
};

/** Mở hết `<details>` trong lịch khi in, rồi trả lại như cũ. */
function openAllForPrint(root: HTMLElement | null): () => void {
  const list = root ? [...root.querySelectorAll('details')] : [];
  const prev = list.map((d) => d.open);
  list.forEach((d) => {
    d.open = true;
  });
  return () => list.forEach((d, i) => (d.open = prev[i]));
}

/** Danh sách bài kho đề dạng liên kết, cách nhau bằng dấu phẩy. */
function ExamLinks({ list }: { list: readonly ExamRef[] }) {
  return list.map((e, i) => (
    <span key={e.id}>
      {i > 0 && ', '}
      <Link to={`/de-thi/${e.id}`}>“{e.title}”</Link>
    </span>
  ));
}

/** Kỳ thi gần nhất để gợi ý bài thử khi kho đề chưa có bài của kỳ thi đang chọn. */
const NEXT_EXAM: Partial<Record<LearnerProfile['exam'], LearnerProfile['exam']>> = {
  hsg9: 'hsg12',
};

interface ExamRefs {
  /** Bài của kỳ thi đang chọn; `null` khi chưa nạp xong. */
  own: ExamRef[] | null;
  /** Bài của kỳ thi `NEXT_EXAM` (rỗng nếu không có). */
  next: ExamRef[];
}

/** Nạp các bài kho đề của kỳ thi (để báo tuần nào làm được bài nào). */
function useExamRefs(exam: LearnerProfile['exam']): ExamRefs {
  const [refs, setRefs] = useState<ExamRefs>({ own: null, next: [] });
  useEffect(() => {
    let alive = true;
    setRefs({ own: null, next: [] });
    Promise.all(listExamIds().map(loadExam)).then(
      (list) => {
        if (!alive) return;
        const of = (kind: LearnerProfile['exam'] | undefined): ExamRef[] =>
          list
            .filter((e): e is ExamProblem => e !== null && e.contest.kind === kind)
            .map((e) => ({ id: e.id, title: e.title, prerequisites: e.prerequisites ?? [] }));
        setRefs({ own: of(exam), next: NEXT_EXAM[exam] ? of(NEXT_EXAM[exam]) : [] });
      },
      // Không nạp được kho đề thì lịch vẫn dùng được, chỉ thiếu dòng bài kho đề.
      () => undefined,
    );
    return () => {
      alive = false;
    };
  }, [exam]);
  return refs;
}

/**
 * Kỳ thi gán mức Phải nắm cho từng chủ đề (khóa "subjectId/topicId"), theo thứ
 * tự của `EXAM_LABEL`. Dùng cho câu lý do của cảnh báo chủ đề chưa xếp.
 */
function useHighExams(): Map<string, LearnerProfile['exam'][]> {
  const [map, setMap] = useState(() => new Map<string, LearnerProfile['exam'][]>());
  useEffect(() => {
    let alive = true;
    const exams = Object.keys(EXAM_LABEL) as LearnerProfile['exam'][];
    Promise.all(exams.map(loadTopicsForExam)).then(
      (lists) => {
        if (!alive) return;
        const next = new Map<string, LearnerProfile['exam'][]>();
        lists.forEach((list, i) => {
          for (const t of list) {
            if (t.priority !== 'high') continue;
            const key = topicKey(t.subjectId, t.topicId);
            next.set(key, [...(next.get(key) ?? []), exams[i]]);
          }
        });
        setMap(next);
      },
      // Không nạp được thì cảnh báo chỉ thiếu câu lý do.
      () => undefined,
    );
    return () => {
      alive = false;
    };
  }, []);
  return map;
}

/** Một tuần dạng `<details>`; tuần hiện tại mở sẵn và có nhãn "Tuần này". */
function WeekDetails({
  week,
  isNow,
  isDone,
  brief,
  why,
  exams = [],
}: {
  /** Bài kho đề làm được sau khi xong tuần này (`examUnlocks`). */
  exams?: readonly ExamRef[];
  week: ScheduleWeek;
  isNow: boolean;
  isDone: (s: string, t: string) => boolean;
  /** Một dòng tóm tắt lý do, hiện cả khi tuần đang đóng (`weekSummaries`). */
  brief?: string;
  /** Lời đầy đủ vì sao học các chủ đề của tuần (`weekReasons`), sau nút mở. */
  why?: string;
}) {
  return (
    <details className="ps-week" open={isNow}>
      <summary className="ps-week__sum">
        <span>
          Tuần {week.index} · {weekHoursLabel(week)} · {week.items.length} chủ đề
        </span>
        {isNow && <span className="ps-tag ps-tag--now">Tuần này</span>}
        {brief && <span className="ps-week__brief">{brief}</span>}
      </summary>
      {why && <p className="ps-why">{why}</p>}
      {exams.length > 0 && (
        <p className="ps-why ps-exams">
          Xong tuần này sẽ làm được bài kho đề: <ExamLinks list={exams} />.
        </p>
      )}
      {week.items.length === 0 ? (
        <p className="lp-muted ps-empty">Tuần trống, dùng để ôn lại.</p>
      ) : (
        <ul className="ps-items">
          {week.items.map((it, i) => {
            const done = isDone(it.subjectId, it.topicId);
            return (
              <li key={i} className={`ps-item${done ? ' is-done' : ''}`}>
                <Link to={`/hoc/${it.subjectId}/${it.topicId}`} className="ps-item__link">
                  {topicTitle(it.subjectId, it.topicId)}
                </Link>
                <span className="ps-item__meta">
                  <span>{formatHours(it.hours)} giờ</span>
                  <span className={`ps-tag ps-tag--${it.priority}`}>
                    {PRIORITY_LABEL[it.priority]}
                  </span>
                  {it.partOf && (
                    <span className="ps-tag">{partLabel(it.partOf.part, it.partOf.total)}</span>
                  )}
                  {it.pulled && <span className="ps-tag">{PULLED_LABEL}</span>}
                  {done && (
                    <span className="ps-done">
                      <span aria-hidden="true">✓ </span>đã học
                    </span>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </details>
  );
}

/**
 * Lịch học theo tuần của hồ sơ đã lưu: tóm tắt, tuần này, cảnh báo thiếu giờ,
 * các tuần còn lại, chủ đề chưa xếp được, giảm giờ, sao chép và in.
 */
export default function PathSchedule({
  profile,
  onProfileChange,
}: {
  profile: LearnerProfile;
  onProfileChange: (p: LearnerProfile) => void;
}) {
  const [topics, setTopics] = useState<ScheduleTopic[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [notice, setNotice] = useState('');
  const rootRef = useRef<HTMLElement>(null);
  const confirmRef = useRef<HTMLParagraphElement>(null);
  const getDone = useAllProgress();
  const examRefs = useExamRefs(profile.exam);
  const highExams = useHighExams();

  // Bản lưu cũ chưa có ngày bắt đầu: lấy ngày chẩn đoán, không có thì hôm nay.
  useEffect(() => {
    if (profile.savedAt) return;
    const next = { ...profile, savedAt: profile.diagnostic?.at ?? new Date().toISOString() };
    writeProfile(next);
    onProfileChange(next);
  }, [profile, onProfileChange]);

  useEffect(() => {
    let alive = true;
    setTopics(null);
    setFailed(false);
    loadScheduleTopics(profile.exam).then(
      (t) => alive && setTopics(t),
      () => alive && setFailed(true),
    );
    return () => {
      alive = false;
    };
  }, [profile.exam]);

  useEffect(() => {
    if (confirming) confirmRef.current?.focus();
  }, [confirming]);

  // In bằng Ctrl+P cũng mở hết các tuần.
  useEffect(() => {
    let restore: (() => void) | null = null;
    const before = () => {
      restore = openAllForPrint(rootRef.current);
    };
    const after = () => {
      restore?.();
      restore = null;
    };
    window.addEventListener('beforeprint', before);
    window.addEventListener('afterprint', after);
    return () => {
      window.removeEventListener('beforeprint', before);
      window.removeEventListener('afterprint', after);
    };
  }, []);

  const plan = useMemo(
    () => (topics ? scheduleForProfile(profile, topics) : null),
    [topics, profile],
  );
  const slowed = (profile.slowDowns?.length ?? 0) > 0;
  // Chỉ gợi ý tăng giờ khi chưa giảm giờ (tránh gợi ý ngược với việc vừa xin giảm).
  const needHours = useMemo(() => {
    if (slowed || !plan || !topics || droppedHigh(plan.schedule).length === 0) return null;
    return hoursToFitHigh(scheduleInputFromProfile(profile, topics), HOURS_MAX);
  }, [slowed, plan, topics, profile]);
  const now = currentWeek(profile.savedAt, profile.weeks);

  const heading = 'Lịch học theo tuần';
  if (failed || !plan) {
    return (
      <section className="lp-card ps" aria-labelledby="ps-h">
        <h3 id="ps-h" className="lp-h3">
          {heading}
        </h3>
        <p className="lp-muted" role="status">
          {failed ? 'Không tải được danh sách chủ đề để xếp lịch.' : 'Đang xếp lịch…'}
        </p>
      </section>
    );
  }

  const { schedule } = plan;
  const sum = summarizeSchedule(schedule);
  const high = schedule.dropped.filter((d) => d.priority === 'high');
  const isDone = (s: string, t: string) => getDone(s).has(t);
  const canSlow = now.status !== 'sau';
  const nowWeek = now.status !== 'sau' ? schedule.weeks[now.index - 1] : undefined;
  const activeHours = appliedHours(schedule, now, profile.hoursPerWeek);
  const warn =
    sum.dropped > 0
      ? unscheduledNotice({
          weeks: schedule.weeks.length,
          hoursPerWeek: activeHours,
          dropped: sum.dropped,
          highTitles: high.map((d) => topicTitle(d.subjectId, d.topicId)),
          highExams: high.map((d) => {
            const list = highExams.get(topicKey(d.subjectId, d.topicId)) ?? [];
            const exams = [profile.exam, ...list.filter((e) => e !== profile.exam)];
            return {
              title: topicTitle(d.subjectId, d.topicId),
              exams: exams.map((e) => EXAM_LABEL[e]),
            };
          }),
          needHours: slowed ? undefined : needHours,
          maxHours: HOURS_MAX,
          examLabel: EXAM_LABEL[profile.exam],
        })
      : null;
  const whyOpts = { title: topicTitle, examLabel: EXAM_LABEL[profile.exam] };
  const why = weekReasons(schedule, whyOpts);
  const brief = weekSummaries(schedule, whyOpts);
  const unlocks = examUnlocks(schedule, examRefs.own ?? []);
  // Kho đề chưa có bài của kỳ thi này: nói thẳng, và gợi ý bài của kỳ thi kế tiếp
  // nếu mọi kiến thức tiên quyết của bài đã biết hoặc nằm trong lịch.
  const noOwnExam = examRefs.own !== null && examRefs.own.length === 0;
  const nextUnlocks = noOwnExam ? examUnlocks(schedule, examRefs.next) : null;
  const nextWeek = nextUnlocks
    ? Math.min(...[...nextUnlocks.byWeek.keys()].filter((k) => k > 0), Infinity)
    : Infinity;
  const tryNext: { list: ExamRef[]; week?: number } | null = !nextUnlocks
    ? null
    : nextUnlocks.now.length
      ? { list: nextUnlocks.now.slice(0, 2) }
      : Number.isFinite(nextWeek)
        ? { list: (nextUnlocks.byWeek.get(nextWeek) ?? []).slice(0, 2), week: nextWeek }
        : null;
  const startDate = profile.savedAt
    ? new Date(profile.savedAt).toLocaleDateString('vi-VN')
    : '';

  const save = (next: LearnerProfile, msg: string) => {
    writeProfile(next);
    onProfileChange(next);
    setNotice(msg);
  };

  const doSlow = () => {
    const from = now.index;
    const after = slowDown(schedule, from).schedule;
    const c = slowDownChange(schedule, after);
    setConfirming(false);
    save(
      { ...profile, slowDowns: [...(profile.slowDowns ?? []), from] },
      `Đã giảm còn ${SLOW_DOWN_RATIO * 100}% số giờ từ tuần ${from}. ` +
        // Chỉ nêu một con số: "bớt N" có thể lệch với mức tăng của phần chưa xếp khi có
        // chủ đề khác được đưa vào chỗ trống.
        `Số chủ đề chưa xếp được tăng từ ${c.droppedBefore} lên ${c.droppedAfter}.`,
    );
  };

  const restoreHours = () => {
    const next = { ...profile };
    delete next.slowDowns;
    save(next, `Đã trở lại ${formatHours(profile.hoursPerWeek)} giờ mỗi tuần.`);
  };

  const changeHours = (h: number) => {
    save(
      { ...profile, hoursPerWeek: h },
      `Đã đổi sang ${formatHours(h)} giờ mỗi tuần và xếp lại lịch.`,
    );
  };

  const copy = async () => {
    const text = scheduleToText(schedule, {
      heading: `${heading}: ${EXAM_LABEL[profile.exam]}`,
      title: fullTitle,
      isDone,
    });
    try {
      await navigator.clipboard.writeText(text);
      setNotice('Đã sao chép lịch.');
    } catch {
      setNotice('Trình duyệt không cho sao chép.');
    }
  };

  const print = () => {
    const restore = openAllForPrint(rootRef.current);
    window.print();
    restore();
  };

  return (
    <section ref={rootRef} className="lp-card ps" aria-labelledby="ps-h">
      <h3 id="ps-h" className="lp-h3">
        {heading}
      </h3>
      {/* Chỉ hiện trên giấy: tờ in rời màn hình thì cần biết lịch của kỳ thi nào. */}
      <p className="ps-print-only">
        Kỳ thi: {EXAM_LABEL[profile.exam]}
        {startDate && ` · tuần 1 bắt đầu ngày ${startDate}`}
      </p>

      <p className="ps-sum">
        <strong>
          {sum.weeks} tuần · {formatHours(sum.hoursPlanned)} giờ · {sum.topicCount} chủ đề
        </strong>
      </p>
      {unlocks.now.length > 0 && (
        <p className="ps-why ps-exams">
          Bài kho đề làm được ngay: <ExamLinks list={unlocks.now} />.
        </p>
      )}
      {noOwnExam && (
        <p className="ps-why ps-exams">
          Kho đề chưa có bài {EXAM_LABEL[profile.exam]}.
          {tryNext && (
            <>
              {' '}
              Có thể thử bài <ExamLinks list={tryNext.list} />
              {tryNext.week === undefined ? ' ngay' : ` sau tuần ${tryNext.week}`}.
            </>
          )}
        </p>
      )}
      {unlocks.later.length > 0 && (
        <p className="ps-why ps-exams">
          {unlocks.later.length} bài kho đề còn cần chủ đề nằm ngoài lịch này, để làm sau
          khi học thêm.
        </p>
      )}
      {now.status === 'sau' && (
        <p className="lp-hint">Đã qua tuần cuối của lịch. Có thể làm lại hồ sơ.</p>
      )}

      {nowWeek && (
        <WeekDetails
          week={nowWeek}
          isNow
          isDone={isDone}
          brief={brief.get(nowWeek.index)}
          why={why.get(nowWeek.index)}
          exams={unlocks.byWeek.get(nowWeek.index)}
        />
      )}

      {sum.dropped > 0 && (
        <div className="ps-warn" role="note">
          <p className="ps-warn__title">
            <span className="ps-warn__mark" aria-hidden="true">
              !
            </span>
            <span>
              <span className="visually-hidden">Cảnh báo: </span>
              {warn?.title}
            </span>
          </p>
          <ul className="ps-warn__tips">
            {warn?.lines.map((line) => <li key={line}>{line}</li>)}
          </ul>
          {slowed ? (
            <div className="lp-row ps-actions">
              <button type="button" className="lp-btn lp-btn--ghost" onClick={restoreHours}>
                Trở lại {formatHours(profile.hoursPerWeek)} giờ/tuần
              </button>
            </div>
          ) : (
            high.length > 0 && (
              <>
                {needHours !== null && needHours !== profile.hoursPerWeek && (
                  <div className="lp-row ps-actions">
                    <button
                      type="button"
                      className="lp-btn lp-btn--ghost"
                      onClick={() => changeHours(needHours)}
                    >
                      Đổi sang {formatHours(needHours)} giờ/tuần
                    </button>
                  </div>
                )}
                <details className="ps-more">
                  <summary className="ps-week__sum">
                    Xem {high.length} chủ đề Phải nắm bị thiếu
                  </summary>
                  <ul className="ps-more__list">
                    {high.map((d) => (
                      <li key={topicKey(d.subjectId, d.topicId)}>
                        <Link to={`/hoc/${d.subjectId}/${d.topicId}`} className="ps-more__link">
                          {topicTitle(d.subjectId, d.topicId)}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </details>
              </>
            )
          )}
        </div>
      )}

      <div className="lp-row ps-actions">
        <button
          type="button"
          className="lp-btn lp-btn--ghost"
          aria-expanded={confirming}
          disabled={!canSlow}
          onClick={() => setConfirming(true)}
        >
          Theo không kịp: giảm giờ
        </button>
        <button type="button" className="lp-btn lp-btn--ghost" onClick={copy}>
          Sao chép lịch
        </button>
        <button type="button" className="lp-btn lp-btn--ghost" onClick={print}>
          In lịch
        </button>
      </div>
      {confirming && (
        <div className="lp-confirm ps-actions" role="group" aria-label="Xác nhận giảm giờ">
          <p ref={confirmRef} tabIndex={-1}>
            Từ tuần {now.index}, mỗi tuần chỉ còn {SLOW_DOWN_RATIO * 100}% số giờ. Chủ đề ưu
            tiên thấp có thể bị bỏ. Chắc chắn chứ?
          </p>
          <div className="lp-row">
            <button type="button" className="lp-btn" onClick={doSlow}>
              Giảm giờ từ tuần {now.index}
            </button>
            <button
              type="button"
              className="lp-btn lp-btn--ghost"
              onClick={() => setConfirming(false)}
            >
              Thôi
            </button>
          </div>
        </div>
      )}
      <p className="lp-hint ps-actions" aria-live="polite">
        {notice}
      </p>

      <ol className="ps-weeks" aria-label="Các tuần">
        {schedule.weeks
          .filter((w) => w !== nowWeek)
          .map((w, i) => (
            <Reveal as="li" key={w.index} delay={(i % 4) as 0 | 1 | 2 | 3}>
              <WeekDetails
                week={w}
                isNow={false}
                isDone={isDone}
                brief={brief.get(w.index)}
                why={why.get(w.index)}
                exams={unlocks.byWeek.get(w.index)}
              />
            </Reveal>
          ))}
      </ol>

      {schedule.dropped.length > 0 && (
        <details className="ps-week ps-dropped">
          <summary className="ps-week__sum">
            Chưa xếp được: {schedule.dropped.length} chủ đề
          </summary>
          <ul className="ps-items">
            {sortDropped(schedule.dropped).map((d) => (
              <li key={topicKey(d.subjectId, d.topicId)} className="ps-item">
                <Link to={`/hoc/${d.subjectId}/${d.topicId}`} className="ps-item__link">
                  {topicTitle(d.subjectId, d.topicId)}
                </Link>
                <span className="ps-item__meta">
                  <span>{formatHours(d.hours)} giờ</span>
                  <span className={`ps-tag ps-tag--${d.priority}`}>
                    {PRIORITY_LABEL[d.priority]}
                  </span>
                  {d.reason !== 'thieu-thoi-gian' && (
                    <span>lý do: {DROP_REASON_LABEL[d.reason]}</span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
