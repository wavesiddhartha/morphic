import React, { useState } from 'react';
import { db } from '../../db/database';
import { Check } from 'lucide-react';


export interface Field {
  name: string;
  type: 'string' | 'number' | 'select';
  label: string;
  placeholder?: string;
  options?: string[];
  defaultValue?: string | number | boolean;
}

interface RecordLoggerProps {
  category: string;
  title: string;
  fields: Field[];
  onSuccess?: () => void;
}

export const RecordLogger: React.FC<RecordLoggerProps> = ({
  category,
  title,
  fields,
  onSuccess,
}) => {
  const [formData, setFormData] = useState<Record<string, string | number | boolean>>(() => {
    const initial: Record<string, string | number | boolean> = {};
    fields.forEach((f) => {
      initial[f.name] = f.defaultValue !== undefined ? f.defaultValue : '';
    });
    return initial;
  });
  const [submitting, setSubmitting] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleChange = (name: string, val: string | number | boolean) => {
    setFormData((prev) => ({ ...prev, [name]: val }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      // Find or assign values for the base schema
      const recordName = formData['name']?.toString() || formData['description']?.toString() || title || 'Logged Item';
      const recordValue = parseFloat(String(formData['value'])) || parseFloat(String(formData['amount'])) || 0;

      // Pack everything else into metadata
      const metaObj: Record<string, string | number | boolean> = {};
      fields.forEach((f) => {
        if (f.name !== 'name' && f.name !== 'value' && f.name !== 'amount') {
          metaObj[f.name] = formData[f.name];
        }
      });

      await db.records.add({
        timestamp: Date.now(),
        category,
        name: recordName,
        value: recordValue,
        metadata: Object.keys(metaObj).length > 0 ? JSON.stringify(metaObj) : undefined,
      });

      setSaved(true);
      setTimeout(() => {
        setSaved(false);
        // Reset form to defaults
        const reset: Record<string, string | number | boolean> = {};
        fields.forEach((f) => {
          reset[f.name] = f.defaultValue !== undefined ? f.defaultValue : '';
        });
        setFormData(reset);
        if (onSuccess) onSuccess();
      }, 1500);
    } catch (err) {
      console.error('Error logging record:', err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="primitive-card record-logger">
      <h3 className="primitive-title fs-16">{title}</h3>
      {saved ? (
        <div className="success-state">
          <div className="success-icon-ring">
            <Check size={14} strokeWidth={1.5} stroke="var(--success)" />
          </div>
          <p className="success-text fs-12">Entry saved to local vault.</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="logger-form">
          {fields.map((field) => (
            <div key={field.name} className="form-group">
              <label htmlFor={field.name} className="form-label fs-9">
                {field.label}
              </label>
              {field.type === 'select' ? (
                <select
                  id={field.name}
                  value={String(formData[field.name])}
                  onChange={(e) => handleChange(field.name, e.target.value)}
                  className="form-input form-select font-sans fs-13"
                  required
                >
                  <option value="" disabled>Select {field.label.toLowerCase()}...</option>
                  {field.options?.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  id={field.name}
                  type={field.type === 'number' ? 'number' : 'text'}
                  step={field.type === 'number' ? 'any' : undefined}
                  placeholder={field.placeholder || ''}
                  value={String(formData[field.name])}
                  onChange={(e) => handleChange(field.name, e.target.value)}
                  className="form-input font-sans fs-13"
                  required
                />
              )}
            </div>
          ))}
          <button type="submit" disabled={submitting} className="btn-primary btn-block active-press fs-12">
            {submitting ? 'Saving...' : 'Add Record'}
          </button>
        </form>
      )}
    </div>
  );
};
