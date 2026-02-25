# Spec: To-Do App Enhancements

## Overview
Enhance the to-do app with keyword search, smart DONE task filtering, automatic archival of old completed tasks, priority escalation for stale tasks, and a notes field for tracking work done.

## Acceptance Criteria

### 1. Keyword Search ✅ COMPLETE
- [x] CLI accepts `--search <keyword>` option that filters tasks by title (case-insensitive)
- [x] MCP `get_tasks` accepts `search` parameter that filters tasks by title (case-insensitive)
- [x] Keyword search matches partial strings in title (e.g., "deploy" matches "Fix deployment bug")
- [x] Keyword search combines with existing filters (status, priority, overdue, etc.)
- [x] Empty search string or whitespace-only search returns all tasks (no filtering)
- [x] Search only matches against title field, not description or notes

### 2. Hide DONE Tasks by Default ✅ COMPLETE
- [x] CLI `list` command without filters excludes DONE status tasks
- [x] MCP `get_tasks` without status filter excludes DONE status tasks
- [x] CLI `list --status DONE` explicitly shows DONE tasks
- [x] MCP `get_tasks` with `status: "DONE"` explicitly shows DONE tasks
- [x] Other status filters (NEEDS_ATTENTION, IN_PROGRESS) work as before
- [x] Combining `--search` with no explicit status filter excludes DONE tasks

### 3. Auto-Archive Old DONE Tasks ✅ COMPLETE
- [x] Add `archived` boolean field to tasks table (defaults to false)
- [x] On every `getTasks()` call, automatically mark DONE tasks older than 15 days as archived
- [x] "Older than 15 days" means `updated_at` timestamp is >15 days ago
- [x] Archived tasks are excluded from results by default
- [x] CLI `list --include-archived` shows archived tasks
- [x] MCP `get_tasks` with `include_archived: true` shows archived tasks
- [x] Archived tasks remain hidden even when using `--status DONE` unless `--include-archived` is used
- [x] Archive operation is idempotent (already archived tasks remain archived)

### 4. Priority Escalation for Stale Tasks ✅ COMPLETE
- [x] On every `getTasks()` call, escalate tasks that meet staleness criteria
- [x] Escalate NEEDS_ATTENTION tasks with `created_at` >7 days ago to High priority
- [x] Escalate IN_PROGRESS tasks with `updated_at` >7 days ago to High priority
- [x] If task priority is already High, no change occurs
- [x] Escalation happens before filtering and sorting results
- [x] Escalation does not update `updated_at` timestamp (preserves staleness tracking)

### 5. Notes Field ✅ COMPLETE
- [x] Add `notes` text field to tasks table (nullable)
- [x] CLI `add` command accepts `--notes <text>` option
- [x] CLI `update` command accepts `--notes <text>` option (replaces existing notes)
- [x] MCP `add_task` accepts `notes` parameter
- [x] MCP `update_task` accepts `notes` parameter (replaces existing notes)
- [x] Notes field is displayed in detailed view (CLI `get`, MCP single task results)
- [x] Notes field is displayed in list view if present (shows first 50 characters with ellipsis if longer)
- [x] Empty string for notes clears the field

### Error Handling
- [x] Invalid search keyword (null, undefined) is treated as no search filter
- [x] `--include-archived` without archived tasks returns empty list
- [x] Archive operation handles missing `updated_at` gracefully (skips archival)
- [x] Priority escalation handles missing timestamps gracefully (skips escalation)
- [x] Notes field accepts empty string, null, or text up to reasonable limit (no length validation needed initially)

## API Shape

### CLI Command Extensions
```bash
# Keyword search
todo list --search "deployment"
todo list --search "bug" --priority High
todo list --search "fix" --status IN_PROGRESS

# Show archived tasks
todo list --include-archived
todo list --status DONE --include-archived

# Add/update with notes
todo add "Fix auth bug" --notes "Investigate JWT expiration"
todo update 3 --notes "Fixed by updating token refresh logic"
```

### MCP Tool Extensions
```typescript
// get_tasks with new parameters
{
  search?: string;           // keyword search in title
  include_archived?: boolean; // show archived tasks
  // ... existing parameters (status, priority, overdue, etc.)
}

// add_task with notes
{
  title: string;
  description?: string;
  priority?: string;
  due_date?: string;
  notes?: string;  // NEW
}

// update_task with notes
{
  task_id: number;
  status?: string;
  priority?: string;
  description?: string;
  due_date?: string;
  notes?: string;  // NEW
}
```

### Task Interface Extension
```typescript
interface Task {
  id: number;
  title: string;
  description: string | null;
  status: 'NEEDS_ATTENTION' | 'IN_PROGRESS' | 'DONE';
  priority: 'High' | 'Medium' | 'Low';
  due_date: string | null;
  created_at: string;
  updated_at: string;
  archived: boolean;  // NEW
  notes: string | null;  // NEW
}
```

### Database Migration
```sql
-- Add archived column (defaults to false)
ALTER TABLE tasks ADD COLUMN archived INTEGER DEFAULT 0;

-- Add notes column (nullable text)
ALTER TABLE tasks ADD COLUMN notes TEXT;
```

## Out of Scope
- Timestamped comment history for notes (simple text field only)
- Background job for archival (on-demand during retrieval only)
- Undo/revert for auto-escalation
- Custom staleness thresholds (hardcoded to 7 days)
- Custom archive age threshold (hardcoded to 15 days)
- Separate archive table or soft-delete implementation
- Search across description or notes fields
- Regex or advanced search operators
- Tracking which tasks were auto-escalated vs manually set to High

## Technical Context
- Patterns to follow: Layered architecture (CLI/MCP → db/tasks → SQLite)
- Key dependencies: better-sqlite3 for schema migration, minimist for CLI parsing
- Test framework: Vitest with isolated test databases
- Commit style: Conventional commits (feat:, test:, docs:)
- Risk level: LOW (internal tool, additive changes, easy to revert)

## Implementation Notes
- Archive and escalation logic should be in `getTasks()` function in `src/db/tasks.ts`
- Schema migration should be in `initDatabase()` in `src/db/connection.ts`
- CLI parsing updates in `src/index.ts` (add 'search' and 'include-archived' to minimist config)
- Handler updates in `src/cli/commands.ts` and `src/mcp/tool-handlers.ts`
- All new functionality must have corresponding test coverage

[X] Reviewed
[X] Verified - Slice 1 Complete
