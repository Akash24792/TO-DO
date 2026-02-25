import { addTask, getTasks, getTaskById, updateTask, deleteTask, Task } from '../db/tasks';
import { parseDate } from '../utils/date-parser';
import { validateStatus, validatePriority } from '../utils/validation';
import * as readline from 'readline';

export interface CLIOptions {
  description?: string;
  priority?: string;
  due?: string;
  status?: string;
  overdue?: boolean;
  'sort-by'?: string;
  search?: string;
  'include-archived'?: boolean;
  notes?: string;
}

export function handleAdd(title: string, options: CLIOptions): Task {
  if (!title || title.trim() === '') {
    throw new Error('Title is required');
  }

  const taskData: any = { title };

  if (options.description) {
    taskData.description = options.description;
  }

  if (options.priority) {
    validatePriority(options.priority);
    taskData.priority = options.priority;
  }

  if (options.due) {
    try {
      taskData.due_date = parseDate(options.due);
    } catch (error) {
      throw new Error(`Invalid due date: ${(error as Error).message}`);
    }
  }

  if (options.notes) {
    taskData.notes = options.notes;
  }

  return addTask(taskData);
}

export function handleList(options: CLIOptions): Task[] {
  const filters: any = {};

  if (options.status) {
    validateStatus(options.status);
    filters.status = options.status;
  }

  if (options.priority) {
    validatePriority(options.priority);
    filters.priority = options.priority;
  }

  if (options.overdue) {
    filters.overdue = true;
  }

  if (options['sort-by']) {
    const validSortFields = ['priority', 'due_date', 'created_at', 'updated_at'];
    if (!validSortFields.includes(options['sort-by'])) {
      throw new Error(`Invalid sort field. Must be one of: ${validSortFields.join(', ')}`);
    }
    filters.sort_by = options['sort-by'];
  }

  if (options.search) {
    filters.search = options.search;
  }

  if (options['include-archived']) {
    filters.include_archived = true;
  }

  return getTasks(filters);
}

export function handleUpdate(taskId: number, options: CLIOptions): Task {
  const updateData: any = {};

  if (options.status) {
    validateStatus(options.status);
    updateData.status = options.status;
  }

  if (options.priority) {
    validatePriority(options.priority);
    updateData.priority = options.priority;
  }

  if (options.notes !== undefined) {
    updateData.notes = options.notes;
  }

  if (Object.keys(updateData).length === 0) {
    throw new Error('No update fields provided. Use --status, --priority, or --notes');
  }

  return updateTask(taskId, updateData);
}

export async function handleDelete(taskId: number): Promise<void> {
  // Check if task exists first
  const task = getTaskById(taskId);
  if (!task) {
    throw new Error(`Task ID ${taskId} not found`);
  }

  // Prompt for confirmation
  const confirmed = await promptConfirmation(
    `Are you sure you want to delete task ${taskId}? (y/n) `
  );

  if (confirmed) {
    deleteTask(taskId);
  } else {
    throw new Error('Delete cancelled');
  }
}

export function handleGet(taskId: number): Task {
  const task = getTaskById(taskId);
  if (!task) {
    throw new Error(`Task ID ${taskId} not found`);
  }
  return task;
}

export function formatTaskForDisplay(task: Task): string {
  return [
    `ID: ${task.id}`,
    `Title: ${task.title}`,
    `Description: ${task.description || '(none)'}`,
    `Status: ${task.status}`,
    `Priority: ${task.priority}`,
    `Due Date: ${task.due_date || '(none)'}`,
    `Created: ${task.created_at}`,
    `Updated: ${task.updated_at}`,
    `Notes: ${task.notes || '(none)'}`
  ].join('\n');
}

export function formatTaskListForDisplay(tasks: Task[]): string {
  if (tasks.length === 0) {
    return 'No tasks found';
  }

  const lines = tasks.map(task => {
    const dueDate = task.due_date ? ` | Due: ${task.due_date.split('T')[0]}` : '';
    const notesPreview = task.notes
      ? ` | ${task.notes.length > 50 ? task.notes.slice(0, 50) + '...' : task.notes}`
      : '';
    return `[${task.id}] ${task.title} | ${task.status} | ${task.priority}${dueDate}${notesPreview}`;
  });

  return lines.join('\n');
}

async function promptConfirmation(message: string): Promise<boolean> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  return new Promise((resolve) => {
    rl.question(message, (answer) => {
      rl.close();
      const normalized = answer.trim().toLowerCase();
      resolve(normalized === 'y' || normalized === 'yes');
    });
  });
}
