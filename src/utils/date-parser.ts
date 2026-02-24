import * as chrono from 'chrono-node';

export function parseDate(input: string): string {
  if (!input || input.trim() === '') {
    throw new Error('Unrecognizable date format');
  }

  // Try to parse as ISO date/datetime first (pass through if already valid ISO format)
  const isoDateRegex = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2})?$/;
  if (isoDateRegex.test(input)) {
    return input;
  }

  // Use chrono-node to parse natural language dates
  const parsed = chrono.parseDate(input);

  if (!parsed) {
    throw new Error('Unrecognizable date format');
  }

  // Return as ISO string (date only or datetime depending on precision)
  return parsed.toISOString();
}
