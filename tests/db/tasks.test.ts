import { describe, test, expect, beforeEach, afterEach } from 'vitest';
import { existsSync, mkdirSync, rmSync } from 'fs';
import { join } from 'path';
import { initDatabase, closeDatabase, getDatabase } from '../../src/db/connection';
import { addTask, getTaskById, getTasks, updateTask, deleteTask } from '../../src/db/tasks';

describe('Database Tasks CRUD', () => {
  const testDataDir = join(__dirname, '../../test-data');
  let testDbPath: string;
  let testCounter = 0;

  beforeEach(() => {
    // Create unique database path for this test
    testCounter++;
    testDbPath = join(testDataDir, `test-todo-${testCounter}.db`);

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

  test('creates task with title and defaults', () => {
    // Given: valid task title
    const taskData = { title: 'Test task' };

    // When: addTask is called with title only
    const createdTask = addTask(taskData);

    // Then: task is created with default status and priority
    expect(createdTask).toMatchObject({
      id: expect.any(Number),
      title: 'Test task',
      description: null,
      status: 'NEEDS_ATTENTION',
      priority: 'Medium',
      due_date: null,
      created_at: expect.any(String),
      updated_at: expect.any(String)
    });

    // Verify it was persisted
    const retrieved = getTaskById(createdTask.id);
    expect(retrieved).toEqual(createdTask);
  });

  test('creates task with all fields provided', () => {
    // Given: task data with all optional fields
    const taskData = {
      title: 'Complete task',
      description: 'This is a detailed description',
      status: 'IN_PROGRESS',
      priority: 'High',
      due_date: '2026-03-01T10:00:00'
    };

    // When: addTask is called
    const createdTask = addTask(taskData);

    // Then: task is created with provided values
    expect(createdTask).toMatchObject({
      id: expect.any(Number),
      title: 'Complete task',
      description: 'This is a detailed description',
      status: 'IN_PROGRESS',
      priority: 'High',
      due_date: '2026-03-01T10:00:00',
      created_at: expect.any(String),
      updated_at: expect.any(String)
    });
  });

  test('retrieves task by ID', () => {
    // Given: task exists in database
    const task = addTask({ title: 'Find me' });

    // When: getTaskById is called
    const retrieved = getTaskById(task.id);

    // Then: correct task is returned
    expect(retrieved).toEqual(task);
  });

  test('returns null when task ID does not exist', () => {
    // Given: no task with ID 999
    // When: getTaskById is called with non-existent ID
    const result = getTaskById(999);

    // Then: null is returned
    expect(result).toBeNull();
  });

  test('retrieves all tasks', () => {
    // Given: multiple tasks exist
    const task1 = addTask({ title: 'Task 1' });
    const task2 = addTask({ title: 'Task 2' });
    const task3 = addTask({ title: 'Task 3' });

    // When: getTasks is called without filters
    const allTasks = getTasks({});

    // Then: all tasks are returned (newest first by default)
    expect(allTasks).toHaveLength(3);
    expect(allTasks[0].id).toBe(task3.id); // Newest first
    expect(allTasks[1].id).toBe(task2.id);
    expect(allTasks[2].id).toBe(task1.id);
  });

  test('filters tasks by status', () => {
    // Given: tasks with different statuses
    addTask({ title: 'Task 1', status: 'NEEDS_ATTENTION' });
    addTask({ title: 'Task 2', status: 'IN_PROGRESS' });
    addTask({ title: 'Task 3', status: 'DONE' });
    addTask({ title: 'Task 4', status: 'IN_PROGRESS' });

    // When: getTasks is called with status filter
    const inProgressTasks = getTasks({ status: 'IN_PROGRESS' });

    // Then: only matching tasks are returned
    expect(inProgressTasks).toHaveLength(2);
    expect(inProgressTasks.every(t => t.status === 'IN_PROGRESS')).toBe(true);
  });

  test('filters tasks by priority', () => {
    // Given: tasks with different priorities
    addTask({ title: 'Task 1', priority: 'High' });
    addTask({ title: 'Task 2', priority: 'Low' });
    addTask({ title: 'Task 3', priority: 'High' });

    // When: getTasks is called with priority filter
    const highPriorityTasks = getTasks({ priority: 'High' });

    // Then: only matching tasks are returned
    expect(highPriorityTasks).toHaveLength(2);
    expect(highPriorityTasks.every(t => t.priority === 'High')).toBe(true);
  });

  test('filters overdue tasks', () => {
    // Given: tasks with various due dates
    addTask({ title: 'Overdue 1', due_date: '2020-01-01T00:00:00' });
    addTask({ title: 'Future', due_date: '2030-01-01T00:00:00' });
    addTask({ title: 'Overdue 2', due_date: '2021-01-01T00:00:00' });
    addTask({ title: 'No due date' });

    // When: getTasks is called with overdue filter
    const overdueTasks = getTasks({ overdue: true });

    // Then: only overdue tasks are returned
    expect(overdueTasks).toHaveLength(2);
    expect(overdueTasks.every(t => t.due_date && new Date(t.due_date) < new Date())).toBe(true);
  });

  test('sorts tasks by priority', () => {
    // Given: tasks with different priorities
    const task1 = addTask({ title: 'Low priority', priority: 'Low' });
    const task2 = addTask({ title: 'High priority', priority: 'High' });
    const task3 = addTask({ title: 'Medium priority', priority: 'Medium' });

    // When: getTasks is called with sort_by priority
    const sortedTasks = getTasks({ sort_by: 'priority' });

    // Then: tasks are sorted High > Medium > Low
    expect(sortedTasks[0].priority).toBe('High');
    expect(sortedTasks[1].priority).toBe('Medium');
    expect(sortedTasks[2].priority).toBe('Low');
  });

  test('combines filters and sorting', () => {
    // Given: tasks with various attributes
    addTask({ title: 'Task 1', status: 'IN_PROGRESS', priority: 'Low', due_date: '2026-03-01' });
    addTask({ title: 'Task 2', status: 'IN_PROGRESS', priority: 'High', due_date: '2026-02-01' });
    addTask({ title: 'Task 3', status: 'DONE', priority: 'High' });
    addTask({ title: 'Task 4', status: 'IN_PROGRESS', priority: 'Medium', due_date: '2026-01-01' });

    // When: getTasks is called with status filter and due_date sort
    const results = getTasks({ status: 'IN_PROGRESS', sort_by: 'due_date' });

    // Then: only IN_PROGRESS tasks, sorted by due_date (earliest first)
    expect(results).toHaveLength(3);
    expect(results.every(t => t.status === 'IN_PROGRESS')).toBe(true);
    expect(results[0].title).toBe('Task 4'); // 2026-01-01
    expect(results[1].title).toBe('Task 2'); // 2026-02-01
    expect(results[2].title).toBe('Task 1'); // 2026-03-01
  });

  test('updates task status', async () => {
    // Given: task exists
    const task = addTask({ title: 'Update me', status: 'NEEDS_ATTENTION' });

    // Wait to ensure timestamp changes (SQLite datetime has 1-second precision)
    await new Promise(resolve => setTimeout(resolve, 1100));

    // When: updateTask is called to change status
    const updatedTask = updateTask(task.id, { status: 'DONE' });

    // Then: task status is updated
    expect(updatedTask.status).toBe('DONE');
    expect(updatedTask.updated_at).not.toBe(task.updated_at);

    // Verify it was persisted
    const retrieved = getTaskById(task.id);
    expect(retrieved?.status).toBe('DONE');
  });

  test('updates task priority', () => {
    // Given: task exists
    const task = addTask({ title: 'Change priority', priority: 'Low' });

    // When: updateTask is called to change priority
    const updatedTask = updateTask(task.id, { priority: 'High' });

    // Then: task priority is updated
    expect(updatedTask.priority).toBe('High');
  });

  test('updates multiple fields at once', () => {
    // Given: task exists
    const task = addTask({ title: 'Multi update' });

    // When: updateTask is called with multiple fields
    const updatedTask = updateTask(task.id, {
      status: 'IN_PROGRESS',
      priority: 'High',
      description: 'Updated description',
      due_date: '2026-12-31'
    });

    // Then: all fields are updated
    expect(updatedTask).toMatchObject({
      status: 'IN_PROGRESS',
      priority: 'High',
      description: 'Updated description',
      due_date: '2026-12-31'
    });
  });

  test('throws error when updating non-existent task', () => {
    // Given: no task with ID 999
    // When: updateTask is called with non-existent ID
    // Then: error is thrown
    expect(() => updateTask(999, { status: 'DONE' })).toThrow('Task ID 999 not found');
  });

  test('deletes task', () => {
    // Given: task exists
    const task = addTask({ title: 'Delete me' });

    // When: deleteTask is called
    deleteTask(task.id);

    // Then: task is removed from database
    const retrieved = getTaskById(task.id);
    expect(retrieved).toBeNull();
  });

  test('throws error when deleting non-existent task', () => {
    // Given: no task with ID 999
    // When: deleteTask is called with non-existent ID
    // Then: error is thrown
    expect(() => deleteTask(999)).toThrow('Task ID 999 not found');
  });

  test('creates task with archived=false and notes=null by default', () => {
    // Given: task data with title only
    const taskData = { title: 'Test task' };

    // When: addTask is called
    const createdTask = addTask(taskData);

    // Then: task has archived=false and notes=null
    expect(createdTask.archived).toBe(false);
    expect(createdTask.notes).toBeNull();
  });

  test('creates task with notes field', () => {
    // Given: notes value provided
    const taskData = { title: 'Test task', notes: 'Initial notes' };

    // When: addTask is called with notes
    const createdTask = addTask(taskData);

    // Then: task is created with notes stored
    expect(createdTask.notes).toBe('Initial notes');
  });

  test('updates task notes field', () => {
    // Given: existing task
    const task = addTask({ title: 'Update test' });

    // When: updateTask is called with notes
    const updatedTask = updateTask(task.id, { notes: 'Updated notes' });

    // Then: task notes are replaced
    expect(updatedTask.notes).toBe('Updated notes');
  });

  test('clears notes when updated with empty string', () => {
    // Given: task with notes
    const task = addTask({ title: 'Clear test', notes: 'Initial notes' });
    expect(task.notes).toBe('Initial notes');

    // When: updateTask is called with notes=''
    const updatedTask = updateTask(task.id, { notes: '' });

    // Then: notes field is cleared
    expect(updatedTask.notes).toBe('');
  });

  test('filters tasks by search keyword in title (case-insensitive)', () => {
    // Given: tasks with various titles
    addTask({ title: 'Fix deployment bug' });
    addTask({ title: 'Deploy to production' });
    addTask({ title: 'Update README' });

    // When: getTasks is called with search='deploy'
    const results = getTasks({ search: 'deploy' });

    // Then: only tasks with 'deploy' in title are returned (case-insensitive)
    expect(results).toHaveLength(2);
    expect(results.some(t => t.title === 'Fix deployment bug')).toBe(true);
    expect(results.some(t => t.title === 'Deploy to production')).toBe(true);
  });

  test('keyword search matches partial strings', () => {
    // Given: task with title 'Fix deployment bug'
    addTask({ title: 'Fix deployment bug' });
    addTask({ title: 'Update README' });

    // When: getTasks is called with search='Bug'
    const results = getTasks({ search: 'Bug' });

    // Then: task is returned (partial match, case-insensitive)
    expect(results).toHaveLength(1);
    expect(results[0].title).toBe('Fix deployment bug');
  });

  test('empty or whitespace search returns all tasks', () => {
    // Given: tasks exist
    addTask({ title: 'Task 1' });
    addTask({ title: 'Task 2' });
    addTask({ title: 'Task 3' });

    // When: getTasks is called with search=''
    const resultsEmpty = getTasks({ search: '' });

    // Then: all tasks are returned
    expect(resultsEmpty).toHaveLength(3);

    // When: getTasks is called with search='   '
    const resultsWhitespace = getTasks({ search: '   ' });

    // Then: all tasks are returned
    expect(resultsWhitespace).toHaveLength(3);
  });

  test('combines keyword search with status filter', () => {
    // Given: tasks with different statuses
    addTask({ title: 'Deploy feature', status: 'IN_PROGRESS' });
    addTask({ title: 'Deploy hotfix', status: 'DONE' });
    addTask({ title: 'Update docs', status: 'IN_PROGRESS' });

    // When: getTasks is called with search='deploy' AND status='IN_PROGRESS'
    const results = getTasks({ search: 'deploy', status: 'IN_PROGRESS' });

    // Then: only IN_PROGRESS tasks with 'deploy' in title are returned
    expect(results).toHaveLength(1);
    expect(results[0].title).toBe('Deploy feature');
  });

  test('search only matches title field', () => {
    // Given: tasks with 'deploy' in different fields
    addTask({ title: 'Update docs', description: 'deployment guide', notes: 'deploy notes' });
    addTask({ title: 'Deploy feature', description: 'unrelated', notes: 'unrelated' });

    // When: getTasks is called with search='deploy'
    const results = getTasks({ search: 'deploy' });

    // Then: only task with 'deploy' in title is returned
    expect(results).toHaveLength(1);
    expect(results[0].title).toBe('Deploy feature');
  });

  test('excludes DONE tasks when no status filter provided', () => {
    // Given: tasks with NEEDS_ATTENTION, IN_PROGRESS, DONE statuses
    addTask({ title: 'Task 1', status: 'NEEDS_ATTENTION' });
    addTask({ title: 'Task 2', status: 'IN_PROGRESS' });
    addTask({ title: 'Task 3', status: 'DONE' });

    // When: getTasks is called with no status filter
    const results = getTasks({});

    // Then: DONE tasks are excluded from results
    expect(results).toHaveLength(2);
    expect(results.some(t => t.status === 'NEEDS_ATTENTION')).toBe(true);
    expect(results.some(t => t.status === 'IN_PROGRESS')).toBe(true);
    expect(results.some(t => t.status === 'DONE')).toBe(false);
  });

  test('shows DONE tasks when explicitly filtered by status', () => {
    // Given: tasks with DONE status
    addTask({ title: 'Done 1', status: 'DONE' });
    addTask({ title: 'Done 2', status: 'DONE' });
    addTask({ title: 'In Progress', status: 'IN_PROGRESS' });

    // When: getTasks is called with status='DONE'
    const results = getTasks({ status: 'DONE' });

    // Then: DONE tasks are returned
    expect(results).toHaveLength(2);
    expect(results.every(t => t.status === 'DONE')).toBe(true);
  });

  test('other status filters work as before', () => {
    // Given: tasks with various statuses
    addTask({ title: 'Task 1', status: 'NEEDS_ATTENTION' });
    addTask({ title: 'Task 2', status: 'IN_PROGRESS' });
    addTask({ title: 'Task 3', status: 'DONE' });

    // When: getTasks is called with status='NEEDS_ATTENTION'
    const needsAttentionResults = getTasks({ status: 'NEEDS_ATTENTION' });

    // Then: only those returned
    expect(needsAttentionResults).toHaveLength(1);
    expect(needsAttentionResults[0].status).toBe('NEEDS_ATTENTION');

    // When: getTasks is called with status='IN_PROGRESS'
    const inProgressResults = getTasks({ status: 'IN_PROGRESS' });

    // Then: only those returned
    expect(inProgressResults).toHaveLength(1);
    expect(inProgressResults[0].status).toBe('IN_PROGRESS');
  });

  test('search without status filter excludes DONE tasks', () => {
    // Given: tasks matching search, one DONE, one IN_PROGRESS
    addTask({ title: 'Deploy feature', status: 'DONE' });
    addTask({ title: 'Deploy hotfix', status: 'IN_PROGRESS' });

    // When: getTasks is called with search='deploy' (no status filter)
    const results = getTasks({ search: 'deploy' });

    // Then: only IN_PROGRESS task is returned (DONE excluded)
    expect(results).toHaveLength(1);
    expect(results[0].title).toBe('Deploy hotfix');
  });

  test('auto-archives DONE tasks older than 15 days', () => {
    // Given: DONE task with updated_at 16 days ago
    const task = addTask({ title: 'Old task', status: 'DONE' });
    const db = getDatabase();

    // Manually set updated_at to 16 days ago
    db.prepare(`UPDATE tasks SET updated_at = datetime('now', '-16 days') WHERE id = ?`).run(task.id);

    // When: getTasks is called (should trigger archival)
    getTasks({ include_archived: true, status: 'DONE' });

    // Then: task is automatically marked as archived
    const updatedTask = getTaskById(task.id);
    expect(updatedTask?.archived).toBe(true);
  });

  test('auto-archive is idempotent', () => {
    // Given: DONE task 16 days old
    const task = addTask({ title: 'Old task', status: 'DONE' });
    const db = getDatabase();
    db.prepare(`UPDATE tasks SET updated_at = datetime('now', '-16 days') WHERE id = ?`).run(task.id);

    // When: getTasks is called twice
    getTasks({ include_archived: true, status: 'DONE' });
    getTasks({ include_archived: true, status: 'DONE' });

    // Then: archived remains true, no errors
    const updatedTask = getTaskById(task.id);
    expect(updatedTask?.archived).toBe(true);
  });

  test('excludes archived tasks from results by default', () => {
    // Given: archived task
    const task = addTask({ title: 'Archived task' });
    const db = getDatabase();
    db.prepare(`UPDATE tasks SET archived = 1 WHERE id = ?`).run(task.id);

    // When: getTasks is called without include_archived
    const results = getTasks({});

    // Then: archived task is NOT returned
    expect(results.some(t => t.id === task.id)).toBe(false);
  });

  test('includes archived tasks when include_archived=true', () => {
    // Given: 2 tasks (1 archived, 1 not)
    const task1 = addTask({ title: 'Normal task' });
    const task2 = addTask({ title: 'Archived task' });
    const db = getDatabase();
    db.prepare(`UPDATE tasks SET archived = 1 WHERE id = ?`).run(task2.id);

    // When: getTasks is called with include_archived=true
    const results = getTasks({ include_archived: true });

    // Then: both tasks are returned
    expect(results).toHaveLength(2);
    expect(results.some(t => t.id === task1.id)).toBe(true);
    expect(results.some(t => t.id === task2.id)).toBe(true);
  });

  test('hides archived tasks even with status=DONE filter', () => {
    // Given: archived DONE task
    const task = addTask({ title: 'Archived DONE task', status: 'DONE' });
    const db = getDatabase();
    db.prepare(`UPDATE tasks SET archived = 1 WHERE id = ?`).run(task.id);

    // When: getTasks is called with status='DONE' but no include_archived
    const results = getTasks({ status: 'DONE' });

    // Then: archived task is NOT returned
    expect(results.some(t => t.id === task.id)).toBe(false);
  });

  test('escalates stale NEEDS_ATTENTION tasks to High priority', () => {
    // Given: NEEDS_ATTENTION task created 8 days ago with Medium priority
    const task = addTask({ title: 'Stale task', status: 'NEEDS_ATTENTION', priority: 'Medium' });
    const db = getDatabase();
    db.prepare(`UPDATE tasks SET created_at = datetime('now', '-8 days') WHERE id = ?`).run(task.id);

    // When: getTasks is called
    const results = getTasks({ status: 'NEEDS_ATTENTION' });

    // Then: task priority is escalated to High
    const escalatedTask = results.find(t => t.id === task.id);
    expect(escalatedTask?.priority).toBe('High');
  });

  test('escalates stale IN_PROGRESS tasks to High priority', () => {
    // Given: IN_PROGRESS task with updated_at 8 days ago and Low priority
    const task = addTask({ title: 'Stale in progress', status: 'IN_PROGRESS', priority: 'Low' });
    const db = getDatabase();
    db.prepare(`UPDATE tasks SET updated_at = datetime('now', '-8 days') WHERE id = ?`).run(task.id);

    // When: getTasks is called
    const results = getTasks({ status: 'IN_PROGRESS' });

    // Then: priority is escalated to High
    const escalatedTask = results.find(t => t.id === task.id);
    expect(escalatedTask?.priority).toBe('High');
  });

  test('does not re-escalate already High priority tasks', () => {
    // Given: NEEDS_ATTENTION task with priority='High' created 8 days ago
    const task = addTask({ title: 'Already high', status: 'NEEDS_ATTENTION', priority: 'High' });
    const db = getDatabase();
    db.prepare(`UPDATE tasks SET created_at = datetime('now', '-8 days') WHERE id = ?`).run(task.id);

    // When: getTasks is called
    const results = getTasks({ status: 'NEEDS_ATTENTION' });

    // Then: priority remains High (no error, no duplicate escalation)
    const unchangedTask = results.find(t => t.id === task.id);
    expect(unchangedTask?.priority).toBe('High');
  });

  test('escalation preserves updated_at timestamp', async () => {
    // Given: IN_PROGRESS task updated 8 days ago
    const task = addTask({ title: 'Preserve timestamp', status: 'IN_PROGRESS', priority: 'Low' });
    const db = getDatabase();
    db.prepare(`UPDATE tasks SET updated_at = datetime('now', '-8 days') WHERE id = ?`).run(task.id);

    // Record original updated_at timestamp
    const originalTask = getTaskById(task.id);
    const originalUpdatedAt = originalTask?.updated_at;

    // When: getTasks is called (triggers escalation)
    getTasks({ status: 'IN_PROGRESS' });

    // Then: updated_at remains unchanged
    const escalatedTask = getTaskById(task.id);
    expect(escalatedTask?.updated_at).toBe(originalUpdatedAt);
    expect(escalatedTask?.priority).toBe('High');
  });

  test('does not escalate DONE tasks', () => {
    // Given: DONE task created 8 days ago with Medium priority
    const task = addTask({ title: 'Done task', status: 'DONE', priority: 'Medium' });
    const db = getDatabase();
    db.prepare(`UPDATE tasks SET created_at = datetime('now', '-8 days') WHERE id = ?`).run(task.id);

    // When: getTasks is called
    const results = getTasks({ status: 'DONE' });

    // Then: priority remains Medium (DONE tasks not escalated)
    const unchangedTask = results.find(t => t.id === task.id);
    expect(unchangedTask?.priority).toBe('Medium');
  });
});
