const VALID_STATUSES = ['NEEDS_ATTENTION', 'IN_PROGRESS', 'DONE'] as const;
const VALID_PRIORITIES = ['High', 'Medium', 'Low'] as const;

export type TaskStatus = typeof VALID_STATUSES[number];
export type TaskPriority = typeof VALID_PRIORITIES[number];

export function validateStatus(status: string): asserts status is TaskStatus {
  if (!VALID_STATUSES.includes(status as TaskStatus)) {
    throw new Error(
      `Invalid status. Must be one of: ${VALID_STATUSES.join(', ')}`
    );
  }
}

export function validatePriority(priority: string): asserts priority is TaskPriority {
  if (!VALID_PRIORITIES.includes(priority as TaskPriority)) {
    throw new Error(
      `Invalid priority. Must be one of: ${VALID_PRIORITIES.join(', ')}`
    );
  }
}
