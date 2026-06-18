import React from 'react';
import { RecordLogger } from '../components/primitives/RecordLogger';
import { MetricCard } from '../components/primitives/MetricCard';
import { DataGrid } from '../components/primitives/DataGrid';
import { CanvasChart } from '../components/primitives/CanvasChart';

export const PrimitiveRegistry: Record<string, React.ComponentType<any>> = { // eslint-disable-line @typescript-eslint/no-explicit-any
  RecordLogger,
  MetricCard,
  DataGrid,
  CanvasChart,
};

export interface CardBlueprint {
  id: string;
  primitive: 'RecordLogger' | 'MetricCard' | 'DataGrid' | 'CanvasChart';
  title: string;
  props: Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
  isPinned?: boolean;
}
