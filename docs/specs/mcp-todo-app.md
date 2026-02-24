# Spec: Dockerized MCP To-Do Application

## Overview
A containerized CLI-based task management system with MCP server integration. Users manage tasks via simple CLI commands, and AI agents (like Claude Code) interact through MCP tools. All data is stored locally in SQLite with Docker volume persistence.

## Acceptance Criteria

### CLI Commands

- [ ] `todo add "<title>" [--description "<text>"] [--priority High|Medium|Low] [--due "<date>"]` creates a new task
- [ ] New tasks default to NEEDS_ATTENTION status if not specified
- [ ] `todo list` shows all tasks with ID, title, status, priority, and due date
- [ ] `todo list --status <STATUS>` filters by status (NEEDS_ATTENTION, IN_PROGRESS, DONE)
- [ ] `todo list --priority <PRIORITY>` filters by priority (High, Medium, Low)
- [ ] `todo list --overdue` shows only tasks with due dates in the past
- [ ] `todo list --sort-by <priority|due_date|created_at|updated_at>` sorts results
- [ ] Filters and sort can be combined (e.g., `todo list --status IN_PROGRESS --sort-by due_date`)
- [ ] `todo update <task_id> --status <STATUS>` updates task status
- [ ] `todo update <task_id> --priority <PRIORITY>` updates task priority
- [ ] Status and priority can be updated in same command (e.g., `todo update 5 --status DONE --priority Low`)
- [ ] `todo delete <task_id>` prompts "Are you sure you want to delete task <task_id>? (y/n)"
- [ ] Delete only proceeds when user confirms with 'y' or 'yes' (case-insensitive)
- [ ] `todo get <task_id>` shows full details of a single task (all fields including description)

### Due Date Parsing

- [ ] Supports ISO date format: "2026-03-01"
- [ ] Supports ISO datetime format: "2026-03-01T14:30:00"
- [ ] Supports relative dates: "tomorrow", "today"
- [ ] Supports relative weeks: "next week", "next monday"
- [ ] Shows clear error message when date format is unrecognizable
- [ ] All due dates are stored as ISO datetime strings in the database

### Error Handling

- [ ] Shows "Task ID X not found" when referencing non-existent task
- [ ] Shows "No tasks found" when list query returns empty results
- [ ] Shows "Invalid status. Must be one of: NEEDS_ATTENTION, IN_PROGRESS, DONE" for bad status values
- [ ] Shows "Invalid priority. Must be one of: High, Medium, Low" for bad priority values
- [ ] Shows "Title is required" when adding task without title
- [ ] CLI exits with non-zero code on any error

### MCP Server Tools

- [ ] Tool `get_tasks` retrieves tasks with optional filters
- [ ] Tool `add_task` creates new task with title (description, priority, due_date optional)
- [ ] Tool `update_task_status` changes task status only
- [ ] Tool `update_task` updates any mutable field (status, priority, description, due_date)
- [ ] All MCP tools return JSON responses
- [ ] MCP tools validate input and return error objects for invalid data

### Docker & Persistence

- [ ] Dockerfile builds TypeScript Node.js application with MCP SDK
- [ ] Base image is `node:20`
- [ ] SQLite database stored at `/app/data/todo.db` inside container
- [ ] docker-compose.yml mounts `./data` from host to `/app/data` in container
- [ ] Database persists across container restarts
- [ ] First run auto-creates database file if it doesn't exist
- [ ] docker-compose exposes MCP server on stdio (for Claude Code integration)

### Database

- [ ] SQLite table `tasks` created on first run
- [ ] Table includes all fields: id, title, description, status, priority, due_date, created_at, updated_at
- [ ] Auto-incremented integer primary key for id
- [ ] created_at and updated_at set automatically
- [ ] updated_at refreshes on any update operation
- [ ] No indexes needed for this v1 (simple queries)

## MCP Tool Schemas

### Tool: `get_tasks`
Retrieves tasks with optional filtering.

```json
{
  "name": "get_tasks",
  "description": "Get all tasks or filter by status, priority, overdue state, or last updated date",
  "inputSchema": {
    "type": "object",
    "properties": {
      "status": {
        "type": "string",
        "enum": ["NEEDS_ATTENTION", "IN_PROGRESS", "DONE"],
        "description": "Filter by task status"
      },
      "priority": {
        "type": "string",
        "enum": ["High", "Medium", "Low"],
        "description": "Filter by priority level"
      },
      "overdue": {
        "type": "boolean",
        "description": "If true, only return tasks past their due date"
      },
      "updated_after": {
        "type": "string",
        "description": "ISO datetime - only return tasks updated after this time"
      },
      "sort_by": {
        "type": "string",
        "enum": ["priority", "due_date", "created_at", "updated_at"],
        "description": "Field to sort results by (default: created_at descending)"
      }
    }
  }
}
```

**Returns:** Array of task objects with all fields.

**Default behavior:** Returns all tasks sorted by `created_at` descending (newest first) when no filters provided.

---

### Tool: `add_task`
Creates a new task.

```json
{
  "name": "add_task",
  "description": "Create a new task",
  "inputSchema": {
    "type": "object",
    "properties": {
      "title": {
        "type": "string",
        "description": "Task title (required)"
      },
      "description": {
        "type": "string",
        "description": "Detailed task description (optional)"
      },
      "priority": {
        "type": "string",
        "enum": ["High", "Medium", "Low"],
        "description": "Priority level (optional, defaults to Medium)"
      },
      "due_date": {
        "type": "string",
        "description": "Due date in ISO format or relative (e.g., 'tomorrow', '2026-03-15') (optional)"
      }
    },
    "required": ["title"]
  }
}
```

**Returns:** Created task object with generated id and timestamps.

**Default values:**
- `status`: NEEDS_ATTENTION
- `priority`: Medium (if not provided)

---

### Tool: `update_task_status`
Updates only the status of a task.

```json
{
  "name": "update_task_status",
  "description": "Update the status of an existing task",
  "inputSchema": {
    "type": "object",
    "properties": {
      "task_id": {
        "type": "integer",
        "description": "ID of the task to update"
      },
      "new_status": {
        "type": "string",
        "enum": ["NEEDS_ATTENTION", "IN_PROGRESS", "DONE"],
        "description": "New status value"
      }
    },
    "required": ["task_id", "new_status"]
  }
}
```

**Returns:** Updated task object.

**Error:** Returns error object if task_id not found.

---

### Tool: `update_task`
Updates any mutable fields of a task.

```json
{
  "name": "update_task",
  "description": "Update task fields (status, priority, description, due_date)",
  "inputSchema": {
    "type": "object",
    "properties": {
      "task_id": {
        "type": "integer",
        "description": "ID of the task to update"
      },
      "status": {
        "type": "string",
        "enum": ["NEEDS_ATTENTION", "IN_PROGRESS", "DONE"],
        "description": "New status (optional)"
      },
      "priority": {
        "type": "string",
        "enum": ["High", "Medium", "Low"],
        "description": "New priority (optional)"
      },
      "description": {
        "type": "string",
        "description": "New description (optional)"
      },
      "due_date": {
        "type": "string",
        "description": "New due date in ISO format or relative (optional)"
      }
    },
    "required": ["task_id"]
  }
}
```

**Returns:** Updated task object.

**Behavior:** Only updates fields provided in the request. Omitted fields remain unchanged.

**Error:** Returns error object if task_id not found or if any field validation fails.

## SQLite Schema

```sql
CREATE TABLE IF NOT EXISTS tasks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'NEEDS_ATTENTION',
  priority TEXT NOT NULL DEFAULT 'Medium',
  due_date TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
```

**Field Details:**
- `id`: Auto-increment integer primary key
- `title`: Required text field
- `description`: Optional text field (can be NULL)
- `status`: One of NEEDS_ATTENTION, IN_PROGRESS, DONE (default: NEEDS_ATTENTION)
- `priority`: One of High, Medium, Low (default: Medium)
- `due_date`: Optional ISO datetime string (can be NULL)
- `created_at`: ISO datetime, auto-set on insert
- `updated_at`: ISO datetime, auto-set on insert, refreshed on update

**Constraints:**
- Enforce status enum via application logic (not DB constraint)
- Enforce priority enum via application logic (not DB constraint)

## CLI Command Reference

### Add Task
```bash
todo add "Fix deployment bug"
todo add "Review PR" --description "Check the new auth changes" --priority High
todo add "Deploy to prod" --due "next friday" --priority High
```

### List Tasks
```bash
todo list
todo list --status DONE
todo list --priority High
todo list --overdue
todo list --status IN_PROGRESS --sort-by due_date
todo list --sort-by priority
```

### Update Task
```bash
todo update 3 --status IN_PROGRESS
todo update 3 --priority Low
todo update 3 --status DONE --priority Low
```

### Delete Task
```bash
todo delete 5
# Prompts: "Are you sure you want to delete task 5? (y/n)"
```

### Get Single Task
```bash
todo get 3
# Shows: ID: 3
#        Title: Fix deployment bug
#        Description: The staging server keeps crashing
#        Status: IN_PROGRESS
#        Priority: High
#        Due Date: 2026-03-01T10:00:00
#        Created: 2026-02-24T09:15:00
#        Updated: 2026-02-24T11:30:00
```

## Docker Setup

### Dockerfile Structure
```dockerfile
FROM node:20

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci

# Copy source
COPY . .

# Build TypeScript
RUN npm run build

# Ensure data directory exists
RUN mkdir -p /app/data

CMD ["node", "dist/index.js"]
```

### docker-compose.yml
```yaml
version: '3.8'

services:
  mcp-todo:
    build: .
    volumes:
      - ./data:/app/data
    stdin_open: true
    tty: true
```

**Volume Mount:** Host directory `./data` maps to `/app/data` in container, ensuring SQLite file persists.

## Out of Scope

- Multi-user support or authentication
- Cloud sync or remote storage
- Web UI or REST API (MCP only)
- Task tags, labels, or categories
- Subtasks or task dependencies
- Recurring tasks
- Task attachments or file uploads
- Email notifications
- Complex date parsing beyond the specified formats (today, tomorrow, next week, ISO dates)

## Technical Context

**Key Dependencies:**
- `@modelcontextprotocol/sdk` - Official MCP SDK for Node.js
- `better-sqlite3` - SQLite driver for Node.js
- Date parsing library (e.g., `chrono-node` or `date-fns`) for flexible date input

**Project Structure:**
```
/
├── src/
│   ├── index.ts           # CLI entry point
│   ├── mcp-server.ts      # MCP server setup
│   ├── db.ts              # SQLite database operations
│   ├── commands/          # CLI command handlers
│   └── utils/             # Date parsing, validation
├── Dockerfile
├── docker-compose.yml
├── package.json
├── tsconfig.json
└── data/                  # Git-ignored, created on first run
    └── todo.db
```

**Risk Level:** LOW

**Implementation Notes:**
- The MCP server should run on stdio (standard input/output) for Claude Code integration
- CLI commands parse arguments using a simple argument parser (minimist or yargs)
- Date parsing should fail gracefully with clear error messages for unrecognized formats
- All user-facing output should be human-readable (not JSON) for CLI commands
- MCP tool responses should always be valid JSON

---

[X] Reviewed
