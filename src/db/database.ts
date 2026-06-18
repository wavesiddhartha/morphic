import Dexie, { type Table } from 'dexie';

export interface RecordItem {
  id?: number;
  timestamp: number;
  category: string;      // e.g., "finance", "time", "health", "journal", "todo"
  name: string;          // e.g., "Coffee", "Running", "React Learning", "Sleep"
  value: number;         // e.g., -4.50 (expense), 35 (minutes), 1 (done / rating)
  metadata?: string;     // JSON stringified additional properties for flexible schemas
}

export class MorphicDatabase extends Dexie {
  records!: Table<RecordItem>;

  constructor() {
    super('MorphicDatabase');
    this.version(1).stores({
      records: '++id, timestamp, category, name, value'
    });
  }
}

export const db = new MorphicDatabase();
