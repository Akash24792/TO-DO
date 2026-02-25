import { describe, test, expect, beforeEach, afterEach } from 'vitest';
import { existsSync, mkdirSync, rmSync } from 'fs';
import { join } from 'path';
import { initDatabase, closeDatabase, getDatabase } from '../../src/db/connection';
import { addTask } from '../../src/db/tasks';
import {
  handleGetTasks,
  handleAddTask,
  handleUpdateTaskStatus,
  handleUpdateTask
} from '../../src/mcp/tool-handlers';

describe('MCP Tool Handlers', () => {
  const testDataDir = join(__dirname, '../../test-data');
  let testDbPath: string;
  let testCounter = 0;

  beforeEach(() => {
    // Create unique database path for this test
    testCounter++;
    testDbPath = join(testDataDir, `test-mcp-handlers-${testCounter}.db`);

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

  describe('handleGetTasks', () => {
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

    test('returns all tasks when no filters', async () => {
      // Given: no filters
      const args = {};

      // When: handleGetTasks is called
      const tasks = await handleGetTasks(args);

      // Then: all non-DONE tasks are returned (DONE hidden by default)
      expect(tasks).toHaveLength(3);
      expect(Array.isArray(tasks)).toBe(true);
    });

    test('filters by status', async () => {
      // Given: status filter
      const args = { status: 'IN_PROGRESS' };

      // When: handleGetTasks is called
      const tasks = await handleGetTasks(args);

      // Then: only IN_PROGRESS tasks are returned
      expect(tasks).toHaveLength(1);
      expect(tasks[0].status).toBe('IN_PROGRESS');
    });

    test('filters by priority', async () => {
      // Given: priority filter
      const args = { priority: 'High' };

      // When: handleGetTasks is called
      const tasks = await handleGetTasks(args);

      // Then: only High priority tasks are returned
      expect(tasks).toHaveLength(2);
      expect(tasks.every((t: any) => t.priority === 'High')).toBe(true);
    });

    test('filters by search parameter', async () => {
      // Given: search parameter
      addTask({ title: 'Deploy feature' });
      addTask({ title: 'Update docs' });

      const args = { search: 'deploy' };

      // When: handleGetTasks is called
      const tasks = await handleGetTasks(args);

      // Then: only matching tasks returned
      expect(tasks).toHaveLength(1);
      expect(tasks[0].title).toBe('Deploy feature');
    });

    test('includes archived tasks when requested', async () => {
      // Given: archived task
      const task = addTask({ title: 'Archived task' });
      const db = getDatabase();
      db.prepare(`UPDATE tasks SET archived = 1 WHERE id = ?`).run(task.id);

      const args = { include_archived: true };

      // When: handleGetTasks is called
      const tasks = await handleGetTasks(args);

      // Then: archived task is returned
      expect(tasks.some(t => t.id === task.id)).toBe(true);
    });

    test('filters by overdue', async () => {
      // Given: overdue filter
      const args = { overdue: true };

      // When: handleGetTasks is called
      const tasks = await handleGetTasks(args);

      // Then: only overdue tasks are returned
      expect(tasks).toHaveLength(1);
      expect(tasks[0].title).toBe('Overdue task');
    });

    test('throws error for invalid status', async () => {
      // Given: invalid status
      const args = { status: 'INVALID' };

      // When/Then: handleGetTasks throws error
      await expect(handleGetTasks(args)).rejects.toThrow(
        'Invalid status. Must be one of: NEEDS_ATTENTION, IN_PROGRESS, DONE'
      );
    });

    test('throws error for invalid priority', async () => {
      // Given: invalid priority
      const args = { priority: 'INVALID' };

      // When/Then: handleGetTasks throws error
      await expect(handleGetTasks(args)).rejects.toThrow(
        'Invalid priority. Must be one of: High, Medium, Low'
      );
    });
  });

  describe('handleAddTask', () => {
    test('creates task with notes', async () => {
      // Given: notes parameter
      const args = { title: 'New task', notes: 'Initial notes' };

      // When: handleAddTask is called
      const task = await handleAddTask(args);

      // Then: task is created with notes
      expect(task.notes).toBe('Initial notes');
    });

    test('creates task with title only', async () => {
      // Given: title only
      const args = { title: 'New task' };

      // When: handleAddTask is called
      const task = await handleAddTask(args);

      // Then: task is created with defaults
      expect(task.title).toBe('New task');
      expect(task.status).toBe('NEEDS_ATTENTION');
      expect(task.priority).toBe('Medium');
      expect(task.id).toBeDefined();
    });

    test('creates task with all fields', async () => {
      // Given: all fields
      const args = {
        title: 'Complete task',
        description: 'Task description',
        priority: 'High',
        due_date: '2026-03-01'
      };

      // When: handleAddTask is called
      const task = await handleAddTask(args);

      // Then: task is created with provided values
      expect(task.title).toBe('Complete task');
      expect(task.description).toBe('Task description');
      expect(task.priority).toBe('High');
      expect(task.due_date).toContain('2026-03-01');
    });

    test('throws error when title is missing', async () => {
      // Given: no title
      const args = {};

      // When/Then: handleAddTask throws error
      await expect(handleAddTask(args)).rejects.toThrow('Title is required');
    });

    test('throws error for invalid priority', async () => {
      // Given: invalid priority
      const args = {
        title: 'Task',
        priority: 'INVALID'
      };

      // When/Then: handleAddTask throws error
      await expect(handleAddTask(args)).rejects.toThrow(
        'Invalid priority. Must be one of: High, Medium, Low'
      );
    });

    test('throws error for invalid due date', async () => {
      // Given: invalid due date
      const args = {
        title: 'Task',
        due_date: 'not-a-date'
      };

      // When/Then: handleAddTask throws error
      await expect(handleAddTask(args)).rejects.toThrow();
    });
  });

  describe('handleUpdateTaskStatus', () => {
    let taskId: number;

    beforeEach(() => {
      // Create test task
      const task = addTask({ title: 'Test task' });
      taskId = task.id;
    });

    test('updates task status', async () => {
      // Given: task ID and new status
      const args = {
        task_id: taskId,
        new_status: 'IN_PROGRESS'
      };

      // When: handleUpdateTaskStatus is called
      const task = await handleUpdateTaskStatus(args);

      // Then: task status is updated
      expect(task.status).toBe('IN_PROGRESS');
      expect(task.id).toBe(taskId);
    });

    test('throws error when task_id is missing', async () => {
      // Given: missing task_id
      const args = {
        new_status: 'DONE'
      };

      // When/Then: handleUpdateTaskStatus throws error
      await expect(handleUpdateTaskStatus(args)).rejects.toThrow('task_id is required');
    });

    test('throws error when new_status is missing', async () => {
      // Given: missing new_status
      const args = {
        task_id: taskId
      };

      // When/Then: handleUpdateTaskStatus throws error
      await expect(handleUpdateTaskStatus(args)).rejects.toThrow('new_status is required');
    });

    test('throws error for invalid status', async () => {
      // Given: invalid status
      const args = {
        task_id: taskId,
        new_status: 'INVALID'
      };

      // When/Then: handleUpdateTaskStatus throws error
      await expect(handleUpdateTaskStatus(args)).rejects.toThrow(
        'Invalid status. Must be one of: NEEDS_ATTENTION, IN_PROGRESS, DONE'
      );
    });

    test('throws error for non-existent task', async () => {
      // Given: non-existent task ID
      const args = {
        task_id: 99999,
        new_status: 'DONE'
      };

      // When/Then: handleUpdateTaskStatus throws error
      await expect(handleUpdateTaskStatus(args)).rejects.toThrow('not found');
    });
  });

  describe('handleUpdateTask', () => {
    let taskId: number;

    beforeEach(() => {
      // Create test task
      const task = addTask({ title: 'Test task' });
      taskId = task.id;
    });

    test('updates task status', async () => {
      // Given: status update
      const args = {
        task_id: taskId,
        status: 'IN_PROGRESS'
      };

      // When: handleUpdateTask is called
      const task = await handleUpdateTask(args);

      // Then: task status is updated
      expect(task.status).toBe('IN_PROGRESS');
    });

    test('updates task notes', async () => {
      // Given: notes parameter
      const args = {
        task_id: taskId,
        notes: 'Updated notes'
      };

      // When: handleUpdateTask is called
      const task = await handleUpdateTask(args);

      // Then: task notes are updated
      expect(task.notes).toBe('Updated notes');
    });

    test('updates task priority', async () => {
      // Given: priority update
      const args = {
        task_id: taskId,
        priority: 'High'
      };

      // When: handleUpdateTask is called
      const task = await handleUpdateTask(args);

      // Then: task priority is updated
      expect(task.priority).toBe('High');
    });

    test('updates task description', async () => {
      // Given: description update
      const args = {
        task_id: taskId,
        description: 'New description'
      };

      // When: handleUpdateTask is called
      const task = await handleUpdateTask(args);

      // Then: task description is updated
      expect(task.description).toBe('New description');
    });

    test('updates multiple fields at once', async () => {
      // Given: multiple field updates
      const args = {
        task_id: taskId,
        status: 'DONE',
        priority: 'Low',
        description: 'Completed task'
      };

      // When: handleUpdateTask is called
      const task = await handleUpdateTask(args);

      // Then: all fields are updated
      expect(task.status).toBe('DONE');
      expect(task.priority).toBe('Low');
      expect(task.description).toBe('Completed task');
    });

    test('throws error when task_id is missing', async () => {
      // Given: missing task_id
      const args = {
        status: 'DONE'
      };

      // When/Then: handleUpdateTask throws error
      await expect(handleUpdateTask(args)).rejects.toThrow('task_id is required');
    });

    test('throws error for invalid status', async () => {
      // Given: invalid status
      const args = {
        task_id: taskId,
        status: 'INVALID'
      };

      // When/Then: handleUpdateTask throws error
      await expect(handleUpdateTask(args)).rejects.toThrow(
        'Invalid status. Must be one of: NEEDS_ATTENTION, IN_PROGRESS, DONE'
      );
    });

    test('throws error for invalid priority', async () => {
      // Given: invalid priority
      const args = {
        task_id: taskId,
        priority: 'INVALID'
      };

      // When/Then: handleUpdateTask throws error
      await expect(handleUpdateTask(args)).rejects.toThrow(
        'Invalid priority. Must be one of: High, Medium, Low'
      );
    });

    test('throws error for non-existent task', async () => {
      // Given: non-existent task ID
      const args = {
        task_id: 99999,
        status: 'DONE'
      };

      // When/Then: handleUpdateTask throws error
      await expect(handleUpdateTask(args)).rejects.toThrow('not found');
    });
  });
});
