import { timestamp, pgTable, text, primaryKey, json } from "drizzle-orm/pg-core";
import { nanoid } from "nanoid";

// Message role enum type
export enum MessageRole {
  USER = "user",
  ASSISTANT = "assistant",
  TOOL = "tool"
}

export const chats = pgTable('chats', {
  id: text('id').primaryKey().notNull().$defaultFn(() => nanoid()),
  userId: text('user_id').notNull(),
  title: text('title').notNull().default('New Chat'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const messages = pgTable('messages', {
  id: text('id').primaryKey().notNull().$defaultFn(() => nanoid()),
  chatId: text('chat_id').notNull().references(() => chats.id, { onDelete: 'cascade' }),
  role: text('role').notNull(), // user, assistant, or tool
  parts: json('parts').notNull(), // Store parts as JSON in the database
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Types for structured message content
export type MessagePart = {
  type: string;
  text?: string;
  toolCallId?: string;
  toolName?: string;
  args?: any;
  result?: any;
  [key: string]: any;
};

export type Attachment = {
  type: string;
  [key: string]: any;
};

export type Chat = typeof chats.$inferSelect;
export type Message = typeof messages.$inferSelect;
export type DBMessage = {
  id: string;
  chatId: string;
  role: string;
  parts: MessagePart[];
  createdAt: Date;
};

// MCP Servers table - Store MCP server configurations
export const mcpServers = pgTable('mcp_servers', {
  id: text('id').primaryKey().notNull().$defaultFn(() => nanoid()),
  userId: text('user_id').notNull(),
  name: text('name').notNull(),
  url: text('url').notNull(),
  type: text('type').notNull(), // 'sse' or 'stdio'
  command: text('command'),
  args: json('args'), // array of arguments for stdio
  env: json('env'), // array of key-value pairs for environment variables
  headers: json('headers'), // array of key-value pairs for HTTP headers
  description: text('description'),
  status: text('status').default('disconnected'), // 'disconnected', 'connecting', 'connected', 'error'
  errorMessage: text('error_message'),
  sandboxUrl: text('sandbox_url'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Workflows table - Store workflow definitions (sequences of tool calls)
export const workflows = pgTable('workflows', {
  id: text('id').primaryKey().notNull().$defaultFn(() => nanoid()),
  userId: text('user_id').notNull(),
  name: text('name').notNull(),
  description: text('description'),
  steps: json('steps').notNull(), // array of workflow steps with tool calls
  isActive: json('is_active').default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Tool Executions table - Store execution results from tool calls
export const toolExecutions = pgTable('tool_executions', {
  id: text('id').primaryKey().notNull().$defaultFn(() => nanoid()),
  chatId: text('chat_id').references(() => chats.id, { onDelete: 'cascade' }),
  messageId: text('message_id').references(() => messages.id, { onDelete: 'cascade' }),
  workflowId: text('workflow_id').references(() => workflows.id, { onDelete: 'set null' }),
  toolName: text('tool_name').notNull(),
  toolArgs: json('tool_args'), // arguments passed to the tool
  result: json('result'), // result returned by the tool
  status: text('status').notNull(), // 'pending', 'running', 'success', 'error'
  errorMessage: text('error_message'),
  duration: json('duration'), // execution time in milliseconds
  createdAt: timestamp('created_at').defaultNow().notNull(),
  completedAt: timestamp('completed_at'),
});

// User-selected MCP servers (many-to-many relationship)
export const userSelectedMcpServers = pgTable('user_selected_mcp_servers', {
  userId: text('user_id').notNull(),
  mcpServerId: text('mcp_server_id').notNull().references(() => mcpServers.id, { onDelete: 'cascade' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => ({
  pk: primaryKey({ columns: [table.userId, table.mcpServerId] }),
}));

// Export types
export type MCPServer = typeof mcpServers.$inferSelect;
export type Workflow = typeof workflows.$inferSelect;
export type ToolExecution = typeof toolExecutions.$inferSelect;
export type UserSelectedMcpServer = typeof userSelectedMcpServers.$inferSelect; 