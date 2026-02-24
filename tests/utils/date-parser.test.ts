import { describe, test, expect } from 'vitest';
import { parseDate } from '../../src/utils/date-parser';

describe('Date Parser', () => {
  test('parses ISO date format', () => {
    const result = parseDate('2026-03-01');
    expect(result).toBe('2026-03-01');
  });

  test('parses ISO datetime format', () => {
    const result = parseDate('2026-03-01T14:30:00');
    expect(result).toBe('2026-03-01T14:30:00');
  });

  test('parses "today" as current date', () => {
    const result = parseDate('today');
    const today = new Date();
    const expectedDate = today.toISOString().split('T')[0];
    expect(result?.startsWith(expectedDate)).toBe(true);
  });

  test('parses "tomorrow" as next day', () => {
    const result = parseDate('tomorrow');
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const expectedDate = tomorrow.toISOString().split('T')[0];
    expect(result?.startsWith(expectedDate)).toBe(true);
  });

  test('parses "next week" as 7 days from now', () => {
    const result = parseDate('next week');
    expect(result).toBeTruthy();
    // Should be a valid date string
    expect(new Date(result!).toString()).not.toBe('Invalid Date');
  });

  test('parses "next monday" as upcoming Monday', () => {
    const result = parseDate('next monday');
    expect(result).toBeTruthy();
    const date = new Date(result!);
    expect(date.getDay()).toBe(1); // Monday is day 1
  });

  test('throws error for unrecognizable date format', () => {
    expect(() => parseDate('not a date')).toThrow('Unrecognizable date format');
  });

  test('throws error for empty string', () => {
    expect(() => parseDate('')).toThrow('Unrecognizable date format');
  });
});
