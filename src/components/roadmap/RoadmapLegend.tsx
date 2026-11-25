import StatusIcon, { VizIcon } from './StatusIcon';
import RelevanceBadge from './RelevanceBadge';
import DifficultyDots from './DifficultyDots';
import './RoadmapLegend.css';

/** Chú giải ký hiệu của roadmap. */
export default function RoadmapLegend() {
  return (
    <dl className="roadmap-legend" aria-label="Chú giải">
      <div className="roadmap-legend__item roadmap-legend__item--done">
        <dt><StatusIcon status="done" /></dt>
        <dd>Đã học xong</dd>
      </div>
      <div className="roadmap-legend__item roadmap-legend__item--open">
        <dt><StatusIcon status="open" /></dt>
        <dd>Đang mở</dd>
      </div>
      <div className="roadmap-legend__item roadmap-legend__item--locked">
        <dt><StatusIcon status="locked" /></dt>
        <dd>Chưa mở khoá</dd>
      </div>
      <span className="roadmap-legend__sep" aria-hidden="true" />
      <div className="roadmap-legend__item roadmap-legend__item--viz">
        <dt><VizIcon /></dt>
        <dd>Có mô phỏng</dd>
      </div>
      <div className="roadmap-legend__item">
        <dt><DifficultyDots level={3} /></dt>
        <dd>Độ khó</dd>
      </div>
      <div className="roadmap-legend__item roadmap-legend__item--badges">
        <dt className="roadmap-legend__sr">Mức liên quan HSG</dt>
        <dd>
          <RelevanceBadge value="core" />
          <RelevanceBadge value="important" />
          <RelevanceBadge value="advanced" />
        </dd>
      </div>
      <div className="roadmap-legend__item roadmap-legend__hint">
        <dt className="roadmap-legend__sr">Liên kết</dt>
        <dd>
          Di chuột hoặc Tab vào một thẻ để xem toàn bộ liên kết của nó; chip
          “Cần: …” là chủ đề tiên quyết nằm xa.
        </dd>
      </div>
    </dl>
  );
}
