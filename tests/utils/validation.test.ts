import { describe, test, expect } from 'vitest';
import { validateStatus, validatePriority } from '../../src/utils/validation';

describe('Validation', () => {
  describe('validateStatus', () => {
    test('accepts valid status NEEDS_ATTENTION', () => {
      expect(() => validateStatus('NEEDS_ATTENTION')).not.toThrow();
    });

    test('accepts valid status IN_PROGRESS', () => {
      expect(() => validateStatus('IN_PROGRESS')).not.toThrow();
    });

    test('accepts valid status DONE', () => {
      expect(() => validateStatus('DONE')).not.toThrow();
    });

    test('throws error for invalid status', () => {
      expect(() => validateStatus('INVALID')).toThrow(
        'Invalid status. Must be one of: NEEDS_ATTENTION, IN_PROGRESS, DONE'
      );
    });

    test('throws error for empty string', () => {
      expect(() => validateStatus('')).toThrow(
        'Invalid status. Must be one of: NEEDS_ATTENTION, IN_PROGRESS, DONE'
      );
    });

    test('is case-sensitive', () => {
      expect(() => validateStatus('done')).toThrow();
      expect(() => validateStatus('Done')).toThrow();
    });
  });

  describe('validatePriority', () => {
    test('accepts valid priority High', () => {
      expect(() => validatePriority('High')).not.toThrow();
    });

    test('accepts valid priority Medium', () => {
      expect(() => validatePriority('Medium')).not.toThrow();
    });

    test('accepts valid priority Low', () => {
      expect(() => validatePriority('Low')).not.toThrow();
    });

    test('throws error for invalid priority', () => {
      expect(() => validatePriority('INVALID')).toThrow(
        'Invalid priority. Must be one of: High, Medium, Low'
      );
    });

    test('throws error for empty string', () => {
      expect(() => validatePriority('')).toThrow(
        'Invalid priority. Must be one of: High, Medium, Low'
      );
    });

    test('is case-sensitive', () => {
      expect(() => validatePriority('high')).toThrow();
      expect(() => validatePriority('HIGH')).toThrow();
    });
  });
});
