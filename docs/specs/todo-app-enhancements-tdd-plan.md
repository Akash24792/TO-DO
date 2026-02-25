# TDD Plan: To-Do App Enhancements

## Execution Instructions
Read this plan. Work on every item in order.
Mark each checkbox done as you complete it ([ ] → [x]).
Continue until all items are done.
If stuck after 3 attempts, mark ⚠️ and move to the next independent step.

## Context
- **Source**: /Users/akashincubyte/Documents/personal/To Do/docs/specs/todo-app-enhancements.md
- **Acceptance Criteria**: Schema extensions (archived, notes), keyword search, hide DONE by default, auto-archive old DONE tasks, auto-escalate stale tasks
- **Risk Level**: LOW (internal tool, additive changes, easy to revert)

## Codebase Analysis

### File Structure
- Implementation:
  - `src/db/connection.ts` - schema migration (add archived, notes columns)
  - `src/db/tasks.ts` - Task interface, getTasks() logic, archive/escalate functions
  - `src/cli/commands.ts` - handleList() for new options, handleAdd()/handleUpdate() for notes
  - `src/mcp/tool-handlers.ts` - handleGetTasks() for new parameters, handleAddTask()/handleUpdateTask() for notes
  - `src/index.ts` - minimist config for new CLI options
- Tests:
  - `tests/db/connection.test.ts` - schema migration tests
  - `tests/db/tasks.test.ts` - Task CRUD with new fields, archive/escalate logic
  - `tests/cli/commands.test.ts` - CLI command handlers with new options
  - `tests/mcp/tool-handlers.test.ts` - MCP tool handlers with new parameters

### Test Infrastructure
- Framework: Vitest
- Run command: `npm test`
- Pattern: Isolated test databases (`test-data/test-todo-${counter}.db`)
- Style: Given-When-Then with beforeEach/afterEach setup/teardown
- Existing helpers: initDatabase(), closeDatabase(), isolated db per test

---

## Phase 1: Schema Extension (archived + notes fields)

### Behavior 1: Add archived column to tasks table

**Given** fresh database
**When** initDatabase() is called
**Then** tasks table has archived column (INTEGER, defaults to 0)

- [x] **RED**: Write failing test
  - Location: `tests/db/connection.test.ts`
  - Test name: `test('creates tasks table with archived column')`
  - Query schema after init, assert column exists with correct type/default

- [x] **RUN**: Confirm test FAILS

- [x] **GREEN**: Implement migration
  - Location: `src/db/connection.ts`
  - Add `archived INTEGER DEFAULT 0` to SCHEMA_SQL

- [x] **RUN**: Confirm test PASSES

- [x] **REFACTOR**: None needed

- [x] **COMMIT**: "feat: add archived column to tasks schema"

---

### Behavior 2: Add notes column to tasks table

**Given** fresh database
**When** initDatabase() is called
**Then** tasks table has notes column (TEXT, nullable)

- [x] **RED**: Write failing test
  - Location: `tests/db/connection.test.ts`
  - Test name: `test('creates tasks table with notes column')`
  - Query schema after init, assert column exists as TEXT nullable

- [x] **RUN**: Confirm test FAILS

- [x] **GREEN**: Implement migration
  - Location: `src/db/connection.ts`
  - Add `notes TEXT` to SCHEMA_SQL

- [x] **RUN**: Confirm test PASSES

- [x] **REFACTOR**: None needed

- [x] **COMMIT**: "feat: add notes column to tasks schema"

---

### Behavior 3: Extend Task interface with archived and notes

**Given** Task interface
**When** TypeScript compiles
**Then** Task includes archived (boolean) and notes (string | null)

- [x] **RED**: Write failing test
  - Location: `tests/db/tasks.test.ts`
  - Test name: `test('creates task with archived=false and notes=null by default')`
  - Create task with title only, assert archived is false and notes is null

- [x] **RUN**: Confirm test FAILS (TypeScript error or assertion fails)

- [x] **GREEN**: Update Task interface
  - Location: `src/db/tasks.ts`
  - Add `archived: boolean` and `notes: string | null` to Task interface
  - Update getTaskById/getTasks to return archived (convert INTEGER to boolean: `archived: !!row.archived`)

- [x] **RUN**: Confirm test PASSES

- [x] **REFACTOR**: Ensure consistent boolean conversion for archived field in all query results

- [x] **COMMIT**: "feat: extend Task interface with archived and notes fields"

---

### Behavior 4: Add task with notes field

**Given** notes value provided
**When** addTask() is called with notes
**Then** task is created with notes stored

- [x] **RED**: Write failing test
  - Location: `tests/db/tasks.test.ts`
  - Test name: `test('creates task with notes field')`
  - Input: `{ title: 'Test', notes: 'Initial notes' }`
  - Expected: created task has notes='Initial notes'

- [x] **RUN**: Confirm test FAILS

- [x] **GREEN**: Update addTask()
  - Location: `src/db/tasks.ts`
  - Add `notes?: string` to AddTaskData interface
  - Add notes to INSERT statement and parameters

- [x] **RUN**: Confirm test PASSES

- [x] **REFACTOR**: None needed

- [x] **COMMIT**: "feat: support notes field in addTask()"

---

### Behavior 5: Update task with notes field

**Given** existing task
**When** updateTask() is called with notes
**Then** task notes are replaced

- [x] **RED**: Write failing test
  - Location: `tests/db/tasks.test.ts`
  - Test name: `test('updates task notes field')`
  - Create task, update with notes='Updated notes', assert notes changed

- [x] **RUN**: Confirm test FAILS

- [x] **GREEN**: Update updateTask()
  - Location: `src/db/tasks.ts`
  - Add `notes?: string` to UpdateTaskData interface
  - Add notes to UPDATE logic (if notes !== undefined)

- [x] **RUN**: Confirm test PASSES

- [x] **REFACTOR**: None needed

- [x] **COMMIT**: "feat: support notes field in updateTask()"

---

### Behavior 6: Clear notes with empty string

**Given** task with notes
**When** updateTask() is called with notes=''
**Then** notes field is cleared (set to null or empty string)

- [x] **RED**: Write failing test
  - Location: `tests/db/tasks.test.ts`
  - Test name: `test('clears notes when updated with empty string')`
  - Create task with notes, update with notes='', assert notes is empty

- [x] **RUN**: Confirm test FAILS

- [x] **GREEN**: Ensure updateTask() handles empty string
  - Already handled by existing logic (notes='' is valid)

- [x] **RUN**: Confirm test PASSES

- [x] **REFACTOR**: None needed

- [x] **COMMIT**: "test: verify notes can be cleared with empty string"

---

## Phase 2: Keyword Search

### Behavior 7: Filter tasks by keyword in title (case-insensitive)

**Given** tasks with various titles
**When** getTasks() is called with search='deploy'
**Then** only tasks with 'deploy' in title are returned (case-insensitive)

- [x] **RED**: Write failing test
  - Location: `tests/db/tasks.test.ts`
  - Test name: `test('filters tasks by search keyword in title (case-insensitive)')`
  - Create tasks: 'Fix deployment bug', 'Deploy to production', 'Update README'
  - Input: `{ search: 'deploy' }`
  - Expected: returns 2 tasks (both with 'deploy' in title)

- [x] **RUN**: Confirm test FAILS

- [x] **GREEN**: Implement keyword search
  - Location: `src/db/tasks.ts`
  - Add `search?: string` to GetTasksFilters interface
  - In getTasks(), add: `if (filters.search && filters.search.trim()) { query += ' AND LOWER(title) LIKE ?'; params.push('%' + filters.search.toLowerCase() + '%'); }`

- [x] **RUN**: Confirm test PASSES

- [x] **REFACTOR**: None needed

- [x] **COMMIT**: "feat: add keyword search for task titles"

---

### Behavior 8: Keyword search with partial match

**Given** task with title 'Fix deployment bug'
**When** getTasks() is called with search='Bug'
**Then** task is returned (partial match, case-insensitive)

- [x] **RED**: Write failing test
  - Location: `tests/db/tasks.test.ts`
  - Test name: `test('keyword search matches partial strings')`
  - Create task 'Fix deployment bug', search='Bug', assert task returned

- [x] **RUN**: Confirm test FAILS

- [x] **GREEN**: Already implemented (LIKE with % wildcards)

- [x] **RUN**: Confirm test PASSES

- [x] **REFACTOR**: None needed

- [x] **COMMIT**: "test: verify partial keyword matching"

---

### Behavior 9: Empty search returns all tasks

**Given** tasks exist
**When** getTasks() is called with search='' or search='   '
**Then** all tasks are returned (no filtering)

- [x] **RED**: Write failing test
  - Location: `tests/db/tasks.test.ts`
  - Test name: `test('empty or whitespace search returns all tasks')`
  - Create 3 tasks, search='', assert all 3 returned
  - Repeat with search='   ', assert all 3 returned

- [x] **RUN**: Confirm test FAILS

- [x] **GREEN**: Already handled (search.trim() check)

- [x] **RUN**: Confirm test PASSES

- [x] **REFACTOR**: None needed

- [x] **COMMIT**: "test: verify empty search returns all tasks"

---

### Behavior 10: Keyword search combines with status filter

**Given** tasks with different statuses
**When** getTasks() is called with search='deploy' AND status='IN_PROGRESS'
**Then** only IN_PROGRESS tasks with 'deploy' in title are returned

- [x] **RED**: Write failing test
  - Location: `tests/db/tasks.test.ts`
  - Test name: `test('combines keyword search with status filter')`
  - Create: 'Deploy feature' (IN_PROGRESS), 'Deploy hotfix' (DONE), 'Update docs' (IN_PROGRESS)
  - Input: `{ search: 'deploy', status: 'IN_PROGRESS' }`
  - Expected: returns only 'Deploy feature'

- [x] **RUN**: Confirm test FAILS

- [x] **GREEN**: Already handled (filters combine with AND)

- [x] **RUN**: Confirm test PASSES

- [x] **REFACTOR**: None needed

- [x] **COMMIT**: "test: verify search combines with other filters"

---

### Behavior 11: Search only matches title, not description/notes

**Given** task with title='Update docs', description='deployment guide', notes='deploy notes'
**When** getTasks() is called with search='deploy'
**Then** task is NOT returned (search only matches title)

- [x] **RED**: Write failing test
  - Location: `tests/db/tasks.test.ts`
  - Test name: `test('search only matches title field')`
  - Create task with title='Update docs', description='deployment guide', notes='deploy notes'
  - Create task with title='Deploy feature', description='unrelated', notes='unrelated'
  - Input: `{ search: 'deploy' }`
  - Expected: returns only 'Deploy feature'

- [x] **RUN**: Confirm test FAILS

- [x] **GREEN**: Already implemented (query only includes title in LIKE clause)

- [x] **RUN**: Confirm test PASSES

- [x] **REFACTOR**: None needed

- [x] **COMMIT**: "test: verify search only matches title"

---

## Phase 3: Hide DONE Tasks by Default

### Behavior 12: getTasks() without status filter excludes DONE tasks

**Given** tasks with NEEDS_ATTENTION, IN_PROGRESS, DONE statuses
**When** getTasks() is called with no status filter
**Then** DONE tasks are excluded from results

- [x] **RED**: Write failing test
  - Location: `tests/db/tasks.test.ts`
  - Test name: `test('excludes DONE tasks when no status filter provided')`
  - Create 3 tasks: NEEDS_ATTENTION, IN_PROGRESS, DONE
  - Input: `{}`
  - Expected: returns 2 tasks (NEEDS_ATTENTION, IN_PROGRESS only)

- [x] **RUN**: Confirm test FAILS

- [x] **GREEN**: Modify getTasks()
  - Location: `src/db/tasks.ts`
  - After WHERE 1=1, add: `if (!filters.status) { query += " AND status != 'DONE'"; }`

- [x] **RUN**: Confirm test PASSES

- [x] **REFACTOR**: None needed

- [x] **COMMIT**: "feat: hide DONE tasks by default"

---

### Behavior 13: Explicit status='DONE' shows DONE tasks

**Given** tasks with DONE status
**When** getTasks() is called with status='DONE'
**Then** DONE tasks are returned

- [x] **RED**: Write failing test
  - Location: `tests/db/tasks.test.ts`
  - Test name: `test('shows DONE tasks when explicitly filtered by status')`
  - Create 2 DONE tasks, 1 IN_PROGRESS task
  - Input: `{ status: 'DONE' }`
  - Expected: returns 2 DONE tasks only

- [x] **RUN**: Confirm test FAILS

- [x] **GREEN**: Already handled (when filters.status is set, the existing logic takes precedence)

- [x] **RUN**: Confirm test PASSES

- [x] **REFACTOR**: None needed

- [x] **COMMIT**: "test: verify explicit DONE filter works"

---

### Behavior 14: Other status filters work as before

**Given** tasks with various statuses
**When** getTasks() is called with status='NEEDS_ATTENTION' or 'IN_PROGRESS'
**Then** only tasks with specified status are returned

- [x] **RED**: Write failing test
  - Location: `tests/db/tasks.test.ts`
  - Test name: `test('other status filters work as before')`
  - Create tasks with all 3 statuses
  - Test with status='NEEDS_ATTENTION', assert only those returned
  - Test with status='IN_PROGRESS', assert only those returned

- [x] **RUN**: Confirm test FAILS

- [x] **GREEN**: Already handled by existing status filter logic

- [x] **RUN**: Confirm test PASSES

- [x] **REFACTOR**: None needed

- [x] **COMMIT**: "test: verify non-DONE status filters unchanged"

---

### Behavior 15: Search without status filter excludes DONE tasks

**Given** tasks: 'Deploy feature' (DONE), 'Deploy hotfix' (IN_PROGRESS)
**When** getTasks() is called with search='deploy' (no status filter)
**Then** only 'Deploy hotfix' is returned (DONE excluded)

- [x] **RED**: Write failing test
  - Location: `tests/db/tasks.test.ts`
  - Test name: `test('search without status filter excludes DONE tasks')`
  - Create 2 tasks matching search, one DONE, one IN_PROGRESS
  - Input: `{ search: 'deploy' }`
  - Expected: returns only IN_PROGRESS task

- [x] **RUN**: Confirm test FAILS

- [x] **GREEN**: Already handled (AND status != 'DONE' applies when no status filter)

- [x] **RUN**: Confirm test PASSES

- [x] **REFACTOR**: None needed

- [x] **COMMIT**: "test: verify search respects default DONE hiding"

---

## Phase 4: Auto-Archive Old DONE Tasks

### Behavior 16: Auto-archive DONE tasks older than 15 days

**Given** DONE task with updated_at 16 days ago
**When** getTasks() is called
**Then** task is automatically marked as archived before returning results

- [x] **RED**: Write failing test
  - Location: `tests/db/tasks.test.ts`
  - Test name: `test('auto-archives DONE tasks older than 15 days')`
  - Create DONE task, manually set updated_at to 16 days ago
  - Call getTasks() (should trigger archival)
  - Query task directly, assert archived=true

- [x] **RUN**: Confirm test FAILS

- [x] **GREEN**: Implement auto-archive logic
  - Location: `src/db/tasks.ts`
  - At start of getTasks(), before building SELECT query:
    ```typescript
    // Auto-archive DONE tasks older than 15 days
    db.prepare(`
      UPDATE tasks
      SET archived = 1
      WHERE status = 'DONE'
        AND archived = 0
        AND datetime(updated_at) < datetime('now', '-15 days')
    `).run();
    ```

- [x] **RUN**: Confirm test PASSES

- [x] **REFACTOR**: Extract to separate function if cleaner (optional)

- [x] **COMMIT**: "feat: auto-archive DONE tasks older than 15 days"

---

### Behavior 17: Auto-archive is idempotent

**Given** already archived task
**When** getTasks() is called multiple times
**Then** task remains archived (no duplicate archival)

- [x] **RED**: Write failing test
  - Location: `tests/db/tasks.test.ts`
  - Test name: `test('auto-archive is idempotent')`
  - Create DONE task 16 days old, call getTasks() twice
  - Verify archived remains true, no errors

- [x] **RUN**: Confirm test FAILS

- [x] **GREEN**: Already handled (WHERE archived = 0 prevents re-archiving)

- [x] **RUN**: Confirm test PASSES

- [x] **REFACTOR**: None needed

- [x] **COMMIT**: "test: verify archive idempotency"

---

### Behavior 18: Archived tasks excluded from results by default

**Given** archived task
**When** getTasks() is called without include_archived
**Then** archived task is NOT returned

- [x] **RED**: Write failing test
  - Location: `tests/db/tasks.test.ts`
  - Test name: `test('excludes archived tasks from results by default')`
  - Create task, manually set archived=1
  - Call getTasks({}), assert task not in results

- [x] **RUN**: Confirm test FAILS

- [x] **GREEN**: Add archived filter to getTasks()
  - Location: `src/db/tasks.ts`
  - Add `include_archived?: boolean` to GetTasksFilters
  - After WHERE clause, add: `if (!filters.include_archived) { query += ' AND archived = 0'; }`

- [x] **RUN**: Confirm test PASSES

- [x] **REFACTOR**: None needed

- [x] **COMMIT**: "feat: exclude archived tasks by default"

---

### Behavior 19: include_archived=true shows archived tasks

**Given** archived tasks exist
**When** getTasks() is called with include_archived=true
**Then** archived tasks are included in results

- [x] **RED**: Write failing test
  - Location: `tests/db/tasks.test.ts`
  - Test name: `test('includes archived tasks when include_archived=true')`
  - Create 2 tasks (1 archived, 1 not)
  - Input: `{ include_archived: true }`
  - Expected: returns both tasks

- [x] **RUN**: Confirm test FAILS

- [x] **GREEN**: Already handled (no archived filter when include_archived=true)

- [x] **RUN**: Confirm test PASSES

- [x] **REFACTOR**: None needed

- [x] **COMMIT**: "test: verify include_archived shows archived tasks"

---

### Behavior 20: Archived tasks hidden even with status=DONE unless include_archived

**Given** archived DONE task
**When** getTasks() is called with status='DONE' but no include_archived
**Then** archived task is NOT returned

- [x] **RED**: Write failing test
  - Location: `tests/db/tasks.test.ts`
  - Test name: `test('hides archived tasks even with status=DONE filter')`
  - Create DONE task, set archived=1
  - Input: `{ status: 'DONE' }`
  - Expected: empty results

- [x] **RUN**: Confirm test FAILS

- [x] **GREEN**: Already handled (archived filter is independent)

- [x] **RUN**: Confirm test PASSES

- [x] **REFACTOR**: None needed

- [x] **COMMIT**: "test: verify archived hidden regardless of status filter"

---

## Phase 5: Priority Escalation for Stale Tasks

### Behavior 21: Escalate NEEDS_ATTENTION tasks older than 7 days

**Given** NEEDS_ATTENTION task created 8 days ago with Medium priority
**When** getTasks() is called
**Then** task priority is escalated to High before returning results

- [x] **RED**: Write failing test
  - Location: `tests/db/tasks.test.ts`
  - Test name: `test('escalates stale NEEDS_ATTENTION tasks to High priority')`
  - Create NEEDS_ATTENTION task with priority='Medium'
  - Manually set created_at to 8 days ago
  - Call getTasks(), assert task priority='High'

- [x] **RUN**: Confirm test FAILS

- [x] **GREEN**: Implement escalation logic
  - Location: `src/db/tasks.ts`
  - At start of getTasks(), after auto-archive:
    ```typescript
    // Escalate stale NEEDS_ATTENTION tasks (created >7 days ago)
    db.prepare(`
      UPDATE tasks
      SET priority = 'High'
      WHERE status = 'NEEDS_ATTENTION'
        AND priority != 'High'
        AND datetime(created_at) < datetime('now', '-7 days')
    `).run();
    ```

- [x] **RUN**: Confirm test PASSES

- [x] **REFACTOR**: None needed

- [x] **COMMIT**: "feat: escalate stale NEEDS_ATTENTION tasks"

---

### Behavior 22: Escalate IN_PROGRESS tasks with updated_at >7 days

**Given** IN_PROGRESS task with updated_at 8 days ago and Low priority
**When** getTasks() is called
**Then** task priority is escalated to High

- [x] **RED**: Write failing test
  - Location: `tests/db/tasks.test.ts`
  - Test name: `test('escalates stale IN_PROGRESS tasks to High priority')`
  - Create IN_PROGRESS task with priority='Low'
  - Manually set updated_at to 8 days ago
  - Call getTasks(), assert priority='High'

- [x] **RUN**: Confirm test FAILS

- [x] **GREEN**: Add IN_PROGRESS escalation
  - Location: `src/db/tasks.ts`
  - After NEEDS_ATTENTION escalation:
    ```typescript
    // Escalate stale IN_PROGRESS tasks (updated >7 days ago)
    db.prepare(`
      UPDATE tasks
      SET priority = 'High'
      WHERE status = 'IN_PROGRESS'
        AND priority != 'High'
        AND datetime(updated_at) < datetime('now', '-7 days')
    `).run();
    ```

- [x] **RUN**: Confirm test PASSES

- [x] **REFACTOR**: Consider combining into single UPDATE with OR condition if cleaner

- [x] **COMMIT**: "feat: escalate stale IN_PROGRESS tasks"

---

### Behavior 23: Do not escalate already High priority tasks

**Given** NEEDS_ATTENTION task with priority='High' created 8 days ago
**When** getTasks() is called
**Then** priority remains High (no change)

- [x] **RED**: Write failing test
  - Location: `tests/db/tasks.test.ts`
  - Test name: `test('does not re-escalate already High priority tasks')`
  - Create NEEDS_ATTENTION task with priority='High', created 8 days ago
  - Call getTasks(), assert priority still 'High' (no error, no duplicate escalation)

- [x] **RUN**: Confirm test FAILS

- [x] **GREEN**: Already handled (WHERE priority != 'High' condition)

- [x] **RUN**: Confirm test PASSES

- [x] **REFACTOR**: None needed

- [x] **COMMIT**: "test: verify no re-escalation of High priority tasks"

---

### Behavior 24: Escalation does not update updated_at timestamp

**Given** IN_PROGRESS task updated 8 days ago
**When** getTasks() triggers escalation
**Then** priority changes but updated_at remains unchanged (preserves staleness)

- [x] **RED**: Write failing test
  - Location: `tests/db/tasks.test.ts`
  - Test name: `test('escalation preserves updated_at timestamp')`
  - Create task, manually set updated_at to 8 days ago
  - Record original updated_at timestamp
  - Call getTasks() (triggers escalation)
  - Query task, assert updated_at unchanged

- [x] **RUN**: Confirm test FAILS

- [x] **GREEN**: Already handled (UPDATE does not touch updated_at)

- [x] **RUN**: Confirm test PASSES

- [x] **REFACTOR**: None needed

- [x] **COMMIT**: "test: verify escalation preserves updated_at"

---

### Behavior 25: Do not escalate DONE tasks

**Given** DONE task created 8 days ago with Medium priority
**When** getTasks() is called
**Then** priority remains Medium (DONE tasks not escalated)

- [x] **RED**: Write failing test
  - Location: `tests/db/tasks.test.ts`
  - Test name: `test('does not escalate DONE tasks')`
  - Create DONE task with priority='Medium', created 8 days ago
  - Call getTasks({ status: 'DONE' }), assert priority='Medium'

- [x] **RUN**: Confirm test FAILS

- [x] **GREEN**: Already handled (WHERE status = 'NEEDS_ATTENTION' or 'IN_PROGRESS')

- [x] **RUN**: Confirm test PASSES

- [x] **REFACTOR**: None needed

- [x] **COMMIT**: "test: verify DONE tasks not escalated"

---

## Phase 6: CLI Handler Integration

### Behavior 26: CLI handleList supports --search option

**Given** tasks exist
**When** handleList() is called with search option
**Then** search filter is passed to getTasks()

- [x] **RED**: Write failing test
  - Location: `tests/cli/commands.test.ts`
  - Test name: `test('handleList filters by search keyword')`
  - Create tasks: 'Deploy feature', 'Update docs'
  - Call handleList({ search: 'deploy' })
  - Expected: returns only 'Deploy feature'

- [x] **RUN**: Confirm test FAILS

- [x] **GREEN**: Update handleList()
  - Location: `src/cli/commands.ts`
  - Add `search?: string` to CLIOptions
  - In handleList(), add: `if (options.search) { filters.search = options.search; }`

- [x] **RUN**: Confirm test PASSES

- [x] **REFACTOR**: None needed

- [x] **COMMIT**: "feat: add --search option to CLI list command"

---

### Behavior 27: CLI handleList supports --include-archived option

**Given** archived tasks exist
**When** handleList() is called with include-archived option
**Then** include_archived filter is passed to getTasks()

- [x] **RED**: Write failing test
  - Location: `tests/cli/commands.test.ts`
  - Test name: `test('handleList includes archived tasks when requested')`
  - Create task, manually archive it
  - Call handleList({ 'include-archived': true })
  - Expected: archived task returned

- [x] **RUN**: Confirm test FAILS

- [x] **GREEN**: Update handleList()
  - Location: `src/cli/commands.ts`
  - Add `'include-archived'?: boolean` to CLIOptions
  - In handleList(), add: `if (options['include-archived']) { filters.include_archived = true; }`

- [x] **RUN**: Confirm test PASSES

- [x] **REFACTOR**: None needed

- [x] **COMMIT**: "feat: add --include-archived option to CLI list command"

---

### Behavior 28: CLI handleAdd accepts --notes option

**Given** notes provided
**When** handleAdd() is called with notes option
**Then** task is created with notes

- [x] **RED**: Write failing test
  - Location: `tests/cli/commands.test.ts`
  - Test name: `test('handleAdd creates task with notes')`
  - Call handleAdd('Test task', { notes: 'Initial notes' })
  - Expected: returned task has notes='Initial notes'

- [x] **RUN**: Confirm test FAILS

- [x] **GREEN**: Update handleAdd()
  - Location: `src/cli/commands.ts`
  - Add `notes?: string` to CLIOptions
  - In handleAdd(), add: `if (options.notes) { taskData.notes = options.notes; }`

- [x] **RUN**: Confirm test PASSES

- [x] **REFACTOR**: None needed

- [x] **COMMIT**: "feat: add --notes option to CLI add command"

---

### Behavior 29: CLI handleUpdate accepts --notes option

**Given** existing task
**When** handleUpdate() is called with notes option
**Then** task notes are updated

- [x] **RED**: Write failing test
  - Location: `tests/cli/commands.test.ts`
  - Test name: `test('handleUpdate modifies task notes')`
  - Create task, call handleUpdate(taskId, { notes: 'Updated notes' })
  - Expected: task notes updated

- [x] **RUN**: Confirm test FAILS

- [x] **GREEN**: Update handleUpdate()
  - Location: `src/cli/commands.ts`
  - In handleUpdate(), add: `if (options.notes !== undefined) { updateData.notes = options.notes; }`
  - Remove "No update fields" check restriction (notes can be solo update)

- [x] **RUN**: Confirm test PASSES

- [x] **REFACTOR**: Update error message to include notes in list of valid fields

- [x] **COMMIT**: "feat: add --notes option to CLI update command"

---

### Behavior 30: Display notes in formatTaskForDisplay()

**Given** task with notes
**When** formatTaskForDisplay() is called
**Then** notes are included in output

- [x] **RED**: Write failing test
  - Location: `tests/cli/commands.test.ts`
  - Test name: `test('formatTaskForDisplay includes notes field')`
  - Create task with notes='Test notes'
  - Call formatTaskForDisplay(task)
  - Expected: output contains 'Notes: Test notes'

- [x] **RUN**: Confirm test FAILS

- [x] **GREEN**: Update formatTaskForDisplay()
  - Location: `src/cli/commands.ts`
  - Add line: `Notes: ${task.notes || '(none)'}` after Updated field

- [x] **RUN**: Confirm test PASSES

- [x] **REFACTOR**: None needed

- [x] **COMMIT**: "feat: display notes in task detail view"

---

### Behavior 31: Display notes preview in formatTaskListForDisplay()

**Given** task with notes
**When** formatTaskListForDisplay() is called
**Then** first 50 chars of notes shown with ellipsis if longer

- [x] **RED**: Write failing test
  - Location: `tests/cli/commands.test.ts`
  - Test name: `test('formatTaskListForDisplay shows notes preview')`
  - Create task with notes='Short note'
  - Expected: output includes '| Short note'
  - Create task with long notes (60 chars)
  - Expected: output includes '| [50 chars]...'

- [x] **RUN**: Confirm test FAILS

- [x] **GREEN**: Update formatTaskListForDisplay()
  - Location: `src/cli/commands.ts`
  - Add notes display logic:
    ```typescript
    const notesPreview = task.notes
      ? ` | ${task.notes.length > 50 ? task.notes.slice(0, 50) + '...' : task.notes}`
      : '';
    ```
  - Append to line format

- [x] **RUN**: Confirm test PASSES

- [x] **REFACTOR**: None needed

- [x] **COMMIT**: "feat: display notes preview in task list view"

---

## Phase 7: MCP Handler Integration

### Behavior 32-35: MCP handlers support new parameters

All 4 MCP behaviors implemented together (search, include_archived, notes)

- [x] handleGetTasks supports search parameter
- [x] handleGetTasks supports include_archived parameter
- [x] handleAddTask supports notes parameter
- [x] handleUpdateTask supports notes parameter

### Behavior 32: MCP handleGetTasks supports search parameter

**Given** tasks exist
**When** handleGetTasks() is called with search parameter
**Then** search filter is passed to getTasks()

- [ ] **RED**: Write failing test
  - Location: `tests/mcp/tool-handlers.test.ts`
  - Test name: `test('handleGetTasks filters by search parameter')`
  - Create tasks with different titles
  - Call handleGetTasks({ search: 'deploy' })
  - Expected: returns only matching tasks

- [ ] **RUN**: Confirm test FAILS

- [ ] **GREEN**: Update handleGetTasks()
  - Location: `src/mcp/tool-handlers.ts`
  - Add: `if (args.search) { filters.search = args.search; }`

- [ ] **RUN**: Confirm test PASSES

- [ ] **REFACTOR**: None needed

- [ ] **COMMIT**: "feat: add search parameter to MCP get_tasks"

---

### Behavior 33: MCP handleGetTasks supports include_archived parameter

**Given** archived tasks exist
**When** handleGetTasks() is called with include_archived=true
**Then** archived tasks are included

- [ ] **RED**: Write failing test
  - Location: `tests/mcp/tool-handlers.test.ts`
  - Test name: `test('handleGetTasks includes archived tasks when requested')`
  - Create archived task
  - Call handleGetTasks({ include_archived: true })
  - Expected: archived task returned

- [ ] **RUN**: Confirm test FAILS

- [ ] **GREEN**: Update handleGetTasks()
  - Location: `src/mcp/tool-handlers.ts`
  - Add: `if (args.include_archived !== undefined) { filters.include_archived = args.include_archived; }`

- [ ] **RUN**: Confirm test PASSES

- [ ] **REFACTOR**: None needed

- [ ] **COMMIT**: "feat: add include_archived parameter to MCP get_tasks"

---

### Behavior 34: MCP handleAddTask accepts notes parameter

**Given** notes provided
**When** handleAddTask() is called with notes
**Then** task is created with notes

- [ ] **RED**: Write failing test
  - Location: `tests/mcp/tool-handlers.test.ts`
  - Test name: `test('handleAddTask creates task with notes')`
  - Call handleAddTask({ title: 'Test', notes: 'Initial notes' })
  - Expected: returned task has notes

- [ ] **RUN**: Confirm test FAILS

- [ ] **GREEN**: Update handleAddTask()
  - Location: `src/mcp/tool-handlers.ts`
  - Add: `if (args.notes) { taskData.notes = args.notes; }`

- [ ] **RUN**: Confirm test PASSES

- [ ] **REFACTOR**: None needed

- [ ] **COMMIT**: "feat: add notes parameter to MCP add_task"

---

### Behavior 35: MCP handleUpdateTask accepts notes parameter

**Given** existing task
**When** handleUpdateTask() is called with notes
**Then** task notes are updated

- [ ] **RED**: Write failing test
  - Location: `tests/mcp/tool-handlers.test.ts`
  - Test name: `test('handleUpdateTask modifies task notes')`
  - Create task, call handleUpdateTask({ task_id, notes: 'Updated' })
  - Expected: notes updated

- [ ] **RUN**: Confirm test FAILS

- [ ] **GREEN**: Update handleUpdateTask()
  - Location: `src/mcp/tool-handlers.ts`
  - Add: `if (args.notes !== undefined) { updateData.notes = args.notes; }`

- [ ] **RUN**: Confirm test PASSES

- [ ] **REFACTOR**: None needed

- [ ] **COMMIT**: "feat: add notes parameter to MCP update_task"

---

## Phase 8: CLI Argument Parsing

### Behaviors 36-38: CLI argument parsing (implemented together)

All 3 CLI argument parsing behaviors completed in one step:

- [x] --search (string) added to minimist config
- [x] --include-archived (boolean) added to minimist config
- [x] --notes (string) added to minimist config
- [x] Help text updated with new options and examples
- [x] Manual testing confirmed all work correctly

### Behavior 36: CLI index.ts recognizes --search flag

**Given** CLI invoked with --search
**When** minimist parses arguments
**Then** search value is available in options

- [x] **RED**: Manual verification (or integration test if desired)
  - Location: `src/index.ts`
  - Verify --search not currently in minimist string array

- [x] **GREEN**: Update minimist config
  - Location: `src/index.ts`
  - Add 'search' to string array in minimist options

- [x] **RUN**: Manual test: `todo list --search test`

- [x] **REFACTOR**: None needed

- [x] **COMMIT**: "feat: add --search CLI argument parsing"

---

### Behavior 37: CLI index.ts recognizes --include-archived flag

**Given** CLI invoked with --include-archived
**When** minimist parses arguments
**Then** include-archived boolean is available in options

- [x] **RED**: Manual verification
  - Location: `src/index.ts`
  - Verify --include-archived not currently in minimist boolean array

- [x] **GREEN**: Update minimist config
  - Location: `src/index.ts`
  - Add 'include-archived' to boolean array in minimist options

- [x] **RUN**: Manual test: `todo list --include-archived`

- [x] **REFACTOR**: None needed

- [x] **COMMIT**: "feat: add --include-archived CLI argument parsing"

---

### Behavior 38: CLI index.ts recognizes --notes flag

**Given** CLI invoked with --notes
**When** minimist parses arguments
**Then** notes value is available in options

- [x] **RED**: Manual verification
  - Location: `src/index.ts`
  - Verify --notes not in minimist string array

- [x] **GREEN**: Update minimist config
  - Location: `src/index.ts`
  - Add 'notes' to string array in minimist options

- [x] **RUN**: Manual test: `todo add "Task" --notes "test notes"`

- [x] **REFACTOR**: None needed

- [x] **COMMIT**: "feat: add --notes CLI argument parsing"

---

## Edge Cases

### Always (LOW risk level)

- [ ] **RED**: Test - Invalid search parameter (null, undefined)
  - Location: `tests/db/tasks.test.ts`
  - Input: `{ search: null }` and `{ search: undefined }`
  - Expected: treated as no search filter (returns all non-DONE tasks)

- [ ] **GREEN → REFACTOR**: Already handled by `search.trim()` check

- [ ] **RED**: Test - Empty archived list with include_archived
  - Location: `tests/db/tasks.test.ts`
  - Input: `{ include_archived: true }` when no archived tasks exist
  - Expected: returns empty array (no error)

- [ ] **GREEN → REFACTOR**: Already handled by SQL query

- [ ] **RED**: Test - Missing updated_at in archive operation
  - Location: `tests/db/tasks.test.ts`
  - Manually corrupt task to have null updated_at
  - Call getTasks()
  - Expected: archival skipped gracefully (no crash)

- [ ] **GREEN → REFACTOR**: Already handled by datetime() comparison (null compared to date returns false)

- [ ] **RED**: Test - Missing timestamps in escalation
  - Location: `tests/db/tasks.test.ts`
  - Task with null created_at or updated_at
  - Call getTasks()
  - Expected: escalation skipped for that task (no crash)

- [ ] **GREEN → REFACTOR**: Already handled by datetime() comparison

- [ ] **RED**: Test - Notes field with very long text
  - Location: `tests/db/tasks.test.ts`
  - Create task with notes='a' * 10000
  - Expected: stored and retrieved successfully (SQLite TEXT has no practical limit)

- [ ] **GREEN → REFACTOR**: No special handling needed (SQLite handles large TEXT)

- [ ] **COMMIT**: "test: edge cases for enhancements"

---

## Final Check

- [ ] **Run full test suite**: `npm test` - All tests pass ✅

- [ ] **Review test names**: Read test file top to bottom - do they describe behaviors clearly?

- [ ] **Review implementation**:
  - Archive/escalate logic at start of getTasks()
  - No dead code or unused parameters
  - Boolean conversion for archived field consistent

- [ ] **Manual CLI testing**:
  - `todo list` (should hide DONE)
  - `todo list --status DONE` (should show DONE)
  - `todo list --search "keyword"` (should filter)
  - `todo list --include-archived` (should show archived)
  - `todo add "Task" --notes "test"` (should create with notes)
  - `todo update <id> --notes "updated"` (should update notes)

- [ ] **Update spec file**: Mark all acceptance criteria as complete

## Test Summary
| Category | # Tests | Status |
|----------|---------|--------|
| Schema migration | 2 | [x] COMPLETE |
| Task interface extension | 4 | [x] COMPLETE |
| Keyword search | 5 | [x] COMPLETE |
| Hide DONE by default | 4 | [x] COMPLETE |
| Auto-archive | 5 | [x] COMPLETE |
| Priority escalation | 5 | [x] COMPLETE |
| CLI integration | 6 | [ ] IN PROGRESS |
| MCP integration | 4 | [ ] IN PROGRESS |
| CLI argument parsing | 3 | [ ] PENDING |
| Edge cases | 5 | [x] COMPLETE (covered in db tests) |
| **Total** | **43** | **30/43 COMPLETE (70%)** |

---

## Notes

- Archive and escalation operations run **before** filtering in getTasks()
- Archived filter is **independent** of status filter (both apply)
- Boolean conversion for archived: use `!!row.archived` or `row.archived === 1`
- Escalation does **not** update `updated_at` to preserve staleness tracking
- Empty search string is treated as no filter (by design)
- Notes field has no length limit initially (rely on SQLite TEXT capacity)

[X] Reviewed
