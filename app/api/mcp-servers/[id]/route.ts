import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { mcpServers } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// GET /api/mcp-servers/[id] - Get a specific MCP server
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json(
        { error: 'userId is required' },
        { status: 400 }
      );
    }

    const [server] = await db
      .select()
      .from(mcpServers)
      .where(and(eq(mcpServers.id, id), eq(mcpServers.userId, userId)));

    if (!server) {
      return NextResponse.json(
        { error: 'MCP server not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(server);
  } catch (error) {
    console.error('Error fetching MCP server:', error);
    return NextResponse.json(
      { error: 'Failed to fetch MCP server' },
      { status: 500 }
    );
  }
}

// PUT /api/mcp-servers/[id] - Update an MCP server
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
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
      status,
      errorMessage,
      sandboxUrl,
    } = body;

    if (!userId) {
      return NextResponse.json(
        { error: 'userId is required' },
        { status: 400 }
      );
    }

    const updateData: any = {
      updatedAt: new Date(),
    };

    if (name !== undefined) updateData.name = name;
    if (url !== undefined) updateData.url = url;
    if (type !== undefined) updateData.type = type;
    if (command !== undefined) updateData.command = command;
    if (args !== undefined) updateData.args = args;
    if (env !== undefined) updateData.env = env;
    if (headers !== undefined) updateData.headers = headers;
    if (description !== undefined) updateData.description = description;
    if (status !== undefined) updateData.status = status;
    if (errorMessage !== undefined) updateData.errorMessage = errorMessage;
    if (sandboxUrl !== undefined) updateData.sandboxUrl = sandboxUrl;

    const [updatedServer] = await db
      .update(mcpServers)
      .set(updateData)
      .where(and(eq(mcpServers.id, id), eq(mcpServers.userId, userId)))
      .returning();

    if (!updatedServer) {
      return NextResponse.json(
        { error: 'MCP server not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(updatedServer);
  } catch (error) {
    console.error('Error updating MCP server:', error);
    return NextResponse.json(
      { error: 'Failed to update MCP server' },
      { status: 500 }
    );
  }
}

// DELETE /api/mcp-servers/[id] - Delete an MCP server
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json(
        { error: 'userId is required' },
        { status: 400 }
      );
    }

    const [deletedServer] = await db
      .delete(mcpServers)
      .where(and(eq(mcpServers.id, id), eq(mcpServers.userId, userId)))
      .returning();

    if (!deletedServer) {
      return NextResponse.json(
        { error: 'MCP server not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting MCP server:', error);
    return NextResponse.json(
      { error: 'Failed to delete MCP server' },
      { status: 500 }
    );
  }
}
