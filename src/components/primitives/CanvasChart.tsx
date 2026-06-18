import React from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/database';

interface CanvasChartProps {
  title: string;
  category: string;
  chartType?: 'line' | 'bar';
  limit?: number;
}

export const CanvasChart: React.FC<CanvasChartProps> = ({
  title,
  category,
  chartType = 'line',
  limit = 7,
}) => {
  const chartData = useLiveQuery(async () => {
    const items = await db.records
      .where('category')
      .equals(category)
      .sortBy('timestamp');

    if (items.length === 0) return [];

    const latestItems = items.slice(-limit);

    return latestItems.map((item) => ({
      label: new Date(item.timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
      name: item.name,
      value: item.value,
    }));
  }, [category, limit]);

  if (!chartData || chartData.length === 0) {
    return (
      <div className="primitive-card canvas-chart empty-chart">
        <h3 className="primitive-title fs-16">{title}</h3>
        <p className="font-mono empty-text">Not enough data to plot trend line.</p>
      </div>
    );
  }

  const padding = 35;
  const width = 500;
  const height = 180;
  const chartWidth = width - padding * 2;
  const chartHeight = height - padding * 2;

  const values = chartData.map((d) => d.value);
  const maxVal = Math.max(...values, 1);
  const minVal = Math.min(...values, 0);
  const valRange = maxVal - minVal;

  const points = chartData.map((d, index) => {
    const x = padding + (index / (chartData.length - 1 || 1)) * chartWidth;
    const y = padding + chartHeight - ((d.value - minVal) / (valRange || 1)) * chartHeight;
    return { x, y, label: d.label, value: d.value, name: d.name };
  });

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');

  return (
    <div className="primitive-card canvas-chart">
      <h3 className="primitive-title fs-16">{title}</h3>
      <div className="svg-container">
        <svg viewBox={`0 0 ${width} ${height}`} className="morphic-svg">
          {/* Grid lines */}
          <line
            x1={padding}
            y1={padding}
            x2={width - padding}
            y2={padding}
            className="chart-grid-line"
          />
          <line
            x1={padding}
            y1={padding + chartHeight / 2}
            x2={width - padding}
            y2={padding + chartHeight / 2}
            className="chart-grid-line"
          />
          <line
            x1={padding}
            y1={height - padding}
            x2={width - padding}
            y2={height - padding}
            className="chart-grid-line"
          />

          {/* Y-Axis Labels */}
          <text x={padding - 8} y={padding + 4} textAnchor="end" className="chart-label fs-10">
            {maxVal % 1 === 0 ? maxVal : maxVal.toFixed(1)}
          </text>
          <text x={padding - 8} y={padding + chartHeight / 2 + 4} textAnchor="end" className="chart-label fs-10">
            {((maxVal + minVal) / 2) % 1 === 0 ? ((maxVal + minVal) / 2) : ((maxVal + minVal) / 2).toFixed(1)}
          </text>
          <text x={padding - 8} y={height - padding + 4} textAnchor="end" className="chart-label fs-10">
            {minVal}
          </text>

          {chartType === 'line' ? (
            <>
              {/* Trend line */}
              {linePath && (
                <path
                  d={linePath}
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {/* Data points */}
              {points.map((p, i) => (
                <g key={i} className="chart-dot-group">
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r="3"
                    fill="var(--bg)"
                    stroke="var(--accent)"
                    strokeWidth="1.5"
                  />
                  <title>{`${p.name}: ${p.value}`}</title>
                </g>
              ))}
            </>
          ) : (
            <>
              {/* Bar rendering */}
              {points.map((p, i) => {
                const barWidth = Math.min(20, (chartWidth / chartData.length) * 0.5);
                const barHeight = height - padding - p.y;
                return (
                  <g key={i} className="chart-bar-group">
                    <rect
                      x={p.x - barWidth / 2}
                      y={p.y}
                      width={barWidth}
                      height={Math.max(2, barHeight)}
                      fill="var(--accent)"
                      rx="0"
                      className="chart-bar"
                    />
                    <title>{`${p.name}: ${p.value}`}</title>
                  </g>
                );
              })}
            </>
          )}

          {/* X-axis labels */}
          {points.map((p, i) => (
            <text
              key={i}
              x={p.x}
              y={height - padding + 15}
              textAnchor="middle"
              className="chart-label x-label fs-10"
            >
              {p.label}
            </text>
          ))}
        </svg>
      </div>
    </div>
  );
};
