import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { userSelectedMcpServers } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// POST /api/mcp-servers/selected - Toggle server selection
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId, mcpServerId, selected } = body;

    if (!userId || !mcpServerId) {
      return NextResponse.json(
        { error: 'userId and mcpServerId are required' },
        { status: 400 }
      );
    }

    if (selected) {
      // Add to selected servers
      await db
        .insert(userSelectedMcpServers)
        .values({
          userId,
          mcpServerId,
          createdAt: new Date(),
        })
        .onConflictDoNothing();
    } else {
      // Remove from selected servers
      await db
        .delete(userSelectedMcpServers)
        .where(
          and(
            eq(userSelectedMcpServers.userId, userId),
            eq(userSelectedMcpServers.mcpServerId, mcpServerId)
          )
        );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error toggling server selection:', error);
    return NextResponse.json(
      { error: 'Failed to toggle server selection' },
      { status: 500 }
    );
  }
}

// PUT /api/mcp-servers/selected - Update selected servers (bulk operation)
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId, mcpServerIds } = body;

    if (!userId || !Array.isArray(mcpServerIds)) {
      return NextResponse.json(
        { error: 'userId and mcpServerIds array are required' },
        { status: 400 }
      );
    }

    // Delete all existing selections for this user
    await db
      .delete(userSelectedMcpServers)
      .where(eq(userSelectedMcpServers.userId, userId));

    // Insert new selections
    if (mcpServerIds.length > 0) {
      await db.insert(userSelectedMcpServers).values(
        mcpServerIds.map((mcpServerId) => ({
          userId,
          mcpServerId,
          createdAt: new Date(),
        }))
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error updating selected servers:', error);
    return NextResponse.json(
      { error: 'Failed to update selected servers' },
      { status: 500 }
    );
  }
}
