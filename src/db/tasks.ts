import { getDatabase } from './connection';

export interface Task {
  id: number;
  title: string;
  description: string | null;
  status: 'NEEDS_ATTENTION' | 'IN_PROGRESS' | 'DONE';
  priority: 'High' | 'Medium' | 'Low';
  due_date: string | null;
  created_at: string;
  updated_at: string;
  archived: boolean;
  notes: string | null;
}

export interface AddTaskData {
  title: string;
  description?: string;
  status?: 'NEEDS_ATTENTION' | 'IN_PROGRESS' | 'DONE';
  priority?: 'High' | 'Medium' | 'Low';
  due_date?: string;
  notes?: string;
}

export interface UpdateTaskData {
  status?: 'NEEDS_ATTENTION' | 'IN_PROGRESS' | 'DONE';
  priority?: 'High' | 'Medium' | 'Low';
  description?: string;
  due_date?: string;
  notes?: string;
}

export interface GetTasksFilters {
  status?: 'NEEDS_ATTENTION' | 'IN_PROGRESS' | 'DONE';
  priority?: 'High' | 'Medium' | 'Low';
  overdue?: boolean;
  updated_after?: string;
  sort_by?: 'priority' | 'due_date' | 'created_at' | 'updated_at';
  search?: string;
  include_archived?: boolean;
}

export function addTask(data: AddTaskData): Task {
  const db = getDatabase();

  const stmt = db.prepare(`
    INSERT INTO tasks (title, description, status, priority, due_date, notes)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const result = stmt.run(
    data.title,
    data.description || null,
    data.status || 'NEEDS_ATTENTION',
    data.priority || 'Medium',
    data.due_date || null,
    data.notes || null
  );

  const taskId = result.lastInsertRowid as number;
  const createdTask = getTaskById(taskId);

  if (!createdTask) {
    throw new Error('Failed to create task');
  }

  return createdTask;
}

export function getTaskById(id: number): Task | null {
  const db = getDatabase();

  const stmt = db.prepare('SELECT * FROM tasks WHERE id = ?');
  const row = stmt.get(id) as any;

  if (!row) {
    return null;
  }

  return {
    ...row,
    archived: !!row.archived
  };
}

export function getTasks(filters: GetTasksFilters): Task[] {
  const db = getDatabase();

  // Auto-archive DONE tasks older than 15 days
  db.prepare(`
    UPDATE tasks
    SET archived = 1
    WHERE status = 'DONE'
      AND archived = 0
      AND datetime(updated_at) < datetime('now', '-15 days')
  `).run();

  // Escalate stale NEEDS_ATTENTION tasks (created >7 days ago)
  db.prepare(`
    UPDATE tasks
    SET priority = 'High'
    WHERE status = 'NEEDS_ATTENTION'
      AND priority != 'High'
      AND datetime(created_at) < datetime('now', '-7 days')
  `).run();

  // Escalate stale IN_PROGRESS tasks (updated >7 days ago)
  db.prepare(`
    UPDATE tasks
    SET priority = 'High'
    WHERE status = 'IN_PROGRESS'
      AND priority != 'High'
      AND datetime(updated_at) < datetime('now', '-7 days')
  `).run();

  let query = 'SELECT * FROM tasks WHERE 1=1';
  const params: any[] = [];

  // Apply filters
  if (filters.status) {
    query += ' AND status = ?';
    params.push(filters.status);
  } else {
    // Hide DONE tasks by default when no status filter is provided
    query += " AND status != 'DONE'";
  }

  if (filters.priority) {
    query += ' AND priority = ?';
    params.push(filters.priority);
  }

  if (filters.overdue) {
    query += ` AND due_date IS NOT NULL AND datetime(due_date) < datetime('now')`;
  }

  if (filters.updated_after) {
    query += ' AND datetime(updated_at) > datetime(?)';
    params.push(filters.updated_after);
  }

  if (filters.search && filters.search.trim()) {
    query += ' AND LOWER(title) LIKE ?';
    params.push('%' + filters.search.toLowerCase() + '%');
  }

  if (!filters.include_archived) {
    query += ' AND archived = 0';
  }

  // Apply sorting
  if (filters.sort_by === 'priority') {
    // Custom priority ordering: High > Medium > Low
    query += ` ORDER BY CASE priority
      WHEN 'High' THEN 1
      WHEN 'Medium' THEN 2
      WHEN 'Low' THEN 3
      END, id DESC`;
  } else if (filters.sort_by === 'due_date') {
    query += ' ORDER BY due_date ASC NULLS LAST, id DESC';
  } else if (filters.sort_by === 'created_at') {
    query += ' ORDER BY created_at DESC, id DESC';
  } else if (filters.sort_by === 'updated_at') {
    query += ' ORDER BY updated_at DESC, id DESC';
  } else {
    // Default: newest first (by id as tiebreaker for same timestamp)
    query += ' ORDER BY created_at DESC, id DESC';
  }

  const stmt = db.prepare(query);
  const rows = stmt.all(...params) as any[];

  return rows.map(row => ({
    ...row,
    archived: !!row.archived
  }));
}

export function updateTask(id: number, data: UpdateTaskData): Task {
  const db = getDatabase();

  // Check if task exists
  const existingTask = getTaskById(id);
  if (!existingTask) {
    throw new Error(`Task ID ${id} not found`);
  }

  const updates: string[] = [];
  const params: any[] = [];

  if (data.status !== undefined) {
    updates.push('status = ?');
    params.push(data.status);
  }

  if (data.priority !== undefined) {
    updates.push('priority = ?');
    params.push(data.priority);
  }

  if (data.description !== undefined) {
    updates.push('description = ?');
    params.push(data.description);
  }

  if (data.due_date !== undefined) {
    updates.push('due_date = ?');
    params.push(data.due_date);
  }

  if (data.notes !== undefined) {
    updates.push('notes = ?');
    params.push(data.notes);
  }

  // Always update updated_at
  updates.push(`updated_at = datetime('now')`);

  params.push(id);

  const stmt = db.prepare(`
    UPDATE tasks
    SET ${updates.join(', ')}
    WHERE id = ?
  `);

  stmt.run(...params);

  const updatedTask = getTaskById(id);
  if (!updatedTask) {
    throw new Error('Failed to update task');
  }

  return updatedTask;
}

export function deleteTask(id: number): void {
  const db = getDatabase();

  // Check if task exists
  const existingTask = getTaskById(id);
  if (!existingTask) {
    throw new Error(`Task ID ${id} not found`);
  }

  const stmt = db.prepare('DELETE FROM tasks WHERE id = ?');
  stmt.run(id);
}
