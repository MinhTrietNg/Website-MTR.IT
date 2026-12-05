import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useReducer, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent } from 'react';
import { loadVisualization } from './registry';
import type {
  AlgorithmVisualization,
  CellState,
  StructureView,
  TraceStep,
  VizGraph,
  VizInputValues,
} from './types';
import InputPanel from './components/InputPanel';
import CodePanel from './components/CodePanel';
import GraphCanvas from './components/GraphCanvas';
import BoardCanvas from './components/BoardCanvas';
import StructurePanel from './components/StructurePanel';
import Controls from './components/Controls';
import type { Speed } from './components/Controls';
import Legend from './components/Legend';
import PredictPrompt from './components/PredictPrompt';
import {
  browserStorage,
  hasPredictions,
  initialPredictState,
  pendingPrediction,
  predictReducer,
  readPredictPref,
  shouldAsk,
  writePredictPref,
} from './predict';
import { useElementSize, usePrefersReducedMotion, useScrollHints } from './hooks';
import { PLAYER, STEP_MS, checkVizLimits } from './constants';
import './components/visualizer.css';

const { stripMin: STRIP_MIN, stripMax: STRIP_MAX } = PLAYER;

/** Các khung tự cuộn trong player; mép còn nội dung khuất sẽ được làm mờ. */
/** Phần chiều cao player tối đa dành cho hàng lời dẫn ở màn rộng. */
const DESC_WIDE_SHARE = 0.26;
const SCROLLERS =
  '.viz-player__legend, .viz-board__scroll, .viz-player__rail, .viz-struct, .viz-predict__result';

export interface CodeTracePlayerProps {
  /** Topic id; phải có file tương ứng trong `algorithms/`. */
  topicId: string;
}

type LoadState =
  | { status: 'loading' }
  | { status: 'missing' }
  | { status: 'error'; message: string }
  | { status: 'ready'; viz: AlgorithmVisualization };

/** Player đang giữ phím tắt mức trang (chỉ một player nhận phím). */
let keyOwner: symbol | null = null;

const CELL_ORDER: CellState[] = [
  'default',
  'active',
  'compare',
  'swap',
  'window',
  'selected',
  'sorted',
  'highlight',
  'muted',
];

export default function CodeTracePlayer({ topicId }: CodeTracePlayerProps) {
  const [load, setLoad] = useState<LoadState>({ status: 'loading' });

  useEffect(() => {
    let alive = true;
    setLoad({ status: 'loading' });
    loadVisualization(topicId)
      .then((viz) => {
        if (alive) setLoad(viz ? { status: 'ready', viz } : { status: 'missing' });
      })
      .catch((err: unknown) => {
        if (alive) {
          setLoad({ status: 'error', message: err instanceof Error ? err.message : String(err) });
        }
      });
    return () => {
      alive = false;
    };
  }, [topicId]);

  if (load.status === 'loading') {
    return (
      <div className="viz-player viz-player--state" role="status" aria-live="polite">
        <span className="viz-spinner" aria-hidden="true" />
        Đang tải mô phỏng...
      </div>
    );
  }
  if (load.status === 'missing') {
    return (
      <div className="viz-player viz-player--state" role="status">
        Chủ đề này chưa có mô phỏng code từng bước.
      </div>
    );
  }
  if (load.status === 'error') {
    return (
      <div className="viz-player viz-player--state" role="alert">
        Không tải được mô phỏng: {load.message}
      </div>
    );
  }
  return <Player key={load.viz.id} viz={load.viz} />;
}

function Player({ viz }: { viz: AlgorithmVisualization }) {
  // "Dữ liệu của em": null là dữ liệu mẫu; đổi dữ liệu thì dựng lại cả trace.
  const [custom, setCustom] = useState<VizInputValues | null>(null);
  const [inputOpen, setInputOpen] = useState(false);
  const inputPanelId = useId();
  // Lời báo lỗi của bảng nhập hiện ra SAU khi ô lỗi đã được focus và cuộn vào vùng
  // nhìn, nên có thể rơi ra sau tiêu đề hoặc hàng nút dính của tấm nhập (màn thấp).
  // Mỗi khi một lời báo xuất hiện, cuộn tấm vừa đủ để lời báo của ô đang focus (không
  // có thì lời báo đầu tiên) nằm trọn giữa tiêu đề và hàng nút.
  // Lời báo cũng có thể đã có sẵn từ lúc gõ (ô vừa gõ được kiểm ngay): khi focus quay
  // lại một ô đang lỗi, ví dụ sau khi bấm chạy, thì cuộn lại cho lời báo của ô đó.
  const watchInputErrors = useCallback((layer: HTMLDivElement | null) => {
    if (!layer || typeof MutationObserver === 'undefined') return;
    const reveal = (focusedOnly = false) => {
      const focused = document.activeElement?.closest('.viz-input__field');
      const err =
        focused?.querySelector<HTMLElement>('.viz-input__error') ??
        (focusedOnly ? null : layer.querySelector<HTMLElement>('.viz-input__error'));
      const form = err?.closest<HTMLElement>('form.viz-input');
      if (!err || !form) return;
      const box = form.getBoundingClientRect();
      let top = box.top;
      let bottom = box.bottom;
      const edge = (sel: string) => {
        const bar = form.querySelector<HTMLElement>(sel);
        return bar && getComputedStyle(bar).position === 'sticky' ? bar.getBoundingClientRect() : null;
      };
      const head = edge('.viz-input__head');
      const actions = edge('.viz-input__actions');
      if (head) top = Math.max(top, head.bottom);
      if (actions) bottom = Math.min(bottom, actions.top);
      const r = err.getBoundingClientRect();
      const gap = 4;
      if (r.top < top + gap) form.scrollTop -= top + gap - r.top;
      else if (r.bottom > bottom - gap) form.scrollTop += Math.min(r.bottom - bottom + gap, r.top - top - gap);
    };
    const observer = new MutationObserver((records) => {
      const added = records.some((m) =>
        [...m.addedNodes].some((n) => n instanceof HTMLElement && n.matches('.viz-input__error')),
      );
      if (added) reveal();
    });
    observer.observe(layer, { childList: true, subtree: true });
    // Chờ trình duyệt cuộn ô vừa focus vào vùng nhìn xong rồi mới chỉnh cho lời báo.
    let frame = 0;
    const onFocus = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => reveal(true));
    };
    layer.addEventListener('focusin', onFocus);
    return () => {
      observer.disconnect();
      layer.removeEventListener('focusin', onFocus);
      cancelAnimationFrame(frame);
    };
  }, []);
  const trace = useMemo<TraceStep[] | Error>(() => {
    try {
      return custom ? viz.buildTrace(custom) : viz.buildTrace();
    } catch (err) {
      return err instanceof Error ? err : new Error(String(err));
    }
  }, [viz, custom]);
  // Mô phỏng đồ thị nhận dữ liệu riêng: cảnh vẽ đồ thị dựng từ dữ liệu của em.
  const graph = useMemo<VizGraph | Error>(() => {
    try {
      return custom && viz.graphFor ? viz.graphFor(custom) : viz.graph;
    } catch (err) {
      return err instanceof Error ? err : new Error(String(err));
    }
  }, [viz, custom]);
  // DEV: cảnh báo khi mô tả bước hoặc bảng vượt giới hạn khuyến nghị, và khi trace
  // của dữ liệu riêng nhắc tới đỉnh hoặc cạnh không có trong đồ thị đang vẽ (graphFor lệch id với
  // buildTrace thì đỉnh, cạnh đó lặng lẽ không đổi màu).
  useEffect(() => {
    if (import.meta.env.DEV && custom && viz.graphFor && Array.isArray(trace) && !(graph instanceof Error)) {
      const nodeIds = new Set(graph.nodes.map((n) => n.id));
      const edgeIds = new Set(graph.edges.map((e) => e.id));
      const lost = new Set<string>();
      for (const s of trace) {
        for (const id of [...Object.keys(s.nodes ?? {}), ...Object.keys(s.badges ?? {})]) {
          if (!nodeIds.has(id)) lost.add(`đỉnh ${id}`);
        }
        for (const id of Object.keys(s.edges ?? {})) if (!edgeIds.has(id)) lost.add(`cạnh ${id}`);
      }
      if (lost.size > 0) {
        console.warn(`[VIZ_GRAPH] ${viz.id}: trace dùng id không có trong đồ thị: ${[...lost].join(', ')}`);
      }
    }
    if (Array.isArray(trace)) checkVizLimits(viz.id, trace);
  }, [viz, trace, graph, custom]);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>(1);
  const [legendOpen, setLegendOpen] = useState(true);
  const [focused, setFocused] = useState(false);
  // Điện thoại: mặc định xem "Dữ liệu" (cảnh + cấu trúc), code mở bằng tab.
  const [panel, setPanel] = useState<'code' | 'data'>(() =>
    typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches ? 'data' : 'code',
  );
  const reducedMotion = usePrefersReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  useScrollHints(rootRef, SCROLLERS);
  const descRef = useRef<HTMLDivElement>(null);
  const [descMore, setDescMore] = useState(false);
  // Chế độ "Đoán trước": mặc định tắt, nhớ lựa chọn qua localStorage.
  const [predictOn, setPredictOn] = useState(() => readPredictPref(browserStorage()));
  const [pState, dispatchPredict] = useReducer(predictReducer, initialPredictState);

  // Hộp mô tả cao theo phân vị PLAYER.descQuantile chiều cao các câu của cả trace (đo
  // theo bề ngang hiện tại, cố định suốt trace nên không nhảy), làm tròn theo số dòng
  // trọn vẹn. Câu dài hiếm gặp cuộn trong hộp, đáy mờ báo còn chữ; câu ngắn căn giữa dọc.
  const measureRef = useRef<HTMLDivElement>(null);
  const descSize = useElementSize(descRef);
  const [stepH, setStepH] = useState<number | null>(null);
  const descTexts = useMemo(() => {
    if (!Array.isArray(trace)) return [] as string[];
    return [...new Set(trace.map((s) => s.description))];
  }, [trace]);
  useLayoutEffect(() => {
    const m = measureRef.current;
    const d = descRef.current;
    if (!m || !d || descSize.width === 0) return;
    const p = m.querySelector('p');
    if (!p) return;
    const hint = m.querySelector<HTMLElement>('.viz-player__hint');
    const hs: number[] = [];
    if (hint) hint.style.display = 'none';
    for (const text of descTexts) {
      p.textContent = text;
      hs.push(m.scrollHeight);
    }
    // Bước 0 có thêm dòng gợi ý phím: đo cả mô tả bước 0 lẫn dòng gợi ý.
    if (hint && Array.isArray(trace) && trace.length > 0) {
      hint.style.display = '';
      p.textContent = trace[0].description;
      hs.push(m.scrollHeight);
    }
    if (hs.length === 0) return;
    hs.sort((a, b) => a - b);
    // Hàng lời dẫn cao theo câu dài nhất (cố định suốt trace nên cảnh không nhảy); hộp
    // lời dẫn trong hàng cao theo câu đang hiện (xem CSS), nên câu ngắn không để trống.
    const want = hs[hs.length - 1];
    const cs = getComputedStyle(d);
    const pad = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) + parseFloat(cs.borderTopWidth) + parseFloat(cs.borderBottomWidth);
    // Trần theo số dòng trọn vẹn để câu dài không bị cắt ngang giữa dòng. Màn rộng cho
    // hàng lời dẫn tới DESC_WIDE_SHARE chiều cao player để câu dài nhất hiện trọn.
    const lh = parseFloat(getComputedStyle(p).lineHeight) || 20;
    const rootH = rootRef.current?.clientHeight ?? 0;
    const cap = lh >= 20 ? Math.max(PLAYER.descMax, Math.round(rootH * DESC_WIDE_SHARE)) : PLAYER.descMaxNarrow;
    const body = Math.min(want, Math.max(lh, Math.floor((cap - pad) / lh) * lh));
    const h = Math.max(PLAYER.descMin, Math.ceil(body + pad));
    setStepH((prev) => (prev === h ? prev : h));
  }, [descTexts, descSize.width, trace]);

  // Mô tả dài hơn khung: về đầu và hiện mờ đáy báo còn chữ (cuộn trong khung).
  useEffect(() => {
    const d = descRef.current;
    if (!d) return;
    d.scrollTop = 0;
    const check = () => setDescMore(d.scrollHeight > d.clientHeight + 1 && d.scrollTop + d.clientHeight < d.scrollHeight - 1);
    check();
    d.addEventListener('scroll', check, { passive: true });
    return () => d.removeEventListener('scroll', check);
  }, [index, pState.pending, pState.choice]);

  const steps = Array.isArray(trace) ? trace : [];
  const total = steps.length;
  const last = total - 1;
  const canPredict = useMemo(() => hasPredictions(steps), [steps]);
  const predictActive = predictOn && canPredict;

  // Thông tin suy ra từ cả trace để bố cục không nhảy giữa các bước.
  const derived = useMemo(() => {
    const isBoard =
      viz.stage === 'board' ||
      (viz.graph.nodes.length === 0 && steps.some((s) => s.board !== undefined));
    const varNames: string[] = [];
    const seenVar = new Set<string>();
    const badgeChars: Record<string, number> = {};
    const cellSeen = new Set<CellState>();
    // Giá trị dài nhất của từng biến, để đo dải biến một lần cho cả trace.
    const varLongest: Record<string, string> = {};
    // Mỗi cấu trúc (theo tiêu đề) lấy bản có nhiều phần tử nhất trong trace.
    const fullest = new Map<string, StructureView>();
    for (const s of steps) {
      for (const v of s.structures) {
        const cur = fullest.get(v.title);
        if (!cur || v.items.length > cur.items.length) fullest.set(v.title, v);
      }
      for (const [k, v] of Object.entries(s.variables ?? {})) {
        if (!seenVar.has(k)) {
          seenVar.add(k);
          varNames.push(k);
        }
        if (v.length > (varLongest[k] ?? '').length) varLongest[k] = v;
      }
      for (const [id, b] of Object.entries(s.badges ?? {})) {
        badgeChars[id] = Math.max(badgeChars[id] ?? 0, [...b].length);
      }
      for (const r of s.board?.rows ?? []) {
        for (const c of r.cells) cellSeen.add(c.state ?? 'default');
      }
    }
    const cellStates = CELL_ORDER.filter((c) => cellSeen.has(c));
    const boards = steps.map((s) => s.board);
    const hasBoard = boards.some((b) => b !== undefined);
    const structsMax = [...fullest.values()];
    return { isBoard, hasBoard, varNames, varLongest, structsMax, badgeChars, cellStates, boards };
  }, [viz, steps]);

  // Dải dưới cảnh chỉ cao vừa nội dung nhiều nhất của cả trace (đo một lần bằng bản
  // sao ẩn: giá trị biến dài nhất, mỗi cấu trúc ở lúc nhiều phần tử nhất), phần dư
  // nhường cho cảnh. Trần là --viz-strip-h của CSS; vượt trần thì giữ số đo của CSS
  // và nội dung cuộn trong dải. Cảnh bảng không có biến lẫn cấu trúc thì dải thu về 0.
  // Số đo cố định suốt trace nên không vùng nào xê dịch giữa các bước. Cảnh đồ thị
  // chỉ dùng dải này ở bề ngang trung bình (bề ngang rộng xếp thành cột riêng).
  const stripEmpty = derived.varNames.length === 0 && derived.structsMax.length === 0;
  const railRef = useRef<HTMLElement>(null);
  const railMeasureRef = useRef<HTMLDivElement>(null);
  const railSize = useElementSize(railRef);
  const [stripH, setStripH] = useState<number | null>(null);
  useLayoutEffect(() => {
    if (stripEmpty) {
      setStripH(derived.isBoard ? 0 : null);
      return;
    }
    const m = railMeasureRef.current;
    const root = rootRef.current;
    if (!m || !root || railSize.width === 0) return;
    const cap = parseFloat(getComputedStyle(root).getPropertyValue('--viz-strip-h')) || STRIP_MAX;
    const h = Math.ceil(m.offsetHeight);
    const next = h > cap ? null : Math.max(STRIP_MIN, h);
    setStripH((prev) => (prev === next ? prev : next));
    // derived: dữ liệu của em đổi thì đo lại dải theo trace mới.
  }, [derived, stripEmpty, railSize.width]);

  // Dải/panel dữ liệu tự cuộn (chỉ trong khung của nó, không cuộn trang) tới phần tử
  // đang xét hoặc vừa thêm, để trên điện thoại không phải tự tìm trong danh sách dài.
  useLayoutEffect(() => {
    const rail = railRef.current;
    if (!rail || rail.offsetParent === null) return;
    const live = [...rail.querySelectorAll<HTMLElement>(
      '.viz-item--active, .viz-item--new, .viz-cell--active, .viz-cell--new',
    )].filter((e) => !e.closest('.viz-rail-measure'));
    const target = live[0];
    if (!target) return;
    // Đi từ phần tử lên tới rail, chỉnh scrollTop của từng khung cuộn trên đường đi.
    let box = target.parentElement;
    while (box && rail.contains(box)) {
      if (box.scrollHeight > box.clientHeight + 1) {
        const b = box.getBoundingClientRect();
        const r = target.getBoundingClientRect();
        // Chừa 24px để phần tử không nằm trong mép mờ báo còn nội dung.
        if (r.top < b.top + 24) box.scrollTop -= b.top + 24 - r.top;
        else if (r.bottom > b.bottom - 24) box.scrollTop += r.bottom - (b.bottom - 24);
      }
      if (box === rail) break;
      box = box.parentElement;
    }
  }, [index, panel]);

  /**
   * Đi tới đúng một bước. Chế độ đoán trước bật và bước kế có câu hỏi chưa trả
   * lời: dừng tự chạy, chưa hiện bước đó mà mở thẻ câu hỏi.
   */
  const stepForward = useCallback(
    (from: number) => {
      const to = Math.min(last, from + 1);
      if (to === from) return;
      if (shouldAsk(steps, predictActive, pState, from, to)) {
        setPlaying(false);
        dispatchPredict({ type: 'ask', step: to });
        return;
      }
      setIndex(to);
    },
    [last, steps, predictActive, pState],
  );
  /** Rời câu hỏi đang chờ (không chấm) trước khi lùi, kéo thanh hay về đầu. */
  const cancelAsk = useCallback(() => dispatchPredict({ type: 'cancel' }), []);

  // Tự chạy bước tiếp theo khi đang phát; dừng ở bước cuối.
  useEffect(() => {
    if (!playing) return;
    if (index >= last) {
      setPlaying(false);
      return;
    }
    const t = window.setTimeout(() => stepForward(index), STEP_MS / speed);
    return () => window.clearTimeout(t);
  }, [playing, index, last, speed, stepForward]);

  // Chế độ tập trung: khoá cuộn trang phía sau, Esc để thoát.
  useEffect(() => {
    if (!focused) return;
    // Khoá cuộn trang bằng class (global.css lo phần style), không ghi style inline lên html.
    const html = document.documentElement;
    html.classList.add('is-viz-focus');
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') setFocused(false);
    };
    window.addEventListener('keydown', onKey);
    rootRef.current?.focus({ preventScroll: true });
    return () => {
      html.classList.remove('is-viz-focus');
      window.removeEventListener('keydown', onKey);
    };
  }, [focused]);

  const asking = pState.pending !== null;
  const togglePlay = useCallback(() => {
    if (playing) {
      setPlaying(false);
      return;
    }
    // Đang chờ trả lời: phải trả lời hoặc bỏ qua trước khi chạy tiếp.
    if (asking) return;
    if (index >= last) {
      // Chạy lại từ đầu là một lượt xem mới.
      setIndex(0);
      dispatchPredict({ type: 'restart' });
    }
    setPlaying(true);
  }, [playing, asking, index, last]);
  const prev = useCallback(() => {
    setPlaying(false);
    // Đang hỏi trước bước index + 1: lùi chỉ đóng câu hỏi, giữ bước đang xem.
    if (asking) {
      cancelAsk();
      return;
    }
    setIndex((i) => Math.max(0, i - 1));
  }, [asking, cancelAsk]);
  const next = useCallback(() => {
    setPlaying(false);
    if (asking) return;
    stepForward(index);
  }, [asking, stepForward, index]);
  const reset = useCallback(() => {
    setPlaying(false);
    // Về đầu là bắt đầu lượt xem mới: xoá bộ đếm và các câu đã trả lời.
    dispatchPredict({ type: 'restart' });
    setIndex(0);
  }, []);
  const toEnd = useCallback(() => {
    setPlaying(false);
    cancelAsk();
    setIndex(last);
  }, [last, cancelAsk]);
  const seek = useCallback(
    (i: number) => {
      setPlaying(false);
      cancelAsk();
      setIndex(i);
    },
    [cancelAsk],
  );
  const togglePredict = useCallback(() => {
    writePredictPref(browserStorage(), !predictOn);
    setPredictOn(!predictOn);
    cancelAsk();
  }, [predictOn, cancelAsk]);
  const choosePredict = useCallback(
    (choice: number) => {
      const p = pendingPrediction(steps, pState);
      if (p) dispatchPredict({ type: 'choose', choice, answer: p.answer });
    },
    [steps, pState],
  );
  const revealPredict = useCallback(() => {
    const to = pState.pending;
    dispatchPredict({ type: 'reveal' });
    if (to !== null) setIndex(to);
    rootRef.current?.focus({ preventScroll: true });
  }, [pState.pending]);
  const skipPredict = useCallback(() => {
    const to = pState.pending;
    dispatchPredict({ type: 'skip' });
    if (to !== null) setIndex(to);
    rootRef.current?.focus({ preventScroll: true });
  }, [pState.pending]);
  /** Chạy với dữ liệu mới (null: dữ liệu mẫu): lượt xem mới từ bước 0. */
  const runWith = useCallback((values: VizInputValues | null) => {
    setPlaying(false);
    dispatchPredict({ type: 'restart' });
    setIndex(0);
    setCustom(values);
  }, []);
  const focusInputButton = () =>
    rootRef.current?.querySelector<HTMLElement>('.viz-controls__input')?.focus({ preventScroll: true });
  const applyInput = useCallback(
    (values: VizInputValues) => {
      runWith(values);
      setInputOpen(false);
      focusInputButton();
    },
    [runWith],
  );
  const resetInput = useCallback(() => runWith(null), [runWith]);
  const closeInput = useCallback(() => {
    setInputOpen(false);
    focusInputButton();
  }, []);
  const toggleInput = useCallback(() => {
    setPlaying(false);
    setInputOpen((o) => !o);
  }, []);
  const toggleFocus = useCallback(() => setFocused((f) => !f), []);
  const toggleLegend = useCallback(() => setLegendOpen((o) => !o), []);

  /** Xử lý phím tắt; trả về true nếu đã dùng phím. */
  const handleKey = (e: { key: string; target: EventTarget | null; ctrlKey: boolean; altKey: boolean; metaKey: boolean }, global: boolean): boolean => {
    if (e.ctrlKey || e.altKey || e.metaKey) return false;
    // Menu chủ đề đang mở: phím thuộc về menu, player không nhận.
    if (document.documentElement.classList.contains('is-menu-open')) return false;
    const el = e.target instanceof HTMLElement ? e.target : null;
    if (el) {
      const tag = el.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || el.isContentEditable) return false;
      // Ở mức trang: nhường phím cho nút/liên kết/thanh tab đang có focus bên ngoài player.
      if (global && el !== document.body && el.closest('button, a, [role="tablist"], [role="menu"], [role="listbox"], [role="slider"]')) {
        return false;
      }
      if (e.key === ' ' && tag === 'BUTTON') return false;
    }
    switch (e.key) {
      case ' ':
        togglePlay();
        return true;
      case 'ArrowLeft':
        prev();
        return true;
      case 'ArrowRight':
        next();
        return true;
      case 'Home':
        reset();
        return true;
      case 'End':
        toEnd();
        return true;
      case 'f':
      case 'F':
        toggleFocus();
        return true;
      default:
        return false;
    }
  };
  const keyRef = useRef(handleKey);
  keyRef.current = handleKey;

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (handleKey(e, false)) e.preventDefault();
  };

  // Phím tắt ở mức trang khi player đang hiển thị và focus chưa ở đâu cụ thể.
  // Chỉ player được thấy gần nhất nhận phím.
  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const me = Symbol('player');
    let visible = false;
    const io = new IntersectionObserver(([en]) => {
      visible = (en?.intersectionRatio ?? 0) > 0.3;
      if (visible) keyOwner = me;
      else if (keyOwner === me) keyOwner = null;
    }, { threshold: [0, 0.3, 0.6] });
    io.observe(el);
    const onDocKey = (e: globalThis.KeyboardEvent) => {
      if (e.defaultPrevented || !visible || keyOwner !== me) return;
      if (el.contains(e.target as Node)) return; // đã xử lý ở onKeyDown của player
      if (keyRef.current(e, true)) e.preventDefault();
    };
    document.addEventListener('keydown', onDocKey);
    return () => {
      io.disconnect();
      document.removeEventListener('keydown', onDocKey);
      if (keyOwner === me) keyOwner = null;
    };
    // Gắn một lần cho mỗi player; phím đọc handler mới nhất qua keyRef.
  }, [total]);

  const failure = !Array.isArray(trace) ? trace : graph instanceof Error ? graph : null;
  if (failure || !Array.isArray(trace) || graph instanceof Error) {
    return (
      <div className="viz-player viz-player--state" role="alert">
        Lỗi khi sinh các bước mô phỏng: {failure?.message}
        {custom && (
          <button type="button" className="viz-btn" onClick={resetInput}>
            Về dữ liệu mẫu
          </button>
        )}
      </div>
    );
  }
  if (total === 0) {
    return (
      <div className="viz-player viz-player--state" role="status">
        Mô phỏng này chưa có bước nào.
      </div>
    );
  }

  const step = trace[Math.min(index, last)];
  const askP = pendingPrediction(steps, pState);
  // Dải "dòng đang chạy" cho điện thoại khi đang xem tab Dữ liệu.
  const firstLine = Array.isArray(step.line) ? Math.min(...step.line) : step.line;
  // Bài có dữ liệu nằm trong code: hiện code khớp với dữ liệu của em.
  const shownCode = custom && viz.codeFor ? viz.codeFor(custom) : viz.code;
  const runLine = { no: firstLine, text: (shownCode.split('\n')[firstLine - 1] ?? '').trim() };
  const cls = [
    'viz-player',
    derived.isBoard ? 'viz-player--board' : 'viz-player--graph',
    reducedMotion ? 'viz-player--still' : '',
    focused ? 'viz-player--focus' : '',
    legendOpen ? '' : 'viz-player--nolegend',
    `viz-player--panel-${panel}`,
    stripH === 0 ? 'viz-player--nostrip' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      ref={rootRef}
      className={cls}
      tabIndex={0}
      onKeyDown={onKeyDown}
      role="region"
      data-step={Math.min(index, last)}
      data-total={total}
      aria-label={`Mô phỏng ${viz.title}. Phím cách: chạy hoặc dừng; mũi tên trái, phải: lùi, tới; Home, End: về đầu, về cuối; F: tập trung.`}
    >
      <h2 className="viz-sr">{viz.title}</h2>
      <div
        className="viz-player__grid"
        style={
          {
            ...(stepH ? { '--viz-step-h': `${stepH}px` } : {}),
            ...(stripH !== null ? { '--viz-strip-h': `${stripH}px` } : {}),
          } as CSSProperties
        }
      >
        <div className="viz-player__code">
          <CodePanel code={shownCode} line={step.line} reducedMotion={reducedMotion} />
        </div>

        {legendOpen && (
          <div className="viz-player__legend">
            <Legend items={viz.legend} cellStates={derived.isBoard ? derived.cellStates : undefined} />
          </div>
        )}

        <div className="viz-player__stage">
          {derived.isBoard ? (
            <BoardCanvas boards={derived.boards} index={Math.min(index, last)} reducedMotion={reducedMotion} />
          ) : (
            <div className={`viz-scene${derived.hasBoard ? ' viz-scene--dual' : ''}`}>
              <div className="viz-scene__graph">
                <GraphCanvas
                  graph={graph}
                  nodes={step.nodes}
                  edges={step.edges}
                  badges={step.badges}
                  badgeChars={derived.badgeChars}
                />
              </div>
              {derived.hasBoard && (
                <div className="viz-scene__board">
                  <BoardCanvas
                    boards={derived.boards}
                    index={Math.min(index, last)}
                    reducedMotion={reducedMotion}
                    compact
                  />
                </div>
              )}
            </div>
          )}
        </div>

        <div
          ref={descRef}
          className={`viz-player__desc${descMore ? ' viz-player__desc--more' : ''}${asking ? ' viz-player__desc--ask' : ''}`}
          aria-live={playing || asking ? 'off' : 'polite'}
          aria-atomic={asking ? undefined : true}
        >
          {askP && pState.pending !== null && (
            <PredictPrompt
              prediction={askP}
              stepNo={pState.pending + 1}
              choice={pState.choice}
              fallbackExplain={steps[pState.pending]?.description ?? ''}
              correct={pState.correct}
              answered={pState.answered}
              onChoose={choosePredict}
              onSkip={skipPredict}
              onReveal={revealPredict}
            />
          )}
          <div className="viz-player__desc-body" hidden={asking}>
            <span className="viz-player__step">
              Bước {index + 1}/{total}
            </span>
            {custom && (
              <span className="viz-custom-chip">
                Dữ liệu của em
                <button
                  type="button"
                  className="viz-custom-chip__reset"
                  onClick={() => {
                    resetInput();
                    // Chip biến mất cùng nút: giữ focus trong player.
                    rootRef.current?.focus({ preventScroll: true });
                  }}
                  aria-label="Về dữ liệu mẫu"
                >
                  Về mẫu
                </button>
              </span>
            )}
            {/* Đang hỏi thì điểm đã hiện trong thẻ câu hỏi; không lặp lại ở đây. */}
            {predictActive && !asking && pState.answered > 0 && (
              <span className="viz-predict__tally">
                Đoán đúng {pState.correct}/{pState.answered}
              </span>
            )}
            <p key={index}>{step.description}</p>
            {index === 0 && !playing && (
              <p className="viz-player__hint">
                <span className="viz-hide-sm">Bấm ▶| Bước sau hoặc phím → để chạy từng dòng.</span>
                <span className="viz-only-sm">Chạm ▶| để chạy từng dòng.</span>
              </p>
            )}
          </div>
          <div className="viz-desc-measure" ref={measureRef} aria-hidden="true">
            <span className="viz-player__step">
              Bước {total}/{total}
            </span>
            {custom && (
              <span className="viz-custom-chip">
                Dữ liệu của em <span className="viz-custom-chip__reset">Về mẫu</span>
              </span>
            )}
            <p />
            <p className="viz-player__hint">
              <span className="viz-hide-sm">Bấm ▶| Bước sau hoặc phím → để chạy từng dòng.</span>
              <span className="viz-only-sm">Chạm ▶| để chạy từng dòng.</span>
            </p>
          </div>
        </div>

        <div className="viz-player__tabs" role="group" aria-label="Chọn bảng hiển thị">
          <button
            type="button"
            className={`viz-tab${panel === 'data' ? ' viz-tab--on' : ''}`}
            aria-pressed={panel === 'data'}
            onClick={() => setPanel('data')}
          >
            Dữ liệu
          </button>
          <button
            type="button"
            className={`viz-tab${panel === 'code' ? ' viz-tab--on' : ''}`}
            aria-pressed={panel === 'code'}
            onClick={() => setPanel('code')}
          >
            Code
          </button>
          <span className="viz-runline" aria-hidden="true" title={runLine.text}>
            <b>{runLine.no}</b> {runLine.text}
          </span>
        </div>

        <aside ref={railRef} className="viz-player__rail" aria-label="Biến và cấu trúc dữ liệu" tabIndex={0}>
          <StructurePanel
            structures={step.structures}
            variables={step.variables}
            varNames={derived.varNames}
          />
          {!stripEmpty && (
            <div className="viz-rail-measure" aria-hidden="true">
              <div ref={railMeasureRef}>
                <StructurePanel
                  structures={derived.structsMax}
                  variables={derived.varLongest}
                  varNames={derived.varNames}
                />
              </div>
            </div>
          )}
        </aside>

        <div className="viz-player__dock">
          <Controls
            index={index}
            total={total}
            playing={playing}
            speed={speed}
            legendOpen={legendOpen}
            focused={focused}
            onTogglePlay={togglePlay}
            onPrev={prev}
            onNext={next}
            onReset={reset}
            onSeek={seek}
            onSpeed={setSpeed}
            onToggleLegend={toggleLegend}
            onToggleFocus={toggleFocus}
            predict={
              canPredict
                ? { on: predictOn, correct: pState.correct, answered: pState.answered, onToggle: togglePredict }
                : undefined
            }
            input={
              viz.input
                ? { open: inputOpen, custom: custom !== null, onToggle: toggleInput, panelId: inputPanelId }
                : undefined
            }
          />
        </div>
      </div>
      {viz.input && inputOpen && (
        <div id={inputPanelId} className="viz-input-layer" ref={watchInputErrors}>
          <InputPanel
            spec={viz.input}
            applied={custom}
            onApply={applyInput}
            onReset={resetInput}
            onClose={closeInput}
          />
        </div>
      )}
    </div>
  );
}
