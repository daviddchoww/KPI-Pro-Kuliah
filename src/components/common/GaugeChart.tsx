import { PolarAngleAxis, RadialBar, RadialBarChart } from 'recharts';
import { formatScore } from '@/lib/format';
import { useReducedMotion } from '@/lib/useReducedMotion';

interface GaugeChartProps {
  value: number;
  label?: string;
  size?: number;
}

export function GaugeChart({ value, label, size = 188 }: GaugeChartProps) {
  const reduceMotion = useReducedMotion();
  const clamped = Math.min(100, Math.max(0, value));
  const data = [{ value: clamped }];

  return (
    <div
      className="relative"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`Skor ${formatScore(clamped)} dari 100${label ? `, ${label}` : ''}`}
    >
      <svg width="0" height="0" className="absolute" aria-hidden="true">
        <defs>
          <linearGradient id="gauge-gradient" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--chart-2)" />
            <stop offset="100%" stopColor="var(--primary)" />
          </linearGradient>
        </defs>
      </svg>
      <RadialBarChart
        width={size}
        height={size}
        cx="50%"
        cy="50%"
        innerRadius="78%"
        outerRadius="100%"
        barSize={14}
        data={data}
        startAngle={90}
        endAngle={-270}
      >
        <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
        <RadialBar
          background={{ fill: 'var(--muted)' }}
          dataKey="value"
          cornerRadius={999}
          fill="url(#gauge-gradient)"
          isAnimationActive={!reduceMotion}
          animationDuration={900}
        />
      </RadialBarChart>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center" aria-hidden="true">
        <span className="tabular text-4xl font-extrabold tracking-tight text-foreground">
          {formatScore(clamped)}
        </span>
        <span className="text-xs font-medium text-muted-foreground">dari 100</span>
        {label && <span className="mt-1 text-xs text-muted-foreground">{label}</span>}
      </div>
    </div>
  );
}
