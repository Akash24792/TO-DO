# MCP To-Do Application

A lightweight, Dockerized CLI task management application with Model Context Protocol (MCP) integration for AI assistants like Claude Code.

## Features

- 📝 Simple CLI interface for task management
- 🐳 Fully Dockerized for clean local development
- 🤖 MCP server for AI agent integration
- 💾 SQLite for persistent local storage
- 🔍 Flexible filtering and sorting
- 📅 Natural language date parsing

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

3. **Use the CLI:**
   ```bash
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

### Commands

#### Add a task
```bash
node dist/index.js add "Task title" [options]

Options:
  --description, -d <text>    Task description
  --priority, -p <priority>   Priority: High, Medium, Low (default: Medium)
  --due <date>                Due date (ISO format or natural language)

Examples:
  node dist/index.js add "Fix deployment bug"
  node dist/index.js add "Review PR" -d "Check auth changes" -p High --due "tomorrow"
  node dist/index.js add "Deploy to prod" --due "next friday" -p High
```

#### List tasks
```bash
node dist/index.js list [options]

Options:
  --status, -s <status>       Filter by status: NEEDS_ATTENTION, IN_PROGRESS, DONE
  --priority, -p <priority>   Filter by priority: High, Medium, Low
  --overdue                   Show only overdue tasks
  --sort-by <field>           Sort by: priority, due_date, created_at, updated_at

Examples:
  node dist/index.js list
  node dist/index.js list --status IN_PROGRESS
  node dist/index.js list --priority High --sort-by due_date
  node dist/index.js list --overdue
```

#### Update a task
```bash
node dist/index.js update <task_id> [options]

Options:
  --status, -s <status>       New status
  --priority, -p <priority>   New priority

Examples:
  node dist/index.js update 3 --status DONE
  node dist/index.js update 5 --priority Low
  node dist/index.js update 2 --status IN_PROGRESS --priority High
```

#### Delete a task
```bash
node dist/index.js delete <task_id>

Example:
  node dist/index.js delete 5
  # Prompts: "Are you sure you want to delete task 5? (y/n)"
```

#### Get task details
```bash
node dist/index.js get <task_id>

Example:
  node dist/index.js get 3
```

## MCP Server Integration

The MCP server exposes 4 tools for AI assistants to interact with your tasks:

### Available MCP Tools

1. **get_tasks** - Retrieve tasks with optional filters
2. **add_task** - Create a new task
3. **update_task_status** - Update a task's status
4. **update_task** - Update any task fields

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
node dist/index.js add "Task" --due "2026-03-15"
node dist/index.js add "Task" --due "tomorrow"
node dist/index.js add "Task" --due "next monday"
```

## Data Storage

Tasks are stored in an SQLite database at `data/todo.db`. This file persists across container restarts when using Docker with volume mounting.

## Development

### Running Tests

```bash
npm test                    # Run all tests
npm test -- --watch         # Run tests in watch mode
npm test -- --coverage      # Run tests with coverage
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
