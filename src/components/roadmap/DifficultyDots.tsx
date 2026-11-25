import './DifficultyDots.css';

interface DifficultyDotsProps {
  level: number;
  max?: number;
}

/** Độ khó dạng chấm tròn, kèm nhãn cho trình đọc màn hình. */
export default function DifficultyDots({ level, max = 5 }: DifficultyDotsProps) {
  const value = Math.min(max, Math.max(0, Math.round(level)));
  return (
    <span
      className="roadmap-dots"
      role="img"
      aria-label={`Độ khó ${value}/${max}`}
      title={`Độ khó ${value}/${max}`}
    >
      {Array.from({ length: max }, (_, i) => (
        <span
          key={i}
          className={i < value ? 'roadmap-dots__dot is-on' : 'roadmap-dots__dot'}
        />
      ))}
    </span>
  );
}
