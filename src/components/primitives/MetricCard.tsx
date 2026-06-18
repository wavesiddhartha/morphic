import React from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/database';

interface MetricCardProps {
  title: string;
  category?: string;
  operation?: 'sum' | 'count' | 'avg' | 'latest';
  staticValue?: string | number;
  prefix?: string;
  suffix?: string;
  timeframeText?: string;
  metadataKeyForSum?: string;
}

export const MetricCard: React.FC<MetricCardProps> = ({
  title,
  category,
  operation = 'sum',
  staticValue,
  prefix = '',
  suffix = '',
  timeframeText,
  metadataKeyForSum,
}) => {
  const liveVal = useLiveQuery(async () => {
    if (staticValue !== undefined || !category) return null;

    const items = await db.records
      .where('category')
      .equals(category)
      .toArray();

    if (items.length === 0) return 0;

    const values = items.map((item) => {
      if (metadataKeyForSum && item.metadata) {
        try {
          const meta = JSON.parse(item.metadata);
          return parseFloat(meta[metadataKeyForSum]) || 0;
        } catch {
          return 0;
        }
      }
      return item.value;
    });

    if (operation === 'count') {
      return items.length;
    }
    if (operation === 'sum') {
      return values.reduce((acc, curr) => acc + curr, 0);
    }
    if (operation === 'avg') {
      const sum = values.reduce((acc, curr) => acc + curr, 0);
      return sum / values.length;
    }
    if (operation === 'latest') {
      const sorted = [...items].sort((a, b) => b.timestamp - a.timestamp);
      return sorted[0].value;
    }
    return 0;
  }, [category, operation, staticValue, metadataKeyForSum]);

  const valueToShow = staticValue !== undefined ? staticValue : (liveVal !== null && liveVal !== undefined ? liveVal : '...');

  const formatValue = (val: string | number | null) => {
    if (typeof val === 'number') {
      return val % 1 === 0 ? val.toLocaleString() : val.toFixed(2);
    }
    return val || '';
  };

  return (
    <div className="primitive-card metric-card">
      <div className="metric-header fs-9">
        <span className="metric-label">{title}</span>
        {timeframeText && <span className="metric-timeframe">{timeframeText}</span>}
      </div>
      <div className="metric-body">
        {prefix && <span className="metric-prefix fs-12">{prefix}</span>}
        <span className="metric-value font-sans" style={{ fontSize: '32px', fontWeight: 700, letterSpacing: '-0.02em' }}>{formatValue(valueToShow)}</span>
        {suffix && <span className="metric-suffix fs-12">{suffix}</span>}
      </div>
    </div>
  );
};
