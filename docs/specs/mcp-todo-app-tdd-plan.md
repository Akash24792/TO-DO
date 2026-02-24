# TDD Plan: Dockerized MCP To-Do Application

## Execution Instructions
Read this plan. Work on every item in order.
Mark each checkbox done as you complete it ([ ] → [x]).
Continue until all items are done.
If stuck after 3 attempts, mark ⚠️ and move to the next independent step.

## Context
- **Source**: `/Users/akashincubyte/Documents/personal/To Do/docs/specs/mcp-todo-app.md`
- **Feature**: Complete dockerized MCP To-Do application with CLI interface
- **Risk Level**: LOW
- **Architecture**: Simple/Functional (flat module separation)
- **Greenfield**: Yes (new project)

## Acceptance Criteria Summary
- 14 CLI command behaviors (add, list with filters, update, delete, get)
- 6 due date parsing formats
- 6 error handling scenarios
- 4 MCP server tools with JSON responses
- 7 Docker & persistence requirements
- 6 database schema requirements

**Total**: 43 acceptance criteria

---

## Codebase Analysis

### Project Structure (To Be Created)
```
/Users/akashincubyte/Documents/personal/To Do/
├── src/
│   ├── index.ts              # CLI entry point + argument parsing
│   ├── mcp-server.ts         # MCP server setup + tool registration
│   ├── db/
│   │   ├── connection.ts     # SQLite connection + schema setup
│   │   └── tasks.ts          # Task CRUD functions
│   ├── cli/
│   │   └── commands.ts       # CLI command handlers
│   └── utils/
│       ├── date-parser.ts    # Date parsing utilities
│       └── validation.ts     # Input validation
├── tests/                    # All test files
│   ├── db/
│   ├── utils/
│   ├── cli/
│   └── mcp/
├── Dockerfile
├── docker-compose.yml
├── package.json
├── tsconfig.json
└── vitest.config.ts
```

### Test Infrastructure
- **Framework**: Vitest (recommended for TypeScript + modern Node.js)
- **Test Location**: `tests/` directory mirroring `src/` structure
- **Naming Convention**: `*.test.ts`
- **Run Command**: `npm test`
- **Watch Mode**: `npm test -- --watch`
- **Coverage**: `npm test -- --coverage`

### Tech Stack
- TypeScript 5.x
- Node.js 20
- Vitest (testing framework)
- better-sqlite3 (SQLite driver)
- @modelcontextprotocol/sdk (MCP SDK)
- chrono-node (date parsing)
- minimist (CLI argument parsing)

---

## Phase 1: Project Setup & Database Foundation

### Setup Step 1: Initialize Project Infrastructure

- [ ] **Setup**: Create `package.json` with dependencies
  - Dependencies: `@modelcontextprotocol/sdk`, `better-sqlite3`, `chrono-node`, `minimist`
  - DevDependencies: `vitest`, `@types/node`, `@types/better-sqlite3`, `@types/minimist`, `typescript`
  - Scripts: `test`, `build`, `dev`

- [ ] **Setup**: Create `tsconfig.json` with proper TypeScript configuration
  - Target: ES2022
  - Module: CommonJS (for Node.js compatibility)
  - Include: `src/**/*`
  - OutDir: `dist`

- [ ] **Setup**: Create `vitest.config.ts`
  - Test environment: node
  - Include: `tests/**/*.test.ts`
  - Coverage provider: v8

- [ ] **Setup**: Create `.gitignore`
  - Ignore: `node_modules/`, `dist/`, `data/`, `coverage/`, `.env`

---

## Phase 2: Database Layer (Connection & Schema)

### Behavior 1: Database Connection Initialization

**Given** no database file exists
**When** connection is initialized
**Then** database file is created and schema is set up

- [ ] **RED**: Write failing test
  - Location: `tests/db/connection.test.ts`
  - Test name: `test('creates database file and initializes schema on first run')`
  - Setup: Create temp directory for test DB
  - Assert: DB file exists, tasks table exists with correct columns

- [ ] **RUN**: Confirm test FAILS with "Cannot find module" or similar

- [ ] **GREEN**: Implement minimum code
  - Location: `src/db/connection.ts`
  - Export `initDatabase()` function
  - Use better-sqlite3 to create connection
  - Execute CREATE TABLE IF NOT EXISTS with full schema from spec

- [ ] **RUN**: Confirm test PASSES

- [ ] **REFACTOR**: Extract schema SQL to constant if needed

- [ ] **COMMIT**: "feat: initialize SQLite database with tasks schema"

---

### Behavior 2: Database Connection Can Be Reused

**Given** database file already exists
**When** connection is initialized again
**Then** existing database is opened without errors

- [ ] **RED**: Write failing test
  - Location: `tests/db/connection.test.ts`
  - Test name: `test('opens existing database without recreating schema')`
  - Setup: Initialize DB once, close it, initialize again
  - Assert: No errors thrown, data from first init persists

- [ ] **RUN**: Confirm test FAILS

- [ ] **GREEN**: Update `initDatabase()`
  - Handle existing database gracefully
  - CREATE TABLE IF NOT EXISTS handles this naturally

- [ ] **RUN**: Confirm test PASSES

- [ ] **REFACTOR**: None needed

- [ ] **COMMIT**: "feat: reuse existing database connection"

---

## Phase 3: Database CRUD Operations

### Behavior 3: Create Task with Title Only

**Given** valid task title
**When** addTask is called with title only
**Then** task is created with default status and priority

- [ ] **RED**: Write failing test
  - Location: `tests/db/tasks.test.ts`
  - Test name: `test('creates task with title and defaults')`
  - Input: `{ title: "Test task" }`
  - Expected: Task object with id, title, status=NEEDS_ATTENTION, priority=Medium, timestamps

- [ ] **RUN**: Confirm test FAILS

- [ ] **GREEN**: Implement minimum code
  - Location: `src/db/tasks.ts`
  - Export `addTask(data: { title: string, ... })` function
  - INSERT INTO tasks with defaults
  - Return created task with generated id

- [ ] **RUN**: Confirm test PASSES

- [ ] **REFACTOR**: None needed yet

- [ ] **COMMIT**: "feat: add task creation with defaults"

---

### Behavior 4: Create Task with All Fields

**Given** task data with all optional fields
**When** addTask is called
**Then** task is created with provided values

- [ ] **RED**: Write failing test
  - Location: `tests/db/tasks.test.ts`
  - Test name: `test('creates task with all fields provided')`
  - Input: `{ title, description, status, priority, due_date }`
  - Expected: Task object with all provided values

- [ ] **RUN**: Confirm test FAILS

- [ ] **GREEN**: Update `addTask()` to accept optional fields
  - Handle description, status, priority, due_date parameters

- [ ] **RUN**: Confirm test PASSES

- [ ] **REFACTOR**: Consider TypeScript interface for Task type

- [ ] **COMMIT**: "feat: support all fields in task creation"

---

### Behavior 5: Get All Tasks

**Given** multiple tasks exist in database
**When** getTasks is called with no filters
**Then** all tasks are returned sorted by created_at descending

- [ ] **RED**: Write failing test
  - Location: `tests/db/tasks.test.ts`
  - Test name: `test('retrieves all tasks sorted by created_at descending')`
  - Setup: Create 3 tasks with different created_at times
  - Expected: Array of 3 tasks, newest first

- [ ] **RUN**: Confirm test FAILS

- [ ] **GREEN**: Implement minimum code
  - Location: `src/db/tasks.ts`
  - Export `getTasks(filters?)` function
  - SELECT * FROM tasks ORDER BY created_at DESC

- [ ] **RUN**: Confirm test PASSES

- [ ] **REFACTOR**: None needed

- [ ] **COMMIT**: "feat: retrieve all tasks sorted by creation date"

---

### Behavior 6: Filter Tasks by Status

**Given** tasks with different statuses
**When** getTasks is called with status filter
**Then** only matching tasks are returned

- [ ] **RED**: Write failing test
  - Location: `tests/db/tasks.test.ts`
  - Test name: `test('filters tasks by status')`
  - Setup: Create tasks with NEEDS_ATTENTION, IN_PROGRESS, DONE
  - Input: `{ status: 'IN_PROGRESS' }`
  - Expected: Only IN_PROGRESS tasks

- [ ] **RUN**: Confirm test FAILS

- [ ] **GREEN**: Update `getTasks()` to support status filter
  - Add WHERE clause when status provided

- [ ] **RUN**: Confirm test PASSES

- [ ] **REFACTOR**: Extract query building logic if becoming complex

- [ ] **COMMIT**: "feat: filter tasks by status"

---

### Behavior 7: Filter Tasks by Priority

**Given** tasks with different priorities
**When** getTasks is called with priority filter
**Then** only matching tasks are returned

- [ ] **RED**: Write failing test
  - Location: `tests/db/tasks.test.ts`
  - Test name: `test('filters tasks by priority')`
  - Setup: Create tasks with High, Medium, Low priorities
  - Input: `{ priority: 'High' }`
  - Expected: Only High priority tasks

- [ ] **RUN**: Confirm test FAILS

- [ ] **GREEN**: Update `getTasks()` to support priority filter
  - Add priority to WHERE clause

- [ ] **RUN**: Confirm test PASSES

- [ ] **REFACTOR**: None needed

- [ ] **COMMIT**: "feat: filter tasks by priority"

---

### Behavior 8: Filter Overdue Tasks

**Given** tasks with past and future due dates
**When** getTasks is called with overdue filter
**Then** only tasks with due_date before now are returned

- [ ] **RED**: Write failing test
  - Location: `tests/db/tasks.test.ts`
  - Test name: `test('filters overdue tasks')`
  - Setup: Create tasks with past due dates and future due dates
  - Input: `{ overdue: true }`
  - Expected: Only tasks with due_date < current time

- [ ] **RUN**: Confirm test FAILS

- [ ] **GREEN**: Update `getTasks()` to support overdue filter
  - Add WHERE due_date < datetime('now')

- [ ] **RUN**: Confirm test PASSES

- [ ] **REFACTOR**: Consider helper for date comparison

- [ ] **COMMIT**: "feat: filter overdue tasks"

---

### Behavior 9: Sort Tasks by Field

**Given** multiple tasks
**When** getTasks is called with sort_by parameter
**Then** tasks are sorted by specified field

- [ ] **RED**: Write failing test
  - Location: `tests/db/tasks.test.ts`
  - Test name: `test('sorts tasks by priority')`
  - Setup: Create tasks with different priorities
  - Input: `{ sort_by: 'priority' }`
  - Expected: Tasks ordered by priority (High, Medium, Low)

- [ ] **RUN**: Confirm test FAILS

- [ ] **GREEN**: Update `getTasks()` to support sort_by
  - Map sort_by to ORDER BY clause
  - Handle priority ordering (custom order: High, Medium, Low)

- [ ] **RUN**: Confirm test PASSES

- [ ] **REFACTOR**: Extract sort field mapping

- [ ] **COMMIT**: "feat: sort tasks by specified field"

---

### Behavior 10: Combine Filters and Sort

**Given** multiple tasks
**When** getTasks is called with multiple filters and sort
**Then** filters are AND-ed and results are sorted

- [ ] **RED**: Write failing test
  - Location: `tests/db/tasks.test.ts`
  - Test name: `test('combines status filter with sort')`
  - Setup: Create tasks with various status and priorities
  - Input: `{ status: 'IN_PROGRESS', sort_by: 'priority' }`
  - Expected: Only IN_PROGRESS tasks, sorted by priority

- [ ] **RUN**: Confirm test FAILS

- [ ] **GREEN**: Ensure filter logic ANDs conditions correctly
  - Query builder should combine WHERE clauses with AND

- [ ] **RUN**: Confirm test PASSES

- [ ] **REFACTOR**: Clean up query building logic

- [ ] **COMMIT**: "feat: combine multiple filters with sorting"

---

### Behavior 11: Get Single Task by ID

**Given** task exists with specific ID
**When** getTaskById is called
**Then** task object is returned

- [ ] **RED**: Write failing test
  - Location: `tests/db/tasks.test.ts`
  - Test name: `test('retrieves task by id')`
  - Setup: Create task, capture its id
  - Input: task id
  - Expected: Task object with matching id

- [ ] **RUN**: Confirm test FAILS

- [ ] **GREEN**: Implement minimum code
  - Location: `src/db/tasks.ts`
  - Export `getTaskById(id: number)` function
  - SELECT * FROM tasks WHERE id = ?

- [ ] **RUN**: Confirm test PASSES

- [ ] **REFACTOR**: None needed

- [ ] **COMMIT**: "feat: retrieve single task by id"

---

### Behavior 12: Update Task Status

**Given** task exists
**When** updateTask is called with status
**Then** task status is updated and updated_at is refreshed

- [ ] **RED**: Write failing test
  - Location: `tests/db/tasks.test.ts`
  - Test name: `test('updates task status and timestamp')`
  - Setup: Create task with NEEDS_ATTENTION
  - Input: `updateTask(id, { status: 'IN_PROGRESS' })`
  - Expected: Task has new status, updated_at is different from created_at

- [ ] **RUN**: Confirm test FAILS

- [ ] **GREEN**: Implement minimum code
  - Location: `src/db/tasks.ts`
  - Export `updateTask(id, updates)` function
  - UPDATE tasks SET ..., updated_at = datetime('now') WHERE id = ?
  - Return updated task

- [ ] **RUN**: Confirm test PASSES

- [ ] **REFACTOR**: None needed

- [ ] **COMMIT**: "feat: update task with timestamp refresh"

---

### Behavior 13: Update Multiple Task Fields

**Given** task exists
**When** updateTask is called with multiple fields
**Then** all provided fields are updated

- [ ] **RED**: Write failing test
  - Location: `tests/db/tasks.test.ts`
  - Test name: `test('updates multiple task fields')`
  - Input: `updateTask(id, { status: 'DONE', priority: 'Low', description: 'Updated' })`
  - Expected: All three fields updated

- [ ] **RUN**: Confirm test FAILS

- [ ] **GREEN**: Update `updateTask()` to handle multiple fields
  - Build SET clause dynamically based on provided fields

- [ ] **RUN**: Confirm test PASSES

- [ ] **REFACTOR**: Ensure only mutable fields can be updated

- [ ] **COMMIT**: "feat: update multiple task fields at once"

---

### Behavior 14: Delete Task

**Given** task exists
**When** deleteTask is called
**Then** task is removed from database

- [ ] **RED**: Write failing test
  - Location: `tests/db/tasks.test.ts`
  - Test name: `test('deletes task from database')`
  - Setup: Create task, capture id
  - Action: deleteTask(id)
  - Expected: getTaskById(id) returns null or undefined

- [ ] **RUN**: Confirm test FAILS

- [ ] **GREEN**: Implement minimum code
  - Location: `src/db/tasks.ts`
  - Export `deleteTask(id: number)` function
  - DELETE FROM tasks WHERE id = ?

- [ ] **RUN**: Confirm test PASSES

- [ ] **REFACTOR**: None needed

- [ ] **COMMIT**: "feat: delete task by id"

---

### Behavior 15: Return Null for Non-existent Task

**Given** task ID does not exist
**When** getTaskById is called
**Then** null is returned

- [ ] **RED**: Write failing test
  - Location: `tests/db/tasks.test.ts`
  - Test name: `test('returns null for non-existent task id')`
  - Input: 99999 (non-existent id)
  - Expected: null

- [ ] **RUN**: Confirm test FAILS

- [ ] **GREEN**: Update `getTaskById()` to return null when not found
  - Check if query result is undefined, return null

- [ ] **RUN**: Confirm test PASSES

- [ ] **REFACTOR**: None needed

- [ ] **COMMIT**: "feat: return null for non-existent task"

---

## Phase 4: Utility Functions

### Behavior 16: Parse ISO Date Format

**Given** ISO date string "2026-03-01"
**When** parseDate is called
**Then** returns ISO datetime string

- [ ] **RED**: Write failing test
  - Location: `tests/utils/date-parser.test.ts`
  - Test name: `test('parses ISO date format')`
  - Input: "2026-03-01"
  - Expected: Valid ISO datetime string starting with "2026-03-01"

- [ ] **RUN**: Confirm test FAILS

- [ ] **GREEN**: Implement minimum code
  - Location: `src/utils/date-parser.ts`
  - Export `parseDate(input: string): string | null`
  - Use chrono-node to parse date
  - Convert to ISO string

- [ ] **RUN**: Confirm test PASSES

- [ ] **REFACTOR**: None needed

- [ ] **COMMIT**: "feat: parse ISO date format"

---

### Behavior 17: Parse ISO Datetime Format

**Given** ISO datetime string "2026-03-01T14:30:00"
**When** parseDate is called
**Then** returns same ISO datetime string

- [ ] **RED**: Write failing test
  - Location: `tests/utils/date-parser.test.ts`
  - Test name: `test('parses ISO datetime format')`
  - Input: "2026-03-01T14:30:00"
  - Expected: "2026-03-01T14:30:00" (or with timezone)

- [ ] **RUN**: Confirm test FAILS

- [ ] **GREEN**: Update `parseDate()` to handle datetime
  - chrono-node should handle this naturally

- [ ] **RUN**: Confirm test PASSES

- [ ] **REFACTOR**: None needed

- [ ] **COMMIT**: "feat: parse ISO datetime format"

---

### Behavior 18: Parse Relative Dates (today, tomorrow)

**Given** relative date string "tomorrow"
**When** parseDate is called
**Then** returns ISO datetime string for tomorrow

- [ ] **RED**: Write failing test
  - Location: `tests/utils/date-parser.test.ts`
  - Test name: `test('parses relative dates like tomorrow')`
  - Input: "tomorrow"
  - Expected: ISO datetime for tomorrow (verify date is 1 day ahead)

- [ ] **RUN**: Confirm test FAILS

- [ ] **GREEN**: Update `parseDate()` to handle relative dates
  - chrono-node handles "today", "tomorrow" naturally

- [ ] **RUN**: Confirm test PASSES

- [ ] **REFACTOR**: None needed

- [ ] **COMMIT**: "feat: parse relative dates"

---

### Behavior 19: Parse Relative Weeks

**Given** relative week string "next monday"
**When** parseDate is called
**Then** returns ISO datetime string for next Monday

- [ ] **RED**: Write failing test
  - Location: `tests/utils/date-parser.test.ts`
  - Test name: `test('parses relative weeks like next monday')`
  - Input: "next monday"
  - Expected: ISO datetime for next Monday (verify day of week)

- [ ] **RUN**: Confirm test FAILS

- [ ] **GREEN**: Update `parseDate()` to handle relative weeks
  - chrono-node handles "next monday", "next week" naturally

- [ ] **RUN**: Confirm test PASSES

- [ ] **REFACTOR**: None needed

- [ ] **COMMIT**: "feat: parse relative week references"

---

### Behavior 20: Return Null for Invalid Date

**Given** unrecognizable date string "asdfgh"
**When** parseDate is called
**Then** returns null

- [ ] **RED**: Write failing test
  - Location: `tests/utils/date-parser.test.ts`
  - Test name: `test('returns null for unrecognizable date format')`
  - Input: "asdfgh"
  - Expected: null

- [ ] **RUN**: Confirm test FAILS

- [ ] **GREEN**: Update `parseDate()` to return null on parse failure
  - Check if chrono-node returns empty results

- [ ] **RUN**: Confirm test PASSES

- [ ] **REFACTOR**: None needed

- [ ] **COMMIT**: "feat: return null for invalid date strings"

---

### Behavior 21: Validate Status Enum

**Given** status string
**When** validateStatus is called
**Then** returns true for valid status, false otherwise

- [ ] **RED**: Write failing test
  - Location: `tests/utils/validation.test.ts`
  - Test name: `test('validates status enum values')`
  - Input: Valid statuses (NEEDS_ATTENTION, IN_PROGRESS, DONE) and invalid ("INVALID")
  - Expected: true for valid, false for invalid

- [ ] **RUN**: Confirm test FAILS

- [ ] **GREEN**: Implement minimum code
  - Location: `src/utils/validation.ts`
  - Export `validateStatus(status: string): boolean`
  - Check against allowed values

- [ ] **RUN**: Confirm test PASSES

- [ ] **REFACTOR**: Extract enum constants

- [ ] **COMMIT**: "feat: validate status enum"

---

### Behavior 22: Validate Priority Enum

**Given** priority string
**When** validatePriority is called
**Then** returns true for valid priority, false otherwise

- [ ] **RED**: Write failing test
  - Location: `tests/utils/validation.test.ts`
  - Test name: `test('validates priority enum values')`
  - Input: Valid priorities (High, Medium, Low) and invalid ("Urgent")
  - Expected: true for valid, false for invalid

- [ ] **RUN**: Confirm test FAILS

- [ ] **GREEN**: Implement minimum code
  - Location: `src/utils/validation.ts`
  - Export `validatePriority(priority: string): boolean`
  - Check against allowed values

- [ ] **RUN**: Confirm test PASSES

- [ ] **REFACTOR**: None needed

- [ ] **COMMIT**: "feat: validate priority enum"

---

## Phase 5: CLI Commands

### Behavior 23: CLI Add Command with Title Only

**Given** command "add 'Fix bug'"
**When** command handler is called
**Then** task is created with title and defaults

- [ ] **RED**: Write failing test
  - Location: `tests/cli/commands.test.ts`
  - Test name: `test('add command creates task with title')`
  - Input: `{ _: ['add', 'Fix bug'] }`
  - Expected: Task created, function returns success message

- [ ] **RUN**: Confirm test FAILS

- [ ] **GREEN**: Implement minimum code
  - Location: `src/cli/commands.ts`
  - Export `handleAdd(args)` function
  - Parse title from args
  - Call addTask() from db/tasks.ts
  - Return formatted message

- [ ] **RUN**: Confirm test PASSES

- [ ] **REFACTOR**: None needed

- [ ] **COMMIT**: "feat: CLI add command with title"

---

### Behavior 24: CLI Add Command with All Options

**Given** command with title, description, priority, due date
**When** command handler is called
**Then** task is created with all provided values

- [ ] **RED**: Write failing test
  - Location: `tests/cli/commands.test.ts`
  - Test name: `test('add command with all options')`
  - Input: `{ _: ['add', 'Fix bug'], description: 'Critical', priority: 'High', due: 'tomorrow' }`
  - Expected: Task created with all fields, including parsed due date

- [ ] **RUN**: Confirm test FAILS

- [ ] **GREEN**: Update `handleAdd()` to handle optional fields
  - Parse --description, --priority, --due flags
  - Call parseDate() for due date
  - Validate priority if provided

- [ ] **RUN**: Confirm test PASSES

- [ ] **REFACTOR**: Extract argument parsing logic

- [ ] **COMMIT**: "feat: CLI add command with all options"

---

### Behavior 25: CLI List Command Shows All Tasks

**Given** multiple tasks exist
**When** list command is called with no filters
**Then** all tasks are displayed in table format

- [ ] **RED**: Write failing test
  - Location: `tests/cli/commands.test.ts`
  - Test name: `test('list command shows all tasks')`
  - Setup: Create 3 tasks
  - Input: `{ _: ['list'] }`
  - Expected: Formatted output with 3 tasks (ID, title, status, priority, due date)

- [ ] **RUN**: Confirm test FAILS

- [ ] **GREEN**: Implement minimum code
  - Location: `src/cli/commands.ts`
  - Export `handleList(args)` function
  - Call getTasks() with no filters
  - Format output as table or list

- [ ] **RUN**: Confirm test PASSES

- [ ] **REFACTOR**: Extract formatting logic

- [ ] **COMMIT**: "feat: CLI list command"

---

### Behavior 26: CLI List Command with Filters

**Given** tasks with different statuses
**When** list command is called with status filter
**Then** only matching tasks are displayed

- [ ] **RED**: Write failing test
  - Location: `tests/cli/commands.test.ts`
  - Test name: `test('list command filters by status')`
  - Setup: Create tasks with NEEDS_ATTENTION and IN_PROGRESS
  - Input: `{ _: ['list'], status: 'IN_PROGRESS' }`
  - Expected: Only IN_PROGRESS tasks in output

- [ ] **RUN**: Confirm test FAILS

- [ ] **GREEN**: Update `handleList()` to parse filter flags
  - Extract --status, --priority, --overdue, --sort-by
  - Pass to getTasks()

- [ ] **RUN**: Confirm test PASSES

- [ ] **REFACTOR**: None needed

- [ ] **COMMIT**: "feat: CLI list command with filters"

---

### Behavior 27: CLI Update Command

**Given** task exists
**When** update command is called with status or priority
**Then** task is updated

- [ ] **RED**: Write failing test
  - Location: `tests/cli/commands.test.ts`
  - Test name: `test('update command changes task status')`
  - Setup: Create task
  - Input: `{ _: ['update', taskId], status: 'DONE' }`
  - Expected: Task updated, success message returned

- [ ] **RUN**: Confirm test FAILS

- [ ] **GREEN**: Implement minimum code
  - Location: `src/cli/commands.ts`
  - Export `handleUpdate(args)` function
  - Parse task_id from args._[1]
  - Parse --status and --priority flags
  - Call updateTask()

- [ ] **RUN**: Confirm test PASSES

- [ ] **REFACTOR**: Add validation for status/priority

- [ ] **COMMIT**: "feat: CLI update command"

---

### Behavior 28: CLI Delete Command with Confirmation

**Given** task exists
**When** delete command is called and user confirms
**Then** task is deleted

- [ ] **RED**: Write failing test
  - Location: `tests/cli/commands.test.ts`
  - Test name: `test('delete command removes task after confirmation')`
  - Setup: Create task, mock user input 'y'
  - Input: `{ _: ['delete', taskId] }`
  - Expected: Confirmation prompt shown, task deleted

- [ ] **RUN**: Confirm test FAILS

- [ ] **GREEN**: Implement minimum code
  - Location: `src/cli/commands.ts`
  - Export `handleDelete(args, confirmFn?)` function
  - Show confirmation prompt
  - Call deleteTask() if confirmed
  - Accept confirmation function as parameter for testing

- [ ] **RUN**: Confirm test PASSES

- [ ] **REFACTOR**: None needed

- [ ] **COMMIT**: "feat: CLI delete command with confirmation"

---

### Behavior 29: CLI Delete Command Cancellation

**Given** task exists
**When** delete command is called and user cancels
**Then** task is not deleted

- [ ] **RED**: Write failing test
  - Location: `tests/cli/commands.test.ts`
  - Test name: `test('delete command cancels when user declines')`
  - Setup: Create task, mock user input 'n'
  - Expected: Task still exists, cancellation message shown

- [ ] **RUN**: Confirm test FAILS

- [ ] **GREEN**: Update `handleDelete()` to handle 'n' response
  - Return early without calling deleteTask()

- [ ] **RUN**: Confirm test PASSES

- [ ] **REFACTOR**: None needed

- [ ] **COMMIT**: "feat: CLI delete cancellation"

---

### Behavior 30: CLI Get Command

**Given** task exists
**When** get command is called with task ID
**Then** full task details are displayed

- [ ] **RED**: Write failing test
  - Location: `tests/cli/commands.test.ts`
  - Test name: `test('get command shows full task details')`
  - Setup: Create task with all fields
  - Input: `{ _: ['get', taskId] }`
  - Expected: Formatted output with all fields (title, description, status, priority, dates)

- [ ] **RUN**: Confirm test FAILS

- [ ] **GREEN**: Implement minimum code
  - Location: `src/cli/commands.ts`
  - Export `handleGet(args)` function
  - Call getTaskById()
  - Format detailed output

- [ ] **RUN**: Confirm test PASSES

- [ ] **REFACTOR**: Extract detail formatting

- [ ] **COMMIT**: "feat: CLI get command"

---

## Phase 6: CLI Error Handling

### Behavior 31: Error for Missing Title

**Given** add command without title
**When** command is executed
**Then** error message "Title is required" is shown

- [ ] **RED**: Write failing test
  - Location: `tests/cli/commands.test.ts`
  - Test name: `test('add command requires title')`
  - Input: `{ _: ['add'] }`
  - Expected: Error message, non-zero exit code

- [ ] **RUN**: Confirm test FAILS

- [ ] **GREEN**: Update `handleAdd()` to validate title
  - Check if title exists
  - Throw or return error if missing

- [ ] **RUN**: Confirm test PASSES

- [ ] **REFACTOR**: None needed

- [ ] **COMMIT**: "feat: validate title required for add command"

---

### Behavior 32: Error for Non-existent Task ID

**Given** task ID does not exist
**When** get/update/delete command is called
**Then** error message "Task ID X not found" is shown

- [ ] **RED**: Write failing test
  - Location: `tests/cli/commands.test.ts`
  - Test name: `test('get command shows error for non-existent task')`
  - Input: `{ _: ['get', 99999] }`
  - Expected: "Task ID 99999 not found" error

- [ ] **RUN**: Confirm test FAILS

- [ ] **GREEN**: Update `handleGet()` to check if task exists
  - If getTaskById() returns null, show error

- [ ] **RUN**: Confirm test PASSES

- [ ] **REFACTOR**: Create shared error handler for task not found

- [ ] **COMMIT**: "feat: error handling for non-existent task"

---

### Behavior 33: Error for Invalid Status

**Given** invalid status value
**When** add or update command uses it
**Then** error message shows valid status options

- [ ] **RED**: Write failing test
  - Location: `tests/cli/commands.test.ts`
  - Test name: `test('update command validates status')`
  - Input: `{ _: ['update', taskId], status: 'INVALID' }`
  - Expected: "Invalid status. Must be one of: NEEDS_ATTENTION, IN_PROGRESS, DONE"

- [ ] **RUN**: Confirm test FAILS

- [ ] **GREEN**: Update `handleUpdate()` to validate status
  - Call validateStatus()
  - Show error with valid options

- [ ] **RUN**: Confirm test PASSES

- [ ] **REFACTOR**: None needed

- [ ] **COMMIT**: "feat: validate status in CLI commands"

---

### Behavior 34: Error for Invalid Priority

**Given** invalid priority value
**When** add or update command uses it
**Then** error message shows valid priority options

- [ ] **RED**: Write failing test
  - Location: `tests/cli/commands.test.ts`
  - Test name: `test('add command validates priority')`
  - Input: `{ _: ['add', 'Task'], priority: 'Urgent' }`
  - Expected: "Invalid priority. Must be one of: High, Medium, Low"

- [ ] **RUN**: Confirm test FAILS

- [ ] **GREEN**: Update `handleAdd()` to validate priority
  - Call validatePriority()
  - Show error with valid options

- [ ] **RUN**: Confirm test PASSES

- [ ] **REFACTOR**: None needed

- [ ] **COMMIT**: "feat: validate priority in CLI commands"

---

### Behavior 35: Error for Invalid Date Format

**Given** unrecognizable date string
**When** add or update command uses it for due date
**Then** error message explains date format

- [ ] **RED**: Write failing test
  - Location: `tests/cli/commands.test.ts`
  - Test name: `test('add command shows error for invalid date')`
  - Input: `{ _: ['add', 'Task'], due: 'asdfgh' }`
  - Expected: Error message about unrecognizable date format

- [ ] **RUN**: Confirm test FAILS

- [ ] **GREEN**: Update `handleAdd()` to check parseDate() result
  - If parseDate() returns null, show error

- [ ] **RUN**: Confirm test PASSES

- [ ] **REFACTOR**: None needed

- [ ] **COMMIT**: "feat: validate date format in CLI commands"

---

### Behavior 36: Empty List Shows "No tasks found"

**Given** no tasks exist or filters match nothing
**When** list command is executed
**Then** "No tasks found" message is displayed

- [ ] **RED**: Write failing test
  - Location: `tests/cli/commands.test.ts`
  - Test name: `test('list command shows message when no tasks found')`
  - Setup: Empty database or filter that matches nothing
  - Expected: "No tasks found" message

- [ ] **RUN**: Confirm test FAILS

- [ ] **GREEN**: Update `handleList()` to check result length
  - If getTasks() returns empty array, show message

- [ ] **RUN**: Confirm test PASSES

- [ ] **REFACTOR**: None needed

- [ ] **COMMIT**: "feat: show message when no tasks found"

---

## Phase 7: CLI Entry Point

### Behavior 37: Route Commands to Handlers

**Given** CLI arguments
**When** main entry point is called
**Then** correct command handler is invoked

- [ ] **RED**: Write failing test
  - Location: `tests/index.test.ts`
  - Test name: `test('routes add command to handleAdd')`
  - Input: `['add', 'Test task']`
  - Expected: handleAdd is called with parsed arguments

- [ ] **RUN**: Confirm test FAILS

- [ ] **GREEN**: Implement minimum code
  - Location: `src/index.ts`
  - Parse arguments with minimist
  - Route to command handlers based on first argument
  - Handle add, list, update, delete, get commands

- [ ] **RUN**: Confirm test PASSES

- [ ] **REFACTOR**: Extract command routing logic

- [ ] **COMMIT**: "feat: CLI entry point with command routing"

---

### Behavior 38: Exit with Non-zero Code on Error

**Given** any error occurs
**When** command is executed
**Then** process exits with code 1

- [ ] **RED**: Write failing test
  - Location: `tests/index.test.ts`
  - Test name: `test('exits with code 1 on error')`
  - Input: Command that causes error
  - Expected: process.exit(1) called (mock it)

- [ ] **RUN**: Confirm test FAILS

- [ ] **GREEN**: Update `src/index.ts` to catch errors
  - Wrap command execution in try-catch
  - Call process.exit(1) on error

- [ ] **RUN**: Confirm test PASSES

- [ ] **REFACTOR**: None needed

- [ ] **COMMIT**: "feat: exit with error code on failure"

---

## Phase 8: MCP Server Tools

### Behavior 39: MCP Tool - get_tasks

**Given** MCP server receives get_tasks call
**When** filters are provided
**Then** JSON response with filtered tasks is returned

- [ ] **RED**: Write failing test
  - Location: `tests/mcp/mcp-server.test.ts`
  - Test name: `test('get_tasks tool returns filtered tasks')`
  - Setup: Create tasks in DB
  - Input: `{ status: 'IN_PROGRESS' }`
  - Expected: JSON array with matching tasks

- [ ] **RUN**: Confirm test FAILS

- [ ] **GREEN**: Implement minimum code
  - Location: `src/mcp-server.ts`
  - Register `get_tasks` tool with MCP SDK
  - Tool handler calls getTasks() from db/tasks.ts
  - Return JSON response

- [ ] **RUN**: Confirm test PASSES

- [ ] **REFACTOR**: None needed

- [ ] **COMMIT**: "feat: MCP get_tasks tool"

---

### Behavior 40: MCP Tool - add_task

**Given** MCP server receives add_task call
**When** title and optional fields provided
**Then** task is created and returned as JSON

- [ ] **RED**: Write failing test
  - Location: `tests/mcp/mcp-server.test.ts`
  - Test name: `test('add_task tool creates task')`
  - Input: `{ title: 'New task', priority: 'High' }`
  - Expected: JSON object with created task (including id)

- [ ] **RUN**: Confirm test FAILS

- [ ] **GREEN**: Implement minimum code
  - Register `add_task` tool with MCP SDK
  - Tool handler calls addTask()
  - Return created task as JSON

- [ ] **RUN**: Confirm test PASSES

- [ ] **REFACTOR**: None needed

- [ ] **COMMIT**: "feat: MCP add_task tool"

---

### Behavior 41: MCP Tool - update_task_status

**Given** MCP server receives update_task_status call
**When** task_id and new_status provided
**Then** task status is updated and returned as JSON

- [ ] **RED**: Write failing test
  - Location: `tests/mcp/mcp-server.test.ts`
  - Test name: `test('update_task_status tool updates status')`
  - Setup: Create task
  - Input: `{ task_id: id, new_status: 'DONE' }`
  - Expected: JSON object with updated task

- [ ] **RUN**: Confirm test FAILS

- [ ] **GREEN**: Implement minimum code
  - Register `update_task_status` tool
  - Tool handler calls updateTask() with status only
  - Return updated task as JSON

- [ ] **RUN**: Confirm test PASSES

- [ ] **REFACTOR**: None needed

- [ ] **COMMIT**: "feat: MCP update_task_status tool"

---

### Behavior 42: MCP Tool - update_task

**Given** MCP server receives update_task call
**When** task_id and any mutable fields provided
**Then** task is updated and returned as JSON

- [ ] **RED**: Write failing test
  - Location: `tests/mcp/mcp-server.test.ts`
  - Test name: `test('update_task tool updates multiple fields')`
  - Setup: Create task
  - Input: `{ task_id: id, status: 'DONE', priority: 'Low' }`
  - Expected: JSON object with both fields updated

- [ ] **RUN**: Confirm test FAILS

- [ ] **GREEN**: Implement minimum code
  - Register `update_task` tool
  - Tool handler calls updateTask() with provided fields
  - Return updated task as JSON

- [ ] **RUN**: Confirm test PASSES

- [ ] **REFACTOR**: None needed

- [ ] **COMMIT**: "feat: MCP update_task tool"

---

### Behavior 43: MCP Tool Error Handling

**Given** MCP tool receives invalid input
**When** tool is called
**Then** error object is returned in JSON format

- [ ] **RED**: Write failing test
  - Location: `tests/mcp/mcp-server.test.ts`
  - Test name: `test('MCP tools return error objects for invalid input')`
  - Input: `add_task` with empty title
  - Expected: JSON error object with error message

- [ ] **RUN**: Confirm test FAILS

- [ ] **GREEN**: Update MCP tool handlers to catch errors
  - Wrap in try-catch
  - Return error objects with { error: "message" }

- [ ] **RUN**: Confirm test PASSES

- [ ] **REFACTOR**: Create shared error response formatter

- [ ] **COMMIT**: "feat: MCP tool error handling"

---

### Behavior 44: MCP Server Starts on Stdio

**Given** MCP server is initialized
**When** server starts
**Then** listens on stdio for MCP protocol messages

- [ ] **RED**: Write failing test
  - Location: `tests/mcp/mcp-server.test.ts`
  - Test name: `test('MCP server initializes on stdio')`
  - Expected: Server instance created with stdio transport

- [ ] **RUN**: Confirm test FAILS

- [ ] **GREEN**: Update `src/mcp-server.ts`
  - Initialize MCP server with stdio transport
  - Register all tools
  - Export start function

- [ ] **RUN**: Confirm test PASSES

- [ ] **REFACTOR**: None needed

- [ ] **COMMIT**: "feat: MCP server stdio transport"

---

## Phase 9: Docker Setup

### Behavior 45: Create Dockerfile

- [ ] **SETUP**: Create `Dockerfile` in project root
  - Base image: `FROM node:20`
  - Set WORKDIR to `/app`
  - Copy package files and install dependencies
  - Copy source and build TypeScript
  - Create `/app/data` directory
  - CMD: `["node", "dist/index.js"]`

- [ ] **COMMIT**: "feat: add Dockerfile"

---

### Behavior 46: Create docker-compose.yml

- [ ] **SETUP**: Create `docker-compose.yml` in project root
  - Service name: `mcp-todo`
  - Build from current directory
  - Volume mount: `./data:/app/data`
  - stdin_open: true
  - tty: true

- [ ] **COMMIT**: "feat: add docker-compose configuration"

---

### Behavior 47: Test Docker Build

- [ ] **MANUAL TEST**: Build Docker image
  - Command: `docker-compose build`
  - Expected: Image builds successfully without errors

- [ ] **MANUAL TEST**: Run container
  - Command: `docker-compose run mcp-todo add "Test task"`
  - Expected: Task created, visible in ./data/todo.db

- [ ] **MANUAL TEST**: Verify persistence
  - Create task in container
  - Stop container
  - Start new container
  - List tasks
  - Expected: Previously created task still exists

---

## Phase 10: Integration Testing

### Behavior 48: End-to-End CLI Workflow

**Given** fresh database
**When** executing full CLI workflow
**Then** all commands work together correctly

- [ ] **RED**: Write failing integration test
  - Location: `tests/integration/cli-workflow.test.ts`
  - Test name: `test('complete CLI workflow')`
  - Steps:
    1. Add task
    2. List tasks (verify appears)
    3. Update task status
    4. Get task (verify updated)
    5. Delete task (with confirmation)
    6. List tasks (verify gone)
  - Expected: All operations succeed

- [ ] **RUN**: Confirm test FAILS

- [ ] **GREEN**: Ensure all pieces work together
  - May already pass if individual tests pass

- [ ] **RUN**: Confirm test PASSES

- [ ] **REFACTOR**: None needed

- [ ] **COMMIT**: "test: add end-to-end CLI workflow test"

---

### Behavior 49: End-to-End MCP Workflow

**Given** fresh database
**When** executing MCP tools sequence
**Then** all tools work together correctly

- [ ] **RED**: Write failing integration test
  - Location: `tests/integration/mcp-workflow.test.ts`
  - Test name: `test('complete MCP workflow')`
  - Steps:
    1. add_task
    2. get_tasks (verify appears)
    3. update_task_status
    4. get_tasks (verify updated)
    5. update_task (multiple fields)
  - Expected: All tools return valid JSON

- [ ] **RUN**: Confirm test FAILS

- [ ] **GREEN**: Ensure MCP tools integrate correctly
  - May already pass

- [ ] **RUN**: Confirm test PASSES

- [ ] **REFACTOR**: None needed

- [ ] **COMMIT**: "test: add end-to-end MCP workflow test"

---

## Edge Cases (LOW Risk)

Since risk level is LOW, we focus on critical edge cases only.

### Edge Case 1: Empty Database Queries

- [ ] **RED**: Test - getTasks on empty database
  - Input: No tasks exist
  - Expected: Empty array (not null or error)

- [ ] **GREEN → REFACTOR**

- [ ] **COMMIT**: "test: handle empty database gracefully"

---

### Edge Case 2: Concurrent Task Operations

- [ ] **RED**: Test - Multiple updates to same task
  - Setup: Create task
  - Action: Update multiple times quickly
  - Expected: All updates succeed, updated_at reflects last update

- [ ] **GREEN → REFACTOR**

- [ ] **COMMIT**: "test: handle concurrent updates"

---

### Edge Case 3: Invalid Task ID Types

- [ ] **RED**: Test - Non-numeric task ID
  - Input: `{ _: ['get', 'abc'] }`
  - Expected: Clear error message

- [ ] **GREEN → REFACTOR**

- [ ] **COMMIT**: "test: validate task ID type"

---

### Edge Case 4: Very Long Task Titles

- [ ] **RED**: Test - Task title with 1000 characters
  - Input: Very long title string
  - Expected: Task created successfully, retrieved correctly

- [ ] **GREEN → REFACTOR**

- [ ] **COMMIT**: "test: handle long task titles"

---

### Edge Case 5: Special Characters in Input

- [ ] **RED**: Test - Task title with quotes, newlines, special chars
  - Input: `title: "Task with \"quotes\" and\nnewlines"`
  - Expected: Stored and retrieved correctly

- [ ] **GREEN → REFACTOR**

- [ ] **COMMIT**: "test: handle special characters in input"

---

## Final Check

- [ ] **Run full test suite**: `npm test`
  - All tests pass ✅

- [ ] **Check test coverage**: `npm test -- --coverage`
  - Aim for >80% coverage on core logic

- [ ] **Review test names**: Read test output
  - All test names clearly describe behaviors ✅

- [ ] **Review implementation**: Code review
  - No dead code ✅
  - Functions follow SRP ✅
  - Clear naming ✅

- [ ] **Manual Docker test**: Build and run
  - `docker-compose build` succeeds ✅
  - `docker-compose run mcp-todo add "Test"` works ✅
  - Data persists across restarts ✅

- [ ] **Update README**: Create basic usage documentation
  - Installation steps
  - CLI examples
  - MCP configuration for Claude Code

---

## Test Summary

| Category | # Tests | Status |
|----------|---------|--------|
| Database Layer | 13 | [ ] |
| Utility Functions | 7 | [ ] |
| CLI Commands | 14 | [ ] |
| CLI Error Handling | 6 | [ ] |
| CLI Entry Point | 2 | [ ] |
| MCP Server Tools | 6 | [ ] |
| Integration Tests | 2 | [ ] |
| Edge Cases | 5 | [ ] |
| **Total** | **55** | [ ] |

---

## Notes for Executor

- Each test should be atomic - test one behavior
- Keep implementations minimal - only what the test demands
- Refactor freely once tests are green
- Mock file system operations in tests (use temp directories)
- Mock process.exit in CLI tests
- Use in-memory SQLite for faster tests (`:memory:` or temp file)
- For MCP tests, you may need to mock the SDK transport layer
- Run `npm test -- --watch` for continuous feedback during development

---

## Teaching Moments

**Why test-first for this feature?**
Even though it's a "simple" to-do app, it has 43 acceptance criteria across 5 distinct layers (DB, utils, CLI, MCP, Docker). Writing tests first ensures we don't forget any requirement and provides clear targets for each implementation step.

**Why this order?**
Bottom-up: Database → Utils → CLI → MCP → Docker. Each layer depends on the previous, so tests naturally build on stable foundations.

**When would we need more edge cases?**
If this were MODERATE or HIGH risk, we'd add:
- MODERATE: SQL injection tests, malformed JSON in MCP, timeout handling
- HIGH: Concurrent access stress tests, data corruption scenarios, security fuzzing

For LOW risk, we focus on happy paths + critical error cases that users will likely hit.

**Simple doesn't mean fragile.**

---

[X] Reviewed
This flat architecture is perfect for a single-user, local CLI tool. The tests we write protect against regressions just as well as tests for a layered architecture would.
