import { describe, it, expect } from 'vitest';
import { db, MorphicDatabase } from './database';

describe('Morphic Database Schema', () => {
  it('should instantiate MorphicDatabase correctly', () => {
    expect(db).toBeInstanceOf(MorphicDatabase);
    expect(db.records).toBeDefined();
  });

  it('should have the correct schema defined for records table', () => {
    // Check that records store is registered in Dexie
    const recordsStore = db.tables.find(t => t.name === 'records');
    expect(recordsStore).toBeDefined();
    
    // Check that schema version is version 1
    expect(db.verno).toBe(1);
  });
});
