import { render, screen, fireEvent, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { DangerWriter } from './DangerWriter';

// Mock the database to avoid Dexie IndexedDB access errors under JSDOM
vi.mock('../db/database', () => {
  return {
    db: {
      records: {
        where: () => ({
          equals: () => ({
            reverse: () => ({
              sortBy: () => Promise.resolve([])
            })
          })
        }),
        add: () => Promise.resolve(1),
        delete: () => Promise.resolve()
      }
    }
  };
});

describe('DangerWriter Derived Stats', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    window.HTMLElement.prototype.scrollIntoView = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('should compute initial stats correctly', () => {
    render(<DangerWriter />);

    const survivalTime = screen.getByText('Survival Time').nextElementSibling;
    const words = screen.getByText('Words').nextElementSibling;
    const characters = screen.getByText('Characters').nextElementSibling;
    const wpm = screen.getByText('WPM').nextElementSibling;

    expect(survivalTime?.textContent).toBe('0s');
    expect(words?.textContent).toBe('0');
    expect(characters?.textContent).toBe('0');
    expect(wpm?.textContent).toBe('0');
  });

  it('should compute derived character and word counts based on input', () => {
    render(<DangerWriter />);

    const textarea = screen.getByPlaceholderText(/Focus editor and begin typing/i) as HTMLTextAreaElement;

    // Type a single word wrapped in act
    act(() => {
      fireEvent.change(textarea, { target: { value: 'Hello' } });
    });
    
    const words = screen.getByText('Words').nextElementSibling;
    const characters = screen.getByText('Characters').nextElementSibling;

    expect(words?.textContent).toBe('1');
    expect(characters?.textContent).toBe('5');

    // Type multiple words with multiple spaces wrapped in act
    act(() => {
      fireEvent.change(textarea, { target: { value: 'Hello   world  from vitest  ' } });
    });

    expect(words?.textContent).toBe('4');
    expect(characters?.textContent).toBe('28');
  });

  it('should compute WPM and Survival Time dynamically as time passes', () => {
    render(<DangerWriter />);

    const textarea = screen.getByPlaceholderText(/Focus editor and begin typing/i) as HTMLTextAreaElement;

    // Type to activate session wrapped in act
    act(() => {
      fireEvent.change(textarea, { target: { value: 'This is a test document with eight words total' } });
    });

    const words = screen.getByText('Words').nextElementSibling;
    expect(words?.textContent).toBe('9');

    // Advance time by 2 seconds wrapped in act
    act(() => {
      vi.advanceTimersByTime(2000);
    });

    const survivalTime = screen.getByText('Survival Time').nextElementSibling;
    const wpm = screen.getByText('WPM').nextElementSibling;

    expect(survivalTime?.textContent).toBe('2s');
    expect(wpm?.textContent).toBe('270');
  });
});
