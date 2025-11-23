import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { mcpServers, userSelectedMcpServers } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import { nanoid } from 'nanoid';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// GET /api/mcp-servers - List all MCP servers for a user
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json(
        { error: 'userId is required' },
        { status: 400 }
      );
    }

    // Get all servers for the user
    const servers = await db
      .select()
      .from(mcpServers)
      .where(eq(mcpServers.userId, userId));

    // Get selected servers
    const selectedServers = await db
      .select()
      .from(userSelectedMcpServers)
      .where(eq(userSelectedMcpServers.userId, userId));

    return NextResponse.json({
      servers,
      selectedServerIds: selectedServers.map(s => s.mcpServerId),
    });
  } catch (error) {
    console.error('Error fetching MCP servers:', error);
    return NextResponse.json(
      { error: 'Failed to fetch MCP servers' },
      { status: 500 }
    );
  }
}

// POST /api/mcp-servers - Create a new MCP server
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      userId,
      name,
      url,
      type,
      command,
      args,
      env,
      headers,
      description,
    } = body;

    if (!userId || !name || !type) {
      return NextResponse.json(
        { error: 'userId, name, and type are required' },
        { status: 400 }
      );
    }

    if (type === 'sse' && !url) {
      return NextResponse.json(
        { error: 'url is required for SSE transport' },
        { status: 400 }
      );
    }

    if (type === 'stdio' && (!command || !args || args.length === 0)) {
      return NextResponse.json(
        { error: 'command and args are required for stdio transport' },
        { status: 400 }
      );
    }

    const id = nanoid();
    const now = new Date();

    const [newServer] = await db
      .insert(mcpServers)
      .values({
        id,
        userId,
        name,
        url: url || '',
        type,
        command,
        args,
        env,
        headers,
        description,
        status: 'disconnected',
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    return NextResponse.json(newServer, { status: 201 });
  } catch (error) {
    console.error('Error creating MCP server:', error);
    return NextResponse.json(
      { error: 'Failed to create MCP server' },
      { status: 500 }
    );
  }
}
