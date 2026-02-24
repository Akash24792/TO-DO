#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { join } from 'path';
import { initDatabase } from './db/connection';
import { addTask, getTasks, updateTask } from './db/tasks';
import { parseDate } from './utils/date-parser';
import { validateStatus, validatePriority } from './utils/validation';

// Initialize database
const dbPath = process.env.TODO_DB_PATH || join(__dirname, '../data/todo.db');
initDatabase(dbPath);

// Create MCP server
const server = new Server(
  {
    name: 'mcp-todo-server',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Tool: get_tasks
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: 'get_tasks',
        description: 'Get all tasks or filter by status, priority, overdue state, or last updated date',
        inputSchema: {
          type: 'object',
          properties: {
            status: {
              type: 'string',
              enum: ['NEEDS_ATTENTION', 'IN_PROGRESS', 'DONE'],
              description: 'Filter by task status',
            },
            priority: {
              type: 'string',
              enum: ['High', 'Medium', 'Low'],
              description: 'Filter by priority level',
            },
            overdue: {
              type: 'boolean',
              description: 'If true, only return tasks past their due date',
            },
            updated_after: {
              type: 'string',
              description: 'ISO datetime - only return tasks updated after this time',
            },
            sort_by: {
              type: 'string',
              enum: ['priority', 'due_date', 'created_at', 'updated_at'],
              description: 'Field to sort results by (default: created_at descending)',
            },
          },
        },
      },
      {
        name: 'add_task',
        description: 'Create a new task',
        inputSchema: {
          type: 'object',
          properties: {
            title: {
              type: 'string',
              description: 'Task title (required)',
            },
            description: {
              type: 'string',
              description: 'Detailed task description (optional)',
            },
            priority: {
              type: 'string',
              enum: ['High', 'Medium', 'Low'],
              description: 'Priority level (optional, defaults to Medium)',
            },
            due_date: {
              type: 'string',
              description: 'Due date in ISO format or relative (e.g., "tomorrow", "2026-03-15") (optional)',
            },
          },
          required: ['title'],
        },
      },
      {
        name: 'update_task_status',
        description: 'Update the status of an existing task',
        inputSchema: {
          type: 'object',
          properties: {
            task_id: {
              type: 'number',
              description: 'ID of the task to update',
            },
            new_status: {
              type: 'string',
              enum: ['NEEDS_ATTENTION', 'IN_PROGRESS', 'DONE'],
              description: 'New status value',
            },
          },
          required: ['task_id', 'new_status'],
        },
      },
      {
        name: 'update_task',
        description: 'Update task fields (status, priority, description, due_date)',
        inputSchema: {
          type: 'object',
          properties: {
            task_id: {
              type: 'number',
              description: 'ID of the task to update',
            },
            status: {
              type: 'string',
              enum: ['NEEDS_ATTENTION', 'IN_PROGRESS', 'DONE'],
              description: 'New status (optional)',
            },
            priority: {
              type: 'string',
              enum: ['High', 'Medium', 'Low'],
              description: 'New priority (optional)',
            },
            description: {
              type: 'string',
              description: 'New description (optional)',
            },
            due_date: {
              type: 'string',
              description: 'New due date in ISO format or relative (optional)',
            },
          },
          required: ['task_id'],
        },
      },
    ],
  };
});

// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  try {
    switch (request.params.name) {
      case 'get_tasks': {
        const args = request.params.arguments as any;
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

        const tasks = getTasks(filters);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(tasks, null, 2),
            },
          ],
        };
      }

      case 'add_task': {
        const args = request.params.arguments as any;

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

        const task = addTask(taskData);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(task, null, 2),
            },
          ],
        };
      }

      case 'update_task_status': {
        const args = request.params.arguments as any;

        if (!args.task_id) {
          throw new Error('task_id is required');
        }

        if (!args.new_status) {
          throw new Error('new_status is required');
        }

        validateStatus(args.new_status);

        const task = updateTask(args.task_id, { status: args.new_status });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(task, null, 2),
            },
          ],
        };
      }

      case 'update_task': {
        const args = request.params.arguments as any;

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

        const task = updateTask(args.task_id, updateData);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(task, null, 2),
            },
          ],
        };
      }

      default:
        throw new Error(`Unknown tool: ${request.params.name}`);
    }
  } catch (error) {
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(
            {
              error: (error as Error).message,
            },
            null,
            2
          ),
        },
      ],
      isError: true,
    };
  }
});

// Start server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('MCP To-Do server running on stdio');
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
