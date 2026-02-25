# MCP To-Do Application

A lightweight, Dockerized CLI task management application with Model Context Protocol (MCP) integration for AI assistants like Claude Code.

## Features

- 📝 Simple CLI interface for task management
- 🐳 Fully Dockerized for clean local development
- 🤖 MCP server for AI agent integration
- 💾 SQLite for persistent local storage
- 🔍 Flexible filtering and sorting
- 📅 Natural language date parsing
- 🔎 Keyword search across task titles
- 🗂️ Smart filtering (DONE tasks hidden by default)
- 📦 Auto-archive completed tasks older than 15 days
- ⚡ Auto-escalate stale tasks to High priority
- 📝 Notes field for tracking work done

## Quick Start

### Local Development (without Docker)

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Build the project:**
   ```bash
   npm run build
   ```

3. **Install global command (recommended):**
   ```bash
   sudo npm link
   ```
   This enables you to use `todo` from anywhere instead of `node dist/index.js`.

4. **Use the CLI:**
   ```bash
   # With global command (after npm link)
   todo add "My first task"
   todo list

   # Or without npm link
   node dist/index.js add "My first task"
   node dist/index.js list
   ```

### Docker Setup

1. **Build the Docker image:**
   ```bash
   docker-compose build
   ```

2. **Run the CLI:**
   ```bash
   docker-compose run --rm mcp-todo-cli add "My first task"
   docker-compose run --rm mcp-todo-cli list
   ```

3. **Run the MCP server (for Claude Code integration):**
   ```bash
   docker-compose up mcp-todo-server
   ```

## CLI Usage

> **Note:** After running `sudo npm link`, you can use `todo` instead of `node dist/index.js` for all commands below.

### Commands

#### Add a task
```bash
todo add "Task title" [options]

Options:
  --description, -d <text>    Task description
  --priority, -p <priority>   Priority: High, Medium, Low (default: Medium)
  --due <date>                Due date (ISO format or natural language)
  --notes <text>              Notes about the task

Examples:
  todo add "Fix deployment bug"
  todo add "Review PR" -d "Check auth changes" -p High --due "tomorrow"
  todo add "Deploy to prod" --due "next friday" -p High
  todo add "Investigate issue" --notes "Check AWS credentials first"
```

#### List tasks
```bash
todo list [options]

Options:
  --status, -s <status>       Filter by status: NEEDS_ATTENTION, IN_PROGRESS, DONE
  --priority, -p <priority>   Filter by priority: High, Medium, Low
  --overdue                   Show only overdue tasks
  --sort-by <field>           Sort by: priority, due_date, created_at, updated_at
  --search <keyword>          Search for keyword in task titles (case-insensitive)
  --include-archived          Include archived tasks in results

Examples:
  todo list                                          # Shows active tasks (DONE tasks hidden by default)
  todo list --status DONE                            # Show only DONE tasks
  todo list --status IN_PROGRESS
  todo list --priority High --sort-by due_date
  todo list --overdue
  todo list --search "deployment"                    # Search for tasks with "deployment" in title
  todo list --search "bug" --priority High           # Combine search with filters
  todo list --include-archived                       # Show archived tasks (DONE tasks >15 days old)

Note: DONE tasks are hidden by default unless you use --status DONE. Tasks with DONE status
older than 15 days are automatically archived. Stale tasks (not updated in 7+ days) are
automatically escalated to High priority.
```

#### Update a task
```bash
todo update <task_id> [options]

Options:
  --status, -s <status>       New status
  --priority, -p <priority>   New priority
  --notes <text>              Update notes (replaces existing notes)

Examples:
  todo update 3 --status DONE
  todo update 5 --priority Low
  todo update 2 --status IN_PROGRESS --priority High
  todo update 3 --notes "Fixed by updating IAM policy"
  todo update 7 --status DONE --notes "Completed and deployed"
```

#### Delete a task
```bash
todo delete <task_id>

Example:
  todo delete 5
  # Prompts: "Are you sure you want to delete task 5? (y/n)"
```

#### Get task details
```bash
todo get <task_id>

Example:
  todo get 3
```

## MCP Server Integration

The MCP server exposes 4 tools for AI assistants to interact with your tasks:

### Available MCP Tools

1. **get_tasks** - Retrieve tasks with optional filters
   - Supports: `status`, `priority`, `overdue`, `search`, `include_archived`, `sort_by`
   - Note: DONE tasks are hidden by default unless explicitly filtered
2. **add_task** - Create a new task
   - Supports: `title`, `description`, `priority`, `due_date`, `notes`
3. **update_task_status** - Update a task's status
4. **update_task** - Update any task fields
   - Supports: `status`, `priority`, `description`, `due_date`, `notes`

### Configuring with Claude Code

Add this configuration to your Claude Code config file (`~/.config/claude/claude_desktop_config.json` or platform equivalent):

```json
{
  "mcpServers": {
    "todo": {
      "command": "docker",
      "args": [
        "run",
        "-i",
        "--rm",
        "-v",
        "/path/to/your/data:/app/data",
        "mcp-todo-app",
        "node",
        "dist/mcp-server.js"
      ]
    }
  }
}
```

Replace `/path/to/your/data` with the absolute path to your data directory.

Alternatively, for local development without Docker:

```json
{
  "mcpServers": {
    "todo": {
      "command": "node",
      "args": ["/absolute/path/to/To Do/dist/mcp-server.js"],
      "env": {
        "TODO_DB_PATH": "/absolute/path/to/To Do/data/todo.db"
      }
    }
  }
}
```

## Date Parsing

The app supports flexible date input formats:

- **ISO dates:** `2026-03-01` or `2026-03-01T14:30:00`
- **Relative dates:** `today`, `tomorrow`
- **Relative weeks:** `next week`, `next monday`, `next friday`

Examples:
```bash
todo add "Task" --due "2026-03-15"
todo add "Task" --due "tomorrow"
todo add "Task" --due "next monday"
```

## Smart Features

### Auto-Archive
Completed tasks (status: DONE) older than 15 days are automatically archived when you list tasks. Archived tasks are hidden by default but can be shown with the `--include-archived` flag.

### Priority Escalation
Tasks that haven't been updated for 7+ days are automatically escalated to High priority:
- **NEEDS_ATTENTION** tasks (not picked up for 7+ days)
- **IN_PROGRESS** tasks (stuck for 7+ days)

This helps ensure important tasks don't fall through the cracks.

### Default Filtering
To reduce clutter, DONE tasks are hidden by default in list views. Use `--status DONE` to explicitly view completed tasks.

## Data Storage

Tasks are stored in an SQLite database at `data/todo.db`. This file persists across container restarts when using Docker with volume mounting.

## Development

### Running Tests

```bash
npm test                    # Run all tests
npm test -- --watch         # Run tests in watch mode
npm test -- --coverage      # Run tests with coverage
```

### Uninstalling Global Command

To remove the global `todo` command:
```bash
sudo npm unlink
```

### Project Structure

```
├── src/
│   ├── index.ts              # CLI entry point
│   ├── mcp-server.ts         # MCP server
│   ├── db/
│   │   ├── connection.ts     # Database connection
│   │   └── tasks.ts          # Task CRUD operations
│   ├── cli/
│   │   └── commands.ts       # CLI command handlers
│   └── utils/
│       ├── date-parser.ts    # Date parsing
│       └── validation.ts     # Input validation
├── tests/                    # Test files
├── Dockerfile
├── docker-compose.yml
└── package.json
```

## License

MIT
