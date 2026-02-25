import { describe, test, expect, beforeEach, afterEach, vi } from 'vitest';
import { existsSync, mkdirSync, rmSync } from 'fs';
import { join } from 'path';
import { initDatabase, closeDatabase, getDatabase } from '../../src/db/connection';
import { addTask, getTasks } from '../../src/db/tasks';
import {
  handleAdd,
  handleList,
  handleUpdate,
  handleDelete,
  handleGet,
  formatTaskForDisplay,
  formatTaskListForDisplay
} from '../../src/cli/commands';
import * as readline from 'readline';

// Mock readline module
vi.mock('readline', () => ({
  default: {
    createInterface: vi.fn()
  },
  createInterface: vi.fn()
}));

describe('CLI Command Handlers', () => {
  const testDataDir = join(__dirname, '../../test-data');
  let testDbPath: string;
  let testCounter = 0;

  beforeEach(() => {
    // Create unique database path for this test
    testCounter++;
    testDbPath = join(testDataDir, `test-cli-${testCounter}.db`);

    // Ensure clean state and initialize test database
    closeDatabase();
    if (!existsSync(testDataDir)) {
      mkdirSync(testDataDir, { recursive: true });
    }
    // Remove old database file if it exists
    if (existsSync(testDbPath)) {
      rmSync(testDbPath);
    }
    initDatabase(testDbPath);
  });

  afterEach(() => {
    // Close database connection
    closeDatabase();
  });

  describe('handleAdd', () => {
    test('creates task with title only', () => {
      // Given: title only
      const title = 'Test task';

      // When: handleAdd is called
      const task = handleAdd(title, {});

      // Then: task is created with defaults
      expect(task).toMatchObject({
        title: 'Test task',
        status: 'NEEDS_ATTENTION',
        priority: 'Medium'
      });
    });

    test('creates task with all options', () => {
      // Given: title and all options
      const title = 'Complete task';
      const options = {
        description: 'Task description',
        priority: 'High',
        due: '2026-03-01'
      };

      // When: handleAdd is called
      const task = handleAdd(title, options);

      // Then: task is created with provided values
      expect(task).toMatchObject({
        title: 'Complete task',
        description: 'Task description',
        priority: 'High',
        due_date: expect.stringContaining('2026-03-01')
      });
    });

    test('throws error when title is empty', () => {
      // Given: empty title
      const title = '';

      // When/Then: handleAdd throws error
      expect(() => handleAdd(title, {})).toThrow('Title is required');
    });

    test('throws error when title is whitespace only', () => {
      // Given: whitespace-only title
      const title = '   ';

      // When/Then: handleAdd throws error
      expect(() => handleAdd(title, {})).toThrow('Title is required');
    });

    test('throws error for invalid priority', () => {
      // Given: invalid priority
      const title = 'Test task';
      const options = { priority: 'Invalid' };

      // When/Then: handleAdd throws error
      expect(() => handleAdd(title, options)).toThrow(
        'Invalid priority. Must be one of: High, Medium, Low'
      );
    });

    test('throws error for invalid due date', () => {
      // Given: invalid date format
      const title = 'Test task';
      const options = { due: 'not-a-date' };

      // When/Then: handleAdd throws error
      expect(() => handleAdd(title, options)).toThrow('Invalid due date');
    });

    test('creates task with notes', () => {
      // Given: notes provided
      const title = 'Test task';
      const options = { notes: 'Initial notes' };

      // When: handleAdd is called with notes option
      const task = handleAdd(title, options);

      // Then: task is created with notes
      expect(task.notes).toBe('Initial notes');
    });
  });

  describe('handleList', () => {
    beforeEach(() => {
      // Create test tasks
      addTask({ title: 'Task 1', status: 'NEEDS_ATTENTION', priority: 'High' });
      addTask({ title: 'Task 2', status: 'IN_PROGRESS', priority: 'Medium' });
      addTask({ title: 'Task 3', status: 'DONE', priority: 'Low' });
      addTask({
        title: 'Overdue task',
        status: 'NEEDS_ATTENTION',
        priority: 'High',
        due_date: '2020-01-01T00:00:00Z'
      });
    });

    test('lists all tasks when no filters', () => {
      // Given: no filters
      const options = {};

      // When: handleList is called
      const tasks = handleList(options);

      // Then: all non-DONE tasks are returned (DONE hidden by default)
      expect(tasks).toHaveLength(3);
    });

    test('filters by status', () => {
      // Given: status filter
      const options = { status: 'IN_PROGRESS' };

      // When: handleList is called
      const tasks = handleList(options);

      // Then: only IN_PROGRESS tasks are returned
      expect(tasks).toHaveLength(1);
      expect(tasks[0].status).toBe('IN_PROGRESS');
    });

    test('filters by priority', () => {
      // Given: priority filter
      const options = { priority: 'High' };

      // When: handleList is called
      const tasks = handleList(options);

      // Then: only High priority tasks are returned
      expect(tasks).toHaveLength(2);
      expect(tasks.every(t => t.priority === 'High')).toBe(true);
    });

    test('filters by overdue', () => {
      // Given: overdue filter
      const options = { overdue: true };

      // When: handleList is called
      const tasks = handleList(options);

      // Then: only overdue tasks are returned
      expect(tasks).toHaveLength(1);
      expect(tasks[0].title).toBe('Overdue task');
    });

    test('combines filters', () => {
      // Given: status and priority filters
      const options = { status: 'NEEDS_ATTENTION', priority: 'High' };

      // When: handleList is called
      const tasks = handleList(options);

      // Then: tasks matching both filters are returned
      expect(tasks).toHaveLength(2);
      expect(tasks.every(t => t.status === 'NEEDS_ATTENTION' && t.priority === 'High')).toBe(true);
    });

    test('sorts by priority', () => {
      // Given: sort-by priority option
      const options = { 'sort-by': 'priority' };

      // When: handleList is called
      const tasks = handleList(options);

      // Then: tasks are sorted by priority (DONE task excluded)
      expect(tasks).toHaveLength(3);
      // High should come first
      expect(tasks[0].priority).toBe('High');
    });

    test('throws error for invalid status', () => {
      // Given: invalid status
      const options = { status: 'INVALID' };

      // When/Then: handleList throws error
      expect(() => handleList(options)).toThrow(
        'Invalid status. Must be one of: NEEDS_ATTENTION, IN_PROGRESS, DONE'
      );
    });

    test('throws error for invalid priority', () => {
      // Given: invalid priority
      const options = { priority: 'INVALID' };

      // When/Then: handleList throws error
      expect(() => handleList(options)).toThrow(
        'Invalid priority. Must be one of: High, Medium, Low'
      );
    });

    test('throws error for invalid sort field', () => {
      // Given: invalid sort field
      const options = { 'sort-by': 'invalid_field' };

      // When/Then: handleList throws error
      expect(() => handleList(options)).toThrow(
        'Invalid sort field. Must be one of: priority, due_date, created_at, updated_at'
      );
    });

    test('filters by search keyword', () => {
      // Given: tasks with different titles
      addTask({ title: 'Deploy feature' });
      addTask({ title: 'Update docs' });

      // When: handleList is called with search option
      const tasks = handleList({ search: 'deploy' });

      // Then: only matching task is returned
      expect(tasks).toHaveLength(1);
      expect(tasks[0].title).toBe('Deploy feature');
    });

    test('includes archived tasks when requested', () => {
      // Given: archived task
      const task = addTask({ title: 'Archived task' });
      const db = getDatabase();
      db.prepare(`UPDATE tasks SET archived = 1 WHERE id = ?`).run(task.id);

      // When: handleList is called with include-archived option
      const tasks = handleList({ 'include-archived': true });

      // Then: archived task is returned
      expect(tasks.some(t => t.id === task.id)).toBe(true);
    });
  });

  describe('handleUpdate', () => {
    let taskId: number;

    beforeEach(() => {
      // Create test task
      const task = addTask({ title: 'Test task' });
      taskId = task.id;
    });

    test('updates task status', () => {
      // Given: status update
      const options = { status: 'IN_PROGRESS' };

      // When: handleUpdate is called
      const updated = handleUpdate(taskId, options);

      // Then: task status is updated
      expect(updated.status).toBe('IN_PROGRESS');
    });

    test('updates task priority', () => {
      // Given: priority update
      const options = { priority: 'High' };

      // When: handleUpdate is called
      const updated = handleUpdate(taskId, options);

      // Then: task priority is updated
      expect(updated.priority).toBe('High');
    });

    test('updates both status and priority', () => {
      // Given: both status and priority
      const options = { status: 'DONE', priority: 'Low' };

      // When: handleUpdate is called
      const updated = handleUpdate(taskId, options);

      // Then: both fields are updated
      expect(updated.status).toBe('DONE');
      expect(updated.priority).toBe('Low');
    });

    test('updates task notes', () => {
      // Given: notes update
      const options = { notes: 'Updated notes' };

      // When: handleUpdate is called with notes option
      const updated = handleUpdate(taskId, options);

      // Then: task notes are updated
      expect(updated.notes).toBe('Updated notes');
    });

    test('throws error when no update fields provided', () => {
      // Given: empty options
      const options = {};

      // When/Then: handleUpdate throws error
      expect(() => handleUpdate(taskId, options)).toThrow(
        'No update fields provided. Use --status, --priority, or --notes'
      );
    });

    test('throws error for invalid status', () => {
      // Given: invalid status
      const options = { status: 'INVALID' };

      // When/Then: handleUpdate throws error
      expect(() => handleUpdate(taskId, options)).toThrow(
        'Invalid status. Must be one of: NEEDS_ATTENTION, IN_PROGRESS, DONE'
      );
    });

    test('throws error for invalid priority', () => {
      // Given: invalid priority
      const options = { priority: 'INVALID' };

      // When/Then: handleUpdate throws error
      expect(() => handleUpdate(taskId, options)).toThrow(
        'Invalid priority. Must be one of: High, Medium, Low'
      );
    });

    test('throws error for non-existent task', () => {
      // Given: non-existent task ID
      const nonExistentId = 99999;
      const options = { status: 'DONE' };

      // When/Then: handleUpdate throws error
      expect(() => handleUpdate(nonExistentId, options)).toThrow(
        `Task ID ${nonExistentId} not found`
      );
    });
  });

  describe('handleDelete', () => {
    let taskId: number;

    beforeEach(() => {
      // Create test task
      const task = addTask({ title: 'Test task' });
      taskId = task.id;
    });

    test('deletes task when confirmed', async () => {
      // Given: user confirms deletion
      vi.mocked(readline.createInterface).mockReturnValue({
        question: (prompt: string, callback: (answer: string) => void) => {
          callback('y');
        },
        close: vi.fn()
      } as any);

      // When: handleDelete is called
      await expect(handleDelete(taskId)).resolves.toBeUndefined();

      // Then: task is deleted (verify by trying to get it)
      const { getTaskById } = await import('../../src/db/tasks');
      expect(getTaskById(taskId)).toBeNull();
    });

    test('does not delete when cancelled with n', async () => {
      // Given: user cancels with 'n'
      vi.mocked(readline.createInterface).mockReturnValue({
        question: (prompt: string, callback: (answer: string) => void) => {
          callback('n');
        },
        close: vi.fn()
      } as any);

      // When/Then: handleDelete throws error
      await expect(handleDelete(taskId)).rejects.toThrow('Delete cancelled');

      // Then: task still exists
      const { getTaskById } = await import('../../src/db/tasks');
      expect(getTaskById(taskId)).not.toBeNull();
    });

    test('does not delete when cancelled with no', async () => {
      // Given: user cancels with 'no'
      vi.mocked(readline.createInterface).mockReturnValue({
        question: (prompt: string, callback: (answer: string) => void) => {
          callback('no');
        },
        close: vi.fn()
      } as any);

      // When/Then: handleDelete throws error
      await expect(handleDelete(taskId)).rejects.toThrow('Delete cancelled');
    });

    test('accepts yes for confirmation', async () => {
      // Given: user confirms with 'yes'
      vi.mocked(readline.createInterface).mockReturnValue({
        question: (prompt: string, callback: (answer: string) => void) => {
          callback('yes');
        },
        close: vi.fn()
      } as any);

      // When: handleDelete is called
      await expect(handleDelete(taskId)).resolves.toBeUndefined();
    });

    test('confirmation is case-insensitive', async () => {
      // Given: user confirms with 'Y'
      vi.mocked(readline.createInterface).mockReturnValue({
        question: (prompt: string, callback: (answer: string) => void) => {
          callback('Y');
        },
        close: vi.fn()
      } as any);

      // When: handleDelete is called
      await expect(handleDelete(taskId)).resolves.toBeUndefined();
    });

    test('throws error for non-existent task', async () => {
      // Given: non-existent task ID
      const nonExistentId = 99999;

      // When/Then: handleDelete throws error
      await expect(handleDelete(nonExistentId)).rejects.toThrow(
        `Task ID ${nonExistentId} not found`
      );
    });
  });

  describe('handleGet', () => {
    let taskId: number;

    beforeEach(() => {
      // Create test task
      const task = addTask({
        title: 'Test task',
        description: 'Test description',
        priority: 'High'
      });
      taskId = task.id;
    });

    test('returns full task details', () => {
      // Given: task ID
      // When: handleGet is called
      const task = handleGet(taskId);

      // Then: full task object is returned
      expect(task).toMatchObject({
        id: taskId,
        title: 'Test task',
        description: 'Test description',
        priority: 'High',
        status: 'NEEDS_ATTENTION'
      });
    });

    test('throws error for non-existent task', () => {
      // Given: non-existent task ID
      const nonExistentId = 99999;

      // When/Then: handleGet throws error
      expect(() => handleGet(nonExistentId)).toThrow(
        `Task ID ${nonExistentId} not found`
      );
    });
  });

  describe('formatTaskForDisplay', () => {
    test('includes notes field', () => {
      // Given: task with notes
      const task = addTask({ title: 'Test task', notes: 'Test notes' });

      // When: formatTaskForDisplay is called
      const output = formatTaskForDisplay(task);

      // Then: output contains notes
      expect(output).toContain('Notes: Test notes');
    });

    test('formats task with all fields', () => {
      // Given: task with all fields
      const task = addTask({
        title: 'Test task',
        description: 'Test description',
        priority: 'High',
        due_date: '2026-03-01T10:00:00Z'
      });

      // When: formatTaskForDisplay is called
      const formatted = formatTaskForDisplay(task);

      // Then: all fields are displayed
      expect(formatted).toContain('ID: ' + task.id);
      expect(formatted).toContain('Title: Test task');
      expect(formatted).toContain('Description: Test description');
      expect(formatted).toContain('Status: NEEDS_ATTENTION');
      expect(formatted).toContain('Priority: High');
      expect(formatted).toContain('Due Date: 2026-03-01T10:00:00Z');
    });

    test('formats task with null description', () => {
      // Given: task without description
      const task = addTask({ title: 'Test task' });

      // When: formatTaskForDisplay is called
      const formatted = formatTaskForDisplay(task);

      // Then: description shows (none)
      expect(formatted).toContain('Description: (none)');
    });

    test('formats task with null due date', () => {
      // Given: task without due date
      const task = addTask({ title: 'Test task' });

      // When: formatTaskForDisplay is called
      const formatted = formatTaskForDisplay(task);

      // Then: due date shows (none)
      expect(formatted).toContain('Due Date: (none)');
    });
  });

  describe('formatTaskListForDisplay', () => {
    test('shows notes preview', () => {
      // Given: task with short notes
      addTask({ title: 'Task 1', notes: 'Short note' });

      // Given: task with long notes (60 chars)
      addTask({ title: 'Task 2', notes: 'a'.repeat(60) });

      const tasks = getTasks({});

      // When: formatTaskListForDisplay is called
      const formatted = formatTaskListForDisplay(tasks);

      // Then: short notes included as-is
      expect(formatted).toContain('Short note');

      // Then: long notes truncated with ellipsis
      expect(formatted).toContain('a'.repeat(50) + '...');
    });

    test('formats multiple tasks', () => {
      // Given: multiple tasks
      addTask({ title: 'Task 1', priority: 'High' });
      addTask({ title: 'Task 2', priority: 'Low' });

      const tasks = getTasks({});

      // When: formatTaskListForDisplay is called
      const formatted = formatTaskListForDisplay(tasks);

      // Then: tasks are listed with key info
      expect(formatted).toContain('Task 1');
      expect(formatted).toContain('Task 2');
      expect(formatted).toContain('High');
      expect(formatted).toContain('Low');
      expect(formatted).toContain('NEEDS_ATTENTION');
    });

    test('shows "No tasks found" for empty list', () => {
      // Given: empty task list
      const tasks: any[] = [];

      // When: formatTaskListForDisplay is called
      const formatted = formatTaskListForDisplay(tasks);

      // Then: message is displayed
      expect(formatted).toBe('No tasks found');
    });

    test('includes due date when present', () => {
      // Given: task with due date
      addTask({
        title: 'Task with due date',
        due_date: '2026-03-01T10:00:00Z'
      });

      const tasks = getTasks({});

      // When: formatTaskListForDisplay is called
      const formatted = formatTaskListForDisplay(tasks);

      // Then: due date is included
      expect(formatted).toContain('Due: 2026-03-01');
    });
  });
});
