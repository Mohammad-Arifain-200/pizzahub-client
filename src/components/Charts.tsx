import { useState } from 'react';

export interface BarChartDatum {
  label: string;
  value: number;
  secondaryValue?: number;
}

export function SimpleBarChart({
  title,
  subtitle,
  data,
  valuePrefix = '',
  barColor = '#EA6428',
}: {
  title: string;
  subtitle?: string;
  data: BarChartDatum[];
  valuePrefix?: string;
  barColor?: string;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const maxVal = Math.max(...data.map((d) => d.value), 1);

  return (
    <div className="rounded-2xl border border-stone-200 dark:border-stone-800/80 bg-white dark:bg-[#191513] p-5 shadow-sm">
      <div className="flex items-start justify-between gap-4 mb-5">
        <div>
          <h3 className="font-display text-lg font-semibold uppercase tracking-tight text-[#1B1918] dark:text-white">
            {title}
          </h3>
          {subtitle && (
            <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">{subtitle}</p>
          )}
        </div>
        {hoveredIdx !== null && data[hoveredIdx] && (
          <div className="text-right font-mono-tabular text-xs">
            <span className="text-stone-500 dark:text-stone-400 mr-1.5">
              {data[hoveredIdx].label}:
            </span>
            <span className="font-bold text-[#1B1918] dark:text-white">
              {valuePrefix}
              {data[hoveredIdx].value}
            </span>
          </div>
        )}
      </div>

      <div className="h-44 flex items-end gap-3 pt-4 border-b border-stone-200 dark:border-stone-800">
        {data.map((d, i) => {
          const pct = Math.max((d.value / maxVal) * 100, 6);
          const isHovered = hoveredIdx === i;
          return (
            <div
              key={d.label}
              onMouseEnter={() => setHoveredIdx(i)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="flex-1 flex flex-col items-center justify-end h-full group cursor-pointer"
            >
              <span className="font-mono-tabular text-[11px] font-medium text-stone-500 dark:text-stone-400 mb-1.5 opacity-80 group-hover:opacity-100">
                {valuePrefix}
                {d.value}
              </span>
              <div
                className="w-full max-w-[38px] rounded-t-lg transition-all duration-200"
                style={{
                  height: `${pct}%`,
                  backgroundColor: barColor,
                  opacity: hoveredIdx === null || isHovered ? 1 : 0.45,
                }}
              />
            </div>
          );
        })}
      </div>

      <div className="flex items-center gap-3 pt-2.5">
        {data.map((d) => (
          <div
            key={d.label}
            className="flex-1 text-center text-[11px] font-medium text-stone-500 dark:text-stone-400 truncate"
          >
            {d.label}
          </div>
        ))}
      </div>
    </div>
  );
}

export interface DonutSegment {
  label: string;
  value: number;
  color: string;
}

export function DonutBreakdownChart({
  title,
  subtitle,
  segments,
  centerLabel,
}: {
  title: string;
  subtitle?: string;
  segments: DonutSegment[];
  centerLabel: string;
}) {
  const total = segments.reduce((s, item) => s + item.value, 0);
  const safeTotal = total > 0 ? total : 1;
  const radius = 52;
  const circumference = 2 * Math.PI * radius;

  let cumulativeOffset = 0;

  return (
    <div className="rounded-2xl border border-stone-200 dark:border-stone-800/80 bg-white dark:bg-[#191513] p-5 shadow-sm">
      <div className="mb-4">
        <h3 className="font-display text-lg font-semibold uppercase tracking-tight text-[#1B1918] dark:text-white">
          {title}
        </h3>
        {subtitle && (
          <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">{subtitle}</p>
        )}
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-6">
        <div className="relative w-36 h-36 shrink-0">
          <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90">
            <circle
              cx="70"
              cy="70"
              r={radius}
              fill="none"
              stroke="currentColor"
              className="text-stone-200 dark:text-stone-800"
              strokeWidth="16"
            />
            {segments.map((seg) => {
              const dashLength = (seg.value / safeTotal) * circumference;
              const dashOffset = -cumulativeOffset;
              cumulativeOffset += dashLength;
              if (seg.value === 0) return null;
              return (
                <circle
                  key={seg.label}
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth="16"
                  strokeDasharray={`${dashLength} ${circumference}`}
                  strokeDashoffset={dashOffset}
                  strokeLinecap="butt"
                />
              );
            })}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="font-mono-tabular text-2xl font-bold text-[#1B1918] dark:text-white">
              {total}
            </span>
            <span className="text-[11px] text-stone-500 dark:text-stone-400">{centerLabel}</span>
          </div>
        </div>

        <div className="flex-1 w-full space-y-2.5">
          {segments.map((seg) => {
            const pct = total > 0 ? Math.round((seg.value / total) * 100) : 0;
            return (
              <div key={seg.label} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-sm shrink-0"
                    style={{ backgroundColor: seg.color }}
                  />
                  <span className="text-stone-700 dark:text-stone-300 truncate">{seg.label}</span>
                </div>
                <div className="font-mono-tabular text-[#1B1918] dark:text-white font-semibold shrink-0">
                  {seg.value}{' '}
                  <span className="text-stone-500 dark:text-stone-400 font-normal">({pct}%)</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
