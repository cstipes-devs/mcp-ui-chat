# PostgreSQL Database Integration

This document explains the PostgreSQL database integration for persisting agents (MCP servers), workflows, and execution results.

## Overview

The application now supports PostgreSQL database persistence for:
- **MCP Servers/Agents**: Server configurations including SSE and stdio servers
- **Workflows**: Multi-step tool execution sequences
- **Tool Executions**: Results from tool calls and executions

## Database Schema

### Tables

#### `mcp_servers`
Stores MCP server configurations.

| Column | Type | Description |
|--------|------|-------------|
| id | text | Primary key |
| user_id | text | User identifier |
| name | text | Server name |
| url | text | Server URL (for SSE) |
| type | text | Transport type ('sse' or 'stdio') |
| command | text | Command to execute (for stdio) |
| args | json | Command arguments array |
| env | json | Environment variables |
| headers | json | HTTP headers |
| description | text | Server description |
| status | text | Connection status |
| error_message | text | Error message if status is 'error' |
| sandbox_url | text | Sandbox URL for stdio servers |
| created_at | timestamp | Creation timestamp |
| updated_at | timestamp | Last update timestamp |

#### `workflows`
Stores workflow definitions.

| Column | Type | Description |
|--------|------|-------------|
| id | text | Primary key |
| user_id | text | User identifier |
| name | text | Workflow name |
| description | text | Workflow description |
| steps | json | Array of workflow steps |
| is_active | json | Whether workflow is active |
| created_at | timestamp | Creation timestamp |
| updated_at | timestamp | Last update timestamp |

#### `tool_executions`
Stores tool execution results.

| Column | Type | Description |
|--------|------|-------------|
| id | text | Primary key |
| chat_id | text | Associated chat ID |
| message_id | text | Associated message ID |
| workflow_id | text | Associated workflow ID |
| tool_name | text | Name of the tool executed |
| tool_args | json | Arguments passed to the tool |
| result | json | Execution result |
| status | text | Execution status |
| error_message | text | Error message if failed |
| duration | json | Execution duration in ms |
| created_at | timestamp | Start timestamp |
| completed_at | timestamp | Completion timestamp |

#### `user_selected_mcp_servers`
Many-to-many relationship for selected servers.

| Column | Type | Description |
|--------|------|-------------|
| user_id | text | User identifier |
| mcp_server_id | text | MCP server ID (FK) |
| created_at | timestamp | Selection timestamp |

## Setup

### 1. Configure Database

Create a `.env.local` file with your PostgreSQL connection string:

```bash
DATABASE_URL="postgresql://username:password@host:port/database"
```

For Neon serverless PostgreSQL:
```bash
DATABASE_URL="postgresql://user:password@ep-xxx.us-east-2.aws.neon.tech/neondb?sslmode=require"
```

### 2. Run Migrations

Apply the database schema:

```bash
pnpm db:push
```

Or generate and run migrations:

```bash
pnpm db:generate
pnpm db:migrate
```

### 3. View Database (Optional)

Use Drizzle Studio to view and manage your database:

```bash
pnpm db:studio
```

## API Routes

### MCP Servers

#### GET `/api/mcp-servers?userId={userId}`
List all MCP servers for a user.

**Response:**
```json
{
  "servers": [...],
  "selectedServerIds": [...]
}
```

#### POST `/api/mcp-servers`
Create a new MCP server.

**Request Body:**
```json
{
  "userId": "user123",
  "name": "My Server",
  "url": "https://example.com/sse",
  "type": "sse",
  "description": "Optional description"
}
```

#### PUT `/api/mcp-servers/{id}`
Update an MCP server.

#### DELETE `/api/mcp-servers/{id}?userId={userId}`
Delete an MCP server.

#### POST `/api/mcp-servers/selected`
Toggle server selection.

**Request Body:**
```json
{
  "userId": "user123",
  "mcpServerId": "server123",
  "selected": true
}
```

#### PUT `/api/mcp-servers/selected`
Update selected servers (bulk operation).

**Request Body:**
```json
{
  "userId": "user123",
  "mcpServerIds": ["server1", "server2"]
}
```

### Workflows

#### GET `/api/workflows?userId={userId}`
List all workflows for a user.

#### POST `/api/workflows`
Create a new workflow.

**Request Body:**
```json
{
  "userId": "user123",
  "name": "My Workflow",
  "description": "Optional description",
  "steps": [
    {
      "tool": "tool_name",
      "args": {...}
    }
  ]
}
```

#### GET `/api/workflows/{id}?userId={userId}`
Get a specific workflow.

#### PUT `/api/workflows/{id}`
Update a workflow.

#### DELETE `/api/workflows/{id}?userId={userId}`
Delete a workflow.

### Tool Executions

#### GET `/api/tool-executions?userId={userId}&chatId={chatId}`
List tool executions. Supports optional filters: `chatId`, `messageId`, `workflowId`.

#### POST `/api/tool-executions`
Create a tool execution record.

**Request Body:**
```json
{
  "chatId": "chat123",
  "messageId": "msg123",
  "toolName": "get_weather",
  "toolArgs": {"city": "San Francisco"},
  "status": "running"
}
```

#### PUT `/api/tool-executions/{id}`
Update a tool execution (e.g., add result, update status).

#### DELETE `/api/tool-executions/{id}`
Delete a tool execution record.

## Migration from localStorage

Currently, the application uses localStorage for MCP server configuration. To migrate to the database:

### Option 1: Manual Migration
1. Export your current servers from localStorage (use browser dev tools)
2. Use the POST `/api/mcp-servers` endpoint to add each server
3. Use PUT `/api/mcp-servers/selected` to set selected servers

### Option 2: Automatic Migration (Future)
A migration utility can be created to automatically migrate localStorage data to the database.

## Using Database-Backed MCP Servers

The custom hook `useMCPServersDB` in `lib/hooks/use-mcp-servers-db.ts` provides database-backed server management:

```typescript
import { useMCPServersDB } from '@/lib/hooks/use-mcp-servers-db';

function MyComponent() {
  const userId = 'user123'; // Get from auth
  const {
    servers,
    selectedServerIds,
    loading,
    error,
    addServer,
    updateServer,
    deleteServer,
    toggleServerSelection,
  } = useMCPServersDB(userId);

  // Use the hook methods...
}
```

## Integration with Chat API

To log tool executions during chat, update the chat API route:

```typescript
// In app/api/chat/route.ts
import { db } from '@/lib/db';
import { toolExecutions } from '@/lib/db/schema';

// When a tool is executed:
await db.insert(toolExecutions).values({
  id: nanoid(),
  chatId: id,
  messageId: messageId,
  toolName: toolCall.name,
  toolArgs: toolCall.args,
  status: 'running',
  createdAt: new Date(),
});

// After tool completes:
await db.update(toolExecutions)
  .set({
    result: toolResult,
    status: 'success',
    completedAt: new Date(),
  })
  .where(eq(toolExecutions.id, executionId));
```

## Benefits

1. **Persistence**: Data survives browser clears and is accessible across devices
2. **Multi-user**: Each user has their own data, properly isolated
3. **History**: Track all tool executions and workflow runs
4. **Analytics**: Query execution results for insights and debugging
5. **Sharing**: Workflows can be shared between users (future feature)

## Development

### Adding New Fields

1. Update the schema in `lib/db/schema.ts`
2. Generate migration: `pnpm db:generate`
3. Apply migration: `pnpm db:push`
4. Update TypeScript types automatically via Drizzle

### Querying Data

Use Drizzle ORM for type-safe queries:

```typescript
import { db } from '@/lib/db';
import { mcpServers } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

const servers = await db
  .select()
  .from(mcpServers)
  .where(eq(mcpServers.userId, userId));
```

## Troubleshooting

### Connection Issues
- Verify DATABASE_URL is correct
- Check network connectivity to database
- Ensure database allows connections from your IP

### Migration Errors
- Backup data before running migrations
- Check Drizzle logs for specific errors
- Use `pnpm db:push` for development (auto-applies schema)

### Performance
- Add indexes for frequently queried columns
- Use connection pooling (already configured with Neon)
- Consider pagination for large result sets

## Next Steps

1. **Update MCP Context**: Modify `lib/context/mcp-context.tsx` to use the database hook
2. **Add Migration Utility**: Create a script to migrate localStorage to database
3. **Workflow UI**: Build UI for creating and managing workflows
4. **Analytics Dashboard**: Display tool execution statistics
5. **Export/Import**: Allow users to backup and restore their configuration
