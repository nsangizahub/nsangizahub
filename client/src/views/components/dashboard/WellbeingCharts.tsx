import { useState } from 'react';
import type { CheckInEntry } from '../../../models/nsangizaModels';

export function MoodTrendChart({ entries }: { entries: CheckInEntry[] }) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const ordered = [...entries]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-10);

  if (ordered.length === 0) {
    return (
      <div className="flex h-[200px] items-center justify-center rounded-[8px] border border-dashed border-[#d4e7d3] bg-[#f7fcf6] text-[13px] text-[#4a5e48]">
        Record a check-in to visualise your mood and stress trend.
      </div>
    );
  }

  const width = 560;
  const height = 210;
  const padX = 36;
  const padY = 24;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const xAt = (i: number) =>
    ordered.length === 1 ? width / 2 : padX + (i / (ordered.length - 1)) * innerW;
  const yAt = (val: number) => padY + ((5 - val) / 4) * innerH;

  const moodPts = ordered.map((e, i) => `${xAt(i)},${yAt(e.mood)}`).join(' ');
  const stressPts = ordered.map((e, i) => `${xAt(i)},${yAt(e.stress)}`).join(' ');

  const moodArea = `M ${xAt(0)},${height - padY} ${ordered
    .map((e, i) => `L ${xAt(i)},${yAt(e.mood)}`)
    .join(' ')} L ${xAt(ordered.length - 1)},${height - padY} Z`;

  const active = hoveredIdx !== null ? ordered[hoveredIdx] : ordered[ordered.length - 1];

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[12px]">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5 text-[#173812]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#5db14d]" />
            Mood (1–5)
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#4a5e48]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#173812]" />
            Stress (1–5)
          </span>
        </div>
        <span className="tabular-nums text-[#3a4f38]">
          {active.date} · Mood <strong>{active.mood}</strong> · Stress{' '}
          <strong>{active.stress}</strong>
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Mood and stress trend over recent check-ins"
        className="w-full h-auto overflow-visible"
      >
        {[1, 2, 3, 4, 5].map((level) => (
          <g key={level}>
            <line
              x1={padX}
              x2={width - padX}
              y1={yAt(level)}
              y2={yAt(level)}
              stroke="#e5f0e4"
              strokeDasharray="3 4"
            />
            <text
              x={padX - 10}
              y={yAt(level) + 4}
              textAnchor="end"
              fill="#6a8068"
              fontSize="11"
            >
              {level}
            </text>
          </g>
        ))}

        <path d={moodArea} fill="#5db14d" fillOpacity="0.12" />

        <polyline
          fill="none"
          stroke="#5db14d"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={moodPts}
        />
        <polyline
          fill="none"
          stroke="#173812"
          strokeWidth="2.2"
          strokeDasharray="5 4"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={stressPts}
        />

        {ordered.map((e, i) => (
          <g
            key={e.id}
            onMouseEnter={() => setHoveredIdx(i)}
            onMouseLeave={() => setHoveredIdx(null)}
            className="cursor-pointer"
          >
            <circle cx={xAt(i)} cy={yAt(e.mood)} r="12" fill="transparent" />
            <circle
              cx={xAt(i)}
              cy={yAt(e.mood)}
              r={hoveredIdx === i ? 6 : 4.2}
              fill="#5db14d"
              stroke="#ffffff"
              strokeWidth="2"
            />
            <circle
              cx={xAt(i)}
              cy={yAt(e.stress)}
              r={hoveredIdx === i ? 5.2 : 3.6}
              fill="#173812"
              stroke="#ffffff"
              strokeWidth="2"
            />
            <text
              x={xAt(i)}
              y={height - 4}
              textAnchor="middle"
              fill="#5a7058"
              fontSize="10.5"
            >
              {e.date.slice(5)}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

export function CategorySplitChart({
  mentalHealthCount,
  businessCount,
}: {
  mentalHealthCount: number;
  businessCount: number;
}) {
  const total = Math.max(1, mentalHealthCount + businessCount);
  const mhPct = Math.round((mentalHealthCount / total) * 100);
  const bizPct = 100 - mhPct;

  return (
    <div className="space-y-4">
      <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-[#e8f8e8]">
        <div
          className="bg-[#5db14d] transition-all duration-500"
          style={{ width: `${mhPct}%` }}
        />
        <div
          className="bg-[#173812] transition-all duration-500"
          style={{ width: `${bizPct}%` }}
        />
      </div>

      <div className="grid grid-cols-2 gap-4 text-[13px]">
        <div className="rounded-[8px] bg-[#f4fbf3] p-3.5">
          <div className="flex items-center gap-2 text-[#173812]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#5db14d]" />
            <span className="font-medium">Mental Health</span>
          </div>
          <p className="mt-1 text-[22px] font-semibold tabular-nums text-[#0d210b]">
            {mentalHealthCount}{' '}
            <span className="text-[12px] font-normal text-[#4a5e48]">({mhPct}%)</span>
          </p>
        </div>

        <div className="rounded-[8px] bg-[#f4fbf3] p-3.5">
          <div className="flex items-center gap-2 text-[#173812]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#173812]" />
            <span className="font-medium">Business Advisory</span>
          </div>
          <p className="mt-1 text-[22px] font-semibold tabular-nums text-[#0d210b]">
            {businessCount}{' '}
            <span className="text-[12px] font-normal text-[#4a5e48]">({bizPct}%)</span>
          </p>
        </div>
      </div>
    </div>
  );
}
