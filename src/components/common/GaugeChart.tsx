import { PolarAngleAxis, RadialBar, RadialBarChart } from 'recharts';
import { formatScore } from '@/lib/format';

interface GaugeChartProps {
  value: number;
  label?: string;
  size?: number;
}

export function GaugeChart({ value, label, size = 180 }: GaugeChartProps) {
  const clamped = Math.min(100, Math.max(0, value));
  const data = [{ value: clamped }];

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <RadialBarChart
        width={size}
        height={size}
        cx="50%"
        cy="50%"
        innerRadius="75%"
        outerRadius="100%"
        barSize={14}
        data={data}
        startAngle={90}
        endAngle={-270}
      >
        <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
        <RadialBar background dataKey="value" cornerRadius={999} fill="var(--color-primary)" />
      </RadialBarChart>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-bold text-foreground">
          {formatScore(clamped)}
          <span className="text-base font-normal text-muted-foreground">/100</span>
        </span>
        {label && <span className="mt-1 text-xs text-muted-foreground">{label}</span>}
      </div>
    </div>
  );
}
