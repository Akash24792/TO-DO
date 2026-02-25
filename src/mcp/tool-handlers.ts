import { addTask, getTasks, updateTask } from '../db/tasks';
import { parseDate } from '../utils/date-parser';
import { validateStatus, validatePriority } from '../utils/validation';

export async function handleGetTasks(args: any) {
  const filters: any = {};

  if (args.status) {
    validateStatus(args.status);
    filters.status = args.status;
  }

  if (args.priority) {
    validatePriority(args.priority);
    filters.priority = args.priority;
  }

  if (args.overdue !== undefined) {
    filters.overdue = args.overdue;
  }

  if (args.updated_after) {
    filters.updated_after = args.updated_after;
  }

  if (args.sort_by) {
    filters.sort_by = args.sort_by;
  }

  if (args.search) {
    filters.search = args.search;
  }

  if (args.include_archived !== undefined) {
    filters.include_archived = args.include_archived;
  }

  return getTasks(filters);
}

export async function handleAddTask(args: any) {
  if (!args.title) {
    throw new Error('Title is required');
  }

  const taskData: any = { title: args.title };

  if (args.description) {
    taskData.description = args.description;
  }

  if (args.priority) {
    validatePriority(args.priority);
    taskData.priority = args.priority;
  }

  if (args.due_date) {
    taskData.due_date = parseDate(args.due_date);
  }

  if (args.notes) {
    taskData.notes = args.notes;
  }

  return addTask(taskData);
}

export async function handleUpdateTaskStatus(args: any) {
  if (!args.task_id) {
    throw new Error('task_id is required');
  }

  if (!args.new_status) {
    throw new Error('new_status is required');
  }

  validateStatus(args.new_status);

  return updateTask(args.task_id, { status: args.new_status });
}

export async function handleUpdateTask(args: any) {
  if (!args.task_id) {
    throw new Error('task_id is required');
  }

  const updateData: any = {};

  if (args.status) {
    validateStatus(args.status);
    updateData.status = args.status;
  }

  if (args.priority) {
    validatePriority(args.priority);
    updateData.priority = args.priority;
  }

  if (args.description !== undefined) {
    updateData.description = args.description;
  }

  if (args.due_date) {
    updateData.due_date = parseDate(args.due_date);
  }

  if (args.notes !== undefined) {
    updateData.notes = args.notes;
  }

  return updateTask(args.task_id, updateData);
}
