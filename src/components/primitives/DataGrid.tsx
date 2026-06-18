import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type RecordItem } from '../../db/database';
import { Trash2 } from 'lucide-react';

export interface GridColumn {
  key: string;
  label: string;
  isMetadata?: boolean;
}

interface DataGridProps {
  title: string;
  category: string;
  columns?: GridColumn[];
  limit?: number;
}

export const DataGrid: React.FC<DataGridProps> = ({
  title,
  category,
  columns = [
    { key: 'name', label: 'Item' },
    { key: 'value', label: 'Value' },
  ],
  limit = 20,
}) => {
  const [deleteRecordId, setDeleteRecordId] = useState<number | null>(null);

  const records = useLiveQuery(async () => {
    const items = await db.records
      .where('category')
      .equals(category)
      .reverse()
      .sortBy('timestamp');
    return items.slice(0, limit);
  }, [category, limit]);

  const handleDelete = (id?: number) => {
    if (id === undefined) return;
    setDeleteRecordId(id);
  };

  const confirmDelete = async () => {
    if (deleteRecordId !== null) {
      try {
        await db.records.delete(deleteRecordId);
      } catch (err) {
        console.error('Failed to delete record:', err);
      } finally {
        setDeleteRecordId(null);
      }
    }
  };

  const formatDate = (ts: number) => {
    const date = new Date(ts);
    return date.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  };

  const getCellValue = (item: RecordItem, col: GridColumn) => {
    if (col.isMetadata) {
      if (!item.metadata) return '-';
      try {
        const meta = JSON.parse(item.metadata) as Record<string, unknown>;
        const val = meta[col.key];
        return val !== undefined && val !== null ? String(val) : '-';
      } catch {
        return '-';
      }
    }
    const val = item[col.key as keyof RecordItem];
    if (col.key === 'timestamp' && typeof val === 'number') return formatDate(val);
    if (typeof val === 'number') {
      return val % 1 === 0 ? val.toLocaleString() : val.toFixed(2);
    }
    return val !== undefined && val !== null ? String(val) : '-';
  };

  return (
    <div className="primitive-card data-grid">
      <div className="grid-header">
        <h3 className="primitive-title fs-16">{title}</h3>
        <span className="grid-count fs-10">{records?.length || 0} items</span>
      </div>
      <div className="table-wrapper">
        <table className="morphic-table">
          <thead>
            <tr>
              <th className="time-col fs-9">Time</th>
              {columns.map((col) => (
                <th key={col.key} className="fs-9">{col.label}</th>
              ))}
              <th className="action-col"></th>
            </tr>
          </thead>
          <tbody>
            {!records || records.length === 0 ? (
              <tr>
                <td colSpan={columns.length + 2} className="empty-row fs-11">
                  No records stored yet.
                </td>
              </tr>
            ) : (
              records.map((item) => (
                <tr key={item.id}>
                  <td className="time-cell fs-10">{formatDate(item.timestamp)}</td>
                  {columns.map((col) => {
                    return (
                      <td key={col.key} className="font-sans fs-11" style={{ fontSize: '12px' }}>
                        {getCellValue(item, col)}
                      </td>
                    );
                  })}
                  <td className="action-cell">
                    <button
                      onClick={() => handleDelete(item.id)}
                      className="btn-icon btn-danger-hover active-press"
                      title="Delete entry"
                    >
                      <Trash2 size={14} strokeWidth={1.5} stroke="var(--text-secondary)" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {deleteRecordId !== null && (
        <div className="modal-overlay" onClick={() => setDeleteRecordId(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3 className="modal-title font-sans" style={{ fontSize: '18px', fontWeight: 600, margin: '0 0 8px 0' }}>Delete Record</h3>
            <p className="modal-desc font-sans" style={{ fontSize: '13.5px', color: 'var(--text-secondary)', margin: '0 0 16px 0', lineHeight: 1.5 }}>
              Are you sure you want to permanently delete this record? This action cannot be undone.
            </p>
            <div className="modal-actions">
              <button 
                className="btn-secondary fs-12 active-press" 
                onClick={() => setDeleteRecordId(null)}
              >
                Cancel
              </button>
              <button 
                className="btn-primary fs-12 active-press" 
                style={{ backgroundColor: 'var(--error)', color: '#fff' }}
                onClick={confirmDelete}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
