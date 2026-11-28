import React, { useState } from 'react';

interface SensorGaugeProps {
  label: string;
  value: number;
  unit: string;
  min: number;
  max: number;
  safeMax: number;
  warningMax: number;
  sublabel: string;
}

export const SensorGauge: React.FC<SensorGaugeProps> = ({
  label,
  value,
  unit,
  min,
  max,
  safeMax,
  warningMax,
  sublabel,
}) => {
  const clamped = Math.max(min, Math.min(max, value));
  const ratio = (clamped - min) / (max - min);

  // Arc math: 220 degree sweep (-200 deg to +20 deg)
  const radius = 56;
  const cx = 76;
  const cy = 72;
  const startAngle = -200;
  const sweepAngle = 220;
  const currentAngle = startAngle + ratio * sweepAngle;

  const polarToCartesian = (angleDeg: number) => {
    const rad = (angleDeg * Math.PI) / 180;
    return {
      x: cx + radius * Math.cos(rad),
      y: cy + radius * Math.sin(rad),
    };
  };

  const describeArc = (startDeg: number, endDeg: number) => {
    const start = polarToCartesian(startDeg);
    const end = polarToCartesian(endDeg);
    const largeArcFlag = endDeg - startDeg <= 180 ? '0' : '1';
    return `M ${start.x} ${start.y} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${end.x} ${end.y}`;
  };

  const statusText =
    value >= warningMax ? 'Critical' : value > safeMax ? 'Warning' : 'Safe';
  const strokeColor =
    value >= warningMax
      ? '#EF4444'
      : value > safeMax
      ? '#F59E0B'
      : '#10B981';
  const statusTextClass =
    value >= warningMax
      ? 'text-rose-400'
      : value > safeMax
      ? 'text-amber-400'
      : 'text-emerald-400';

  return (
    <div className="bg-[#0D1628] border border-slate-800 rounded-xl p-5 flex flex-col justify-between">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-medium text-slate-400">{label}</p>
          <p className="text-xs text-slate-500 mt-0.5">{sublabel}</p>
        </div>
        <span className={`text-xs font-semibold font-mono ${statusTextClass}`}>
          {statusText}
        </span>
      </div>

      <div className="flex items-center justify-center my-2">
        <svg width="152" height="114" viewBox="0 0 152 114" className="overflow-visible">
          {/* Background Track */}
          <path
            d={describeArc(startAngle, startAngle + sweepAngle)}
            fill="none"
            stroke="#1E293B"
            strokeWidth="10"
            strokeLinecap="round"
          />
          {/* Active Value Arc */}
          <path
            d={describeArc(startAngle, Math.max(startAngle + 2, currentAngle))}
            fill="none"
            stroke={strokeColor}
            strokeWidth="10"
            strokeLinecap="round"
            style={{ transition: 'stroke 200ms ease' }}
          />
          {/* Numeric Readout */}
          <text
            x={cx}
            y={cy + 2}
            textAnchor="middle"
            className="fill-white font-mono font-bold tabular-nums"
            style={{ fontSize: '24px' }}
          >
            {value.toFixed(1)}
          </text>
          <text
            x={cx}
            y={cy + 20}
            textAnchor="middle"
            className="fill-slate-400 font-mono"
            style={{ fontSize: '11px' }}
          >
            {unit}
          </text>
          {/* Min / Max Bounds */}
          <text
            x="22"
            y="108"
            textAnchor="middle"
            className="fill-slate-500 font-mono tabular-nums"
            style={{ fontSize: '10px' }}
          >
            {min}
          </text>
          <text
            x="130"
            y="108"
            textAnchor="middle"
            className="fill-slate-500 font-mono tabular-nums"
            style={{ fontSize: '10px' }}
          >
            {max}
          </text>
        </svg>
      </div>

      <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400 font-mono tabular-nums">
        <span>Safe ≤ {safeMax}{unit}</span>
        <span>Alert ≥ {warningMax}{unit}</span>
      </div>
    </div>
  );
};

export interface TrendSeries {
  id: string;
  label: string;
  unit: string;
  color: string;
  values: number[];
}

interface MultiTrendChartProps {
  labels: string[];
  series: TrendSeries[];
  height?: number;
  yMin?: number;
  yMax?: number;
  thresholdValue?: number;
  thresholdLabel?: string;
}

export const MultiTrendChart: React.FC<MultiTrendChartProps> = ({
  labels,
  series,
  height = 230,
  yMin: customMin,
  yMax: customMax,
  thresholdValue,
  thresholdLabel,
}) => {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  const width = 680;
  const padLeft = 42;
  const padRight = 18;
  const padTop = 18;
  const padBottom = 30;
  const plotWidth = width - padLeft - padRight;
  const plotHeight = height - padTop - padBottom;

  const allValues = series.flatMap((s) => s.values);
  if (thresholdValue !== undefined) allValues.push(thresholdValue);
  const rawMin = customMin !== undefined ? customMin : Math.floor(Math.min(...allValues) - 2);
  const rawMax = customMax !== undefined ? customMax : Math.ceil(Math.max(...allValues) + 2);
  const minVal = rawMin;
  const maxVal = rawMax === rawMin ? rawMin + 10 : rawMax;

  const count = Math.max(2, labels.length);
  const getX = (idx: number) => padLeft + (idx / (count - 1)) * plotWidth;
  const getY = (val: number) =>
    padTop + plotHeight - ((val - minVal) / (maxVal - minVal)) * plotHeight;

  const yTicks = 4;
  const tickValues = Array.from({ length: yTicks + 1 }, (_, i) =>
    Number((minVal + ((maxVal - minVal) * i) / yTicks).toFixed(0))
  );

  return (
    <div className="relative w-full">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto select-none overflow-visible"
        onMouseLeave={() => setHoverIndex(null)}
      >
        {/* Horizontal Grid Lines */}
        {tickValues.map((tick, idx) => {
          const y = getY(tick);
          return (
            <g key={idx}>
              <line
                x1={padLeft}
                x2={width - padRight}
                y1={y}
                y2={y}
                stroke="#1E293B"
                strokeWidth="1"
              />
              <text
                x={padLeft - 8}
                y={y + 3.5}
                textAnchor="end"
                className="fill-slate-500 font-mono tabular-nums"
                style={{ fontSize: '10px' }}
              >
                {tick}
              </text>
            </g>
          );
        })}

        {/* Safe/Alert Threshold Reference Line */}
        {thresholdValue !== undefined && (
          <g>
            <line
              x1={padLeft}
              x2={width - padRight}
              y1={getY(thresholdValue)}
              y2={getY(thresholdValue)}
              stroke="#F59E0B"
              strokeWidth="1"
              strokeDasharray="4 4"
            />
            {thresholdLabel && (
              <text
                x={width - padRight}
                y={getY(thresholdValue) - 5}
                textAnchor="end"
                className="fill-amber-400 font-mono"
                style={{ fontSize: '10px' }}
              >
                {thresholdLabel}
              </text>
            )}
          </g>
        )}

        {/* Series Paths */}
        {series.map((s) => {
          if (s.values.length === 0) return null;
          const points = s.values.map((v, i) => `${getX(i)},${getY(v)}`).join(' ');
          const areaPath = `M ${getX(0)},${padTop + plotHeight} L ${s.values
            .map((v, i) => `${getX(i)},${getY(v)}`)
            .join(' L ')} L ${getX(s.values.length - 1)},${padTop + plotHeight} Z`;

          return (
            <g key={s.id}>
              {series.length === 1 && (
                <path d={areaPath} fill={s.color} fillOpacity="0.1" />
              )}
              <polyline
                fill="none"
                stroke={s.color}
                strokeWidth="2.2"
                strokeLinejoin="round"
                strokeLinecap="round"
                points={points}
              />
              {s.values.map((v, i) => (
                <circle
                  key={i}
                  cx={getX(i)}
                  cy={getY(v)}
                  r={hoverIndex === i ? 4.5 : 2.5}
                  fill={s.color}
                  stroke="#0D1628"
                  strokeWidth="1.5"
                />
              ))}
            </g>
          );
        })}

        {/* X Axis Labels */}
        {labels.map((lbl, idx) => {
          // Avoid label crowding if many points
          if (labels.length > 10 && idx % 2 !== 0 && idx !== labels.length - 1) {
            return null;
          }
          return (
            <text
              key={idx}
              x={getX(idx)}
              y={height - 6}
              textAnchor="middle"
              className="fill-slate-400 font-mono"
              style={{ fontSize: '10px' }}
            >
              {lbl}
            </text>
          );
        })}

        {/* Hover Crosshair */}
        {hoverIndex !== null && (
          <line
            x1={getX(hoverIndex)}
            x2={getX(hoverIndex)}
            y1={padTop}
            y2={padTop + plotHeight}
            stroke="#475569"
            strokeWidth="1"
            strokeDasharray="3 3"
          />
        )}

        {/* Invisible Hover Columns */}
        {labels.map((_, idx) => {
          const colWidth = plotWidth / Math.max(1, labels.length - 1);
          const xStart = idx === 0 ? padLeft : getX(idx) - colWidth / 2;
          return (
            <rect
              key={idx}
              x={xStart}
              y={padTop}
              width={colWidth}
              height={plotHeight}
              fill="transparent"
              className="cursor-crosshair"
              onMouseEnter={() => setHoverIndex(idx)}
            />
          );
        })}
      </svg>

      {/* Interactive Tooltip Readout */}
      {hoverIndex !== null && (
        <div className="mt-2 px-3 py-2 bg-[#070D19] border border-slate-800 rounded-lg flex flex-wrap items-center justify-between gap-4 text-xs font-mono tabular-nums">
          <span className="text-slate-400">Sample: {labels[hoverIndex]}</span>
          <div className="flex flex-wrap items-center gap-4">
            {series.map((s) => (
              <span key={s.id} className="flex items-center gap-1.5 text-slate-200">
                <span
                  className="inline-block w-2 h-2 rounded-xs"
                  style={{ backgroundColor: s.color }}
                />
                <span>{s.label}:</span>
                <span className="font-semibold text-white">
                  {s.values[hoverIndex]?.toFixed(1)}
                  {s.unit}
                </span>
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
