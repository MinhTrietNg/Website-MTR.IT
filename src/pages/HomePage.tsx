import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { loadProblems } from '@/content';
import Button from '@/components/ui/Button';
import SubjectGrid from '@/components/home/SubjectGrid';
import ExamPaths from '@/components/home/ExamPaths';
import CountUp from '@/components/home/CountUp';
import { useHeroDrift } from '@/components/home/useHeroDrift';
import { Reveal } from '@/components/ui/Reveal';
import { heroCounts } from '@/components/home/heroCounts';
import HeroScene from '@/three/HeroScene';
import { ROADMAP_ANCHOR, scrollToId, useGoToRoadmap, type ScrollState } from '@/lib/navigation';
import { useResumeTarget } from '@/lib/resume';
import { firstStart, orderedSubjects } from '@/lib/taxonomy';
import './HomePage.css';

/** Số bài tập của các chuyên đề đang mở; nạp sau khi trang đã vẽ xong chữ. */
function useProblemCount(ids: string[]): number | null {
  const [count, setCount] = useState<number | null>(null);
  useEffect(() => {
    let alive = true;
    const run = () => {
      Promise.all(ids.map((id) => loadProblems(id)))
        .then((lists) => {
          if (alive) setCount(lists.reduce((n, l) => n + l.length, 0));
        })
        .catch(() => undefined);
    };
    const idle = window.requestIdleCallback
      ? window.requestIdleCallback(run, { timeout: 2000 })
      : window.setTimeout(run, 300);
    return () => {
      alive = false;
      if (window.cancelIdleCallback) window.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
    };
  }, [ids]);
  return count;
}

export default function HomePage() {
  const location = useLocation();
  const navigate = useNavigate();
  const goToRoadmap = useGoToRoadmap();
  const start = useMemo(() => firstStart(), []);
  const resume = useResumeTarget();

  // Số liệu đếm từ nội dung: chuyên đề đang mở, chủ đề, chủ đề có mô phỏng.
  const counts = useMemo(heroCounts, []);
  const problems = useProblemCount(counts.ids);
  const driftRef = useHeroDrift<HTMLDivElement>();

  const stats = [
    { value: counts.subjects, label: 'chuyên đề' },
    { value: counts.topics, label: 'chủ đề' },
    { value: counts.sims, label: 'mô phỏng' },
    { value: problems, label: 'bài tập' },
  ];

  // Đến từ trang khác qua nút "Lộ trình": cuộn tới khối chuyên đề rồi xoá state.
  useEffect(() => {
    const target = (location.state as ScrollState | null)?.scrollTo;
    if (!target) return;
    const id = window.requestAnimationFrame(() => {
      scrollToId(target);
      navigate('.', { replace: true, state: null });
    });
    return () => window.cancelAnimationFrame(id);
  }, [location.state, navigate]);

  // Đã học dở thì nút chính là "Học tiếp", chưa thì "Bắt đầu học".
  const primary =
    resume?.kind === 'resume'
      ? { to: resume.href, label: 'Học tiếp', title: `Học tiếp: ${resume.title}` }
      : start
        ? {
            to: `/hoc/${start.subject.id}/${start.topic.id}`,
            label: 'Bắt đầu học',
            title: `Bắt đầu với ${start.topic.title}`,
          }
        : null;

  return (
    <div className="home">
      <section className="container home-hero" aria-labelledby="home-title">
        <div className="home-hero-copy">
          <p className="home-eyebrow">Luyện thi học sinh giỏi Tin học</p>
          <h1 id="home-title" className="home-title">
            Nhìn thấy thuật toán <em>chạy từng bước</em>
          </h1>
          <p className="home-lead">
            Lý thuyết ngắn gọn, mã C++ chuẩn và trình mô phỏng cho từng dòng lệnh, đi từ con
            số 0 tới kỳ thi Quốc gia.
          </p>
          <div className="home-cta">
            {primary && (
              <Button to={primary.to} size="lg" className="home-cta-btn">
                <span title={primary.title}>{primary.label}</span>
              </Button>
            )}
            <Button
              variant={primary ? 'secondary' : 'primary'}
              size="lg"
              className="home-cta-btn"
              onClick={goToRoadmap}
            >
              Xem lộ trình
            </Button>
          </div>
          {primary && resume?.kind === 'resume' && (
            <p className="home-resume">
              Bài gần nhất: <span>{resume.title}</span>
            </p>
          )}
          <Reveal as="dl" className="home-stats">
            {stats.map((s) => (
              <div key={s.label} className={s.label === 'mô phỏng' ? 'is-key' : undefined}>
                <dt>{s.label}</dt>
                <dd>
                  <CountUp value={s.value} />
                </dd>
              </div>
            ))}
          </Reveal>
        </div>

        <Reveal as="figure" delay={1} className="home-hero-figure">
          <div className="home-hero-visual" ref={driftRef}>
            <HeroScene />
          </div>
          <figcaption className="home-hero-caption">
            <span className="home-hero-key home-hero-key--pulse">
              <span className="home-chip-dot is-active" aria-hidden="true" />
              vàng: lớp BFS vừa tới
            </span>
            <span className="home-hero-key">
              <span className="home-chip-dot is-visited" aria-hidden="true" />
              xanh: đã thăm
            </span>
            <span className="home-hero-key">
              <span className="home-chip-dot is-idle" aria-hidden="true" />
              xám: chưa tới
            </span>
          </figcaption>
        </Reveal>
      </section>

      <section
        id={ROADMAP_ANCHOR}
        className="container home-block home-roadmap"
        aria-labelledby="home-subjects-title"
        tabIndex={-1}
      >
        <Reveal>
          <p className="home-kicker">Học theo chuyên đề</p>
          <h2 id="home-subjects-title" className="home-h2">
            Chuyên đề
          </h2>
          <p className="home-sub">
            Đi từ nền tảng tới nâng cao; mỗi chuyên đề có lý thuyết, mô phỏng và bài tập.
          </p>
        </Reveal>
        <SubjectGrid />
      </section>

      <section className="container home-block" aria-labelledby="home-exam-title">
        <div className="home-road">
          <Reveal className="home-road-head">
            <p className="home-kicker">Theo kỳ thi</p>
            <h2 id="home-exam-title" className="home-h2">
              Lộ trình theo kỳ thi
            </h2>
            <p className="home-sub home-sub--tight">
              Mỗi lộ trình xếp sẵn thứ tự chuyên đề cho kỳ thi đã chọn. Tiến độ được lưu
              ngay trên máy.
            </p>
          </Reveal>
          <ExamPaths />
        </div>
      </section>
    </div>
  );
}
