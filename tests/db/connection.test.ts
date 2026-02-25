import { describe, test, expect, beforeEach, afterEach } from 'vitest';
import { existsSync, mkdirSync, rmSync } from 'fs';
import { join } from 'path';
import { initDatabase, getDatabase, closeDatabase } from '../../src/db/connection';

describe('Database Connection', () => {
  const testDataDir = join(__dirname, '../../test-data');
  const testDbPath = join(testDataDir, 'test-todo.db');

  beforeEach(() => {
    // Ensure clean state before each test
    closeDatabase();
    if (!existsSync(testDataDir)) {
      mkdirSync(testDataDir, { recursive: true });
    }
    // Remove old database file if it exists
    if (existsSync(testDbPath)) {
      rmSync(testDbPath);
    }
  });

  afterEach(() => {
    // Close database connection
    closeDatabase();
  });

  test('creates database file and initializes schema on first run', () => {
    // Given: no database file exists
    expect(existsSync(testDbPath)).toBe(false);

    // When: connection is initialized
    const db = initDatabase(testDbPath);

    // Then: database file is created
    expect(existsSync(testDbPath)).toBe(true);

    // And: tasks table exists with correct columns
    const tableInfo = db.prepare("PRAGMA table_info(tasks)").all() as Array<{
      name: string;
      type: string;
      notnull: number;
      dflt_value: string | null;
    }>;

    const columnNames = tableInfo.map(col => col.name);
    expect(columnNames).toContain('id');
    expect(columnNames).toContain('title');
    expect(columnNames).toContain('description');
    expect(columnNames).toContain('status');
    expect(columnNames).toContain('priority');
    expect(columnNames).toContain('due_date');
    expect(columnNames).toContain('created_at');
    expect(columnNames).toContain('updated_at');
  });

  test('opens existing database without recreating schema', () => {
    // Given: database file already exists
    const db1 = initDatabase(testDbPath);

    // Insert a test task
    db1.prepare(`
      INSERT INTO tasks (title, status, priority)
      VALUES (?, ?, ?)
    `).run('Test task', 'NEEDS_ATTENTION', 'Medium');

    const tasksBefore = db1.prepare('SELECT * FROM tasks').all();
    expect(tasksBefore).toHaveLength(1);

    // Close the connection
    db1.close();

    // When: connection is initialized again
    const db2 = initDatabase(testDbPath);

    // Then: existing database is opened without errors
    const tasksAfter = db2.prepare('SELECT * FROM tasks').all();
    expect(tasksAfter).toHaveLength(1);
    expect(tasksAfter[0]).toMatchObject({
      title: 'Test task',
      status: 'NEEDS_ATTENTION',
      priority: 'Medium'
    });

    db2.close();
  });

  test('creates tasks table with archived column', () => {
    // Given: fresh database
    // When: initDatabase() is called
    const db = initDatabase(testDbPath);

    // Then: tasks table has archived column (INTEGER, defaults to 0)
    const tableInfo = db.prepare("PRAGMA table_info(tasks)").all() as Array<{
      name: string;
      type: string;
      notnull: number;
      dflt_value: string | null;
    }>;

    const archivedColumn = tableInfo.find(col => col.name === 'archived');
    expect(archivedColumn).toBeDefined();
    expect(archivedColumn?.type).toBe('INTEGER');
    expect(archivedColumn?.dflt_value).toBe('0');
  });

  test('creates tasks table with notes column', () => {
    // Given: fresh database
    // When: initDatabase() is called
    const db = initDatabase(testDbPath);

    // Then: tasks table has notes column (TEXT, nullable)
    const tableInfo = db.prepare("PRAGMA table_info(tasks)").all() as Array<{
      name: string;
      type: string;
      notnull: number;
      dflt_value: string | null;
    }>;

    const notesColumn = tableInfo.find(col => col.name === 'notes');
    expect(notesColumn).toBeDefined();
    expect(notesColumn?.type).toBe('TEXT');
    expect(notesColumn?.notnull).toBe(0); // nullable
  });
});
