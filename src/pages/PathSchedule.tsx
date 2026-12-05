import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  EXAM_LABEL,
  HOURS_MAX,
  topicInfo,
  writeProfile,
  type LearnerProfile,
} from '@/lib/learnerProfile';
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

/** Một tuần dạng `<details>`; tuần hiện tại mở sẵn và có nhãn "Tuần này". */
function WeekDetails({
  week,
  isNow,
  isDone,
  why,
}: {
  week: ScheduleWeek;
  isNow: boolean;
  isDone: (s: string, t: string) => boolean;
  /** Một dòng nói vì sao học các chủ đề của tuần (`weekReasons`). */
  why?: string;
}) {
  return (
    <details className="ps-week" open={isNow}>
      <summary className="ps-week__sum">
        <span>
          Tuần {week.index} · {weekHoursLabel(week)} · {week.items.length} chủ đề
        </span>
        {isNow && <span className="ps-tag ps-tag--now">Tuần này</span>}
      </summary>
      {why && <p className="ps-why">{why}</p>}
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
  const [copyMsg, setCopyMsg] = useState('');
  const rootRef = useRef<HTMLElement>(null);
  const confirmRef = useRef<HTMLParagraphElement>(null);
  const getDone = useAllProgress();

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
          needHours: slowed ? undefined : needHours,
          maxHours: HOURS_MAX,
          examLabel: EXAM_LABEL[profile.exam],
        })
      : null;
  const why = weekReasons(schedule, {
    title: topicTitle,
    examLabel: EXAM_LABEL[profile.exam],
  });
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
      setCopyMsg('Đã sao chép lịch.');
    } catch {
      setCopyMsg('Trình duyệt không cho sao chép.');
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
      {now.status === 'sau' && (
        <p className="lp-hint">Đã qua tuần cuối của lịch. Em có thể làm lại hồ sơ.</p>
      )}

      {nowWeek && (
        <WeekDetails week={nowWeek} isNow isDone={isDone} why={why.get(nowWeek.index)} />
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
          Em theo không kịp: giảm giờ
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
            tiên thấp có thể bị bỏ. Em chắc chưa?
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
        {notice} {copyMsg}
      </p>

      <ol className="ps-weeks" aria-label="Các tuần">
        {schedule.weeks
          .filter((w) => w !== nowWeek)
          .map((w) => (
            <li key={w.index}>
              <WeekDetails week={w} isNow={false} isDone={isDone} why={why.get(w.index)} />
            </li>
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
