#!/usr/bin/env node

import minimist from 'minimist';
import { join } from 'path';
import { initDatabase } from './db/connection';
import {
  handleAdd,
  handleList,
  handleUpdate,
  handleDelete,
  handleGet,
  formatTaskForDisplay,
  formatTaskListForDisplay
} from './cli/commands';

// Initialize database
const dbPath = process.env.TODO_DB_PATH || join(__dirname, '../data/todo.db');
initDatabase(dbPath);

async function main() {
  const args = minimist(process.argv.slice(2), {
    string: ['description', 'priority', 'due', 'status', 'sort-by', 'search', 'notes'],
    boolean: ['overdue', 'help', 'include-archived'],
    alias: {
      d: 'description',
      p: 'priority',
      s: 'status',
      h: 'help'
    }
  });

  const command = args._[0];
  const subArgs = args._.slice(1);

  try {
    switch (command) {
      case 'add': {
        const title = subArgs.join(' ');
        const task = handleAdd(title, args as any);
        console.log('Task created successfully:');
        console.log(formatTaskForDisplay(task));
        break;
      }

      case 'list': {
        const tasks = handleList(args as any);
        console.log(formatTaskListForDisplay(tasks));
        break;
      }

      case 'update': {
        const taskId = parseInt(subArgs[0], 10);
        if (isNaN(taskId)) {
          throw new Error('Invalid task ID');
        }
        const task = handleUpdate(taskId, args as any);
        console.log('Task updated successfully:');
        console.log(formatTaskForDisplay(task));
        break;
      }

      case 'delete': {
        const taskId = parseInt(subArgs[0], 10);
        if (isNaN(taskId)) {
          throw new Error('Invalid task ID');
        }
        await handleDelete(taskId);
        console.log(`Task ${taskId} deleted successfully`);
        break;
      }

      case 'get': {
        const taskId = parseInt(subArgs[0], 10);
        if (isNaN(taskId)) {
          throw new Error('Invalid task ID');
        }
        const task = handleGet(taskId);
        console.log(formatTaskForDisplay(task));
        break;
      }

      case 'help':
      case undefined:
        printHelp();
        break;

      default:
        console.error(`Unknown command: ${command}`);
        printHelp();
        process.exit(1);
    }
  } catch (error) {
    console.error('Error:', (error as Error).message);
    process.exit(1);
  }
}

function printHelp() {
  console.log(`
MCP To-Do CLI

Usage: todo <command> [options]

Commands:
  add "<title>" [options]     Create a new task
  list [options]              List tasks
  update <id> [options]       Update a task
  delete <id>                 Delete a task
  get <id>                    Show task details
  help                        Show this help message

Options:
  --description, -d <text>    Task description
  --priority, -p <priority>   Priority: High, Medium, Low
  --due <date>                Due date (ISO format or "tomorrow", "next week", etc.)
  --status, -s <status>       Status: NEEDS_ATTENTION, IN_PROGRESS, DONE
  --notes <text>              Task notes (add/update)
  --overdue                   Filter overdue tasks (list only)
  --search <keyword>          Search tasks by title (list only)
  --include-archived          Include archived tasks (list only)
  --sort-by <field>           Sort by: priority, due_date, created_at, updated_at

Examples:
  todo add "Fix deployment bug"
  todo add "Review PR" --description "Check auth changes" --priority High --due "next friday"
  todo add "Deploy feature" --notes "Remember to update configs"
  todo list
  todo list --status IN_PROGRESS --sort-by due_date
  todo list --search "deploy"
  todo list --include-archived
  todo update 3 --status DONE
  todo update 3 --notes "Updated notes"
  todo delete 5
  todo get 3
`);
}

main();
