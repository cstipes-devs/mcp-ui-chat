import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { toolExecutions, chats } from '@/lib/db/schema';
import { eq, and, desc } from 'drizzle-orm';
import { nanoid } from 'nanoid';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// GET /api/tool-executions - List tool executions
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    const chatId = searchParams.get('chatId');
    const messageId = searchParams.get('messageId');
    const workflowId = searchParams.get('workflowId');

    if (!userId) {
      return NextResponse.json(
        { error: 'userId is required' },
        { status: 400 }
      );
    }

    // Build query conditions
    const conditions = [eq(chats.userId, userId)];
    if (chatId) conditions.push(eq(toolExecutions.chatId, chatId));
    if (messageId) conditions.push(eq(toolExecutions.messageId, messageId));
    if (workflowId) conditions.push(eq(toolExecutions.workflowId, workflowId));

    const results = await db
      .select({
        execution: toolExecutions,
      })
      .from(toolExecutions)
      .leftJoin(chats, eq(toolExecutions.chatId, chats.id))
      .where(and(...conditions))
      .orderBy(desc(toolExecutions.createdAt))
      .limit(100);

    return NextResponse.json({
      executions: results.map(r => r.execution),
    });
  } catch (error) {
    console.error('Error fetching tool executions:', error);
    return NextResponse.json(
      { error: 'Failed to fetch tool executions' },
      { status: 500 }
    );
  }
}

// POST /api/tool-executions - Create a new tool execution record
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      chatId,
      messageId,
      workflowId,
      toolName,
      toolArgs,
      result,
      status,
      errorMessage,
      duration,
    } = body;

    if (!toolName || !status) {
      return NextResponse.json(
        { error: 'toolName and status are required' },
        { status: 400 }
      );
    }

    const id = nanoid();
    const now = new Date();

    const [newExecution] = await db
      .insert(toolExecutions)
      .values({
        id,
        chatId,
        messageId,
        workflowId,
        toolName,
        toolArgs,
        result,
        status,
        errorMessage,
        duration,
        createdAt: now,
        completedAt: status === 'success' || status === 'error' ? now : null,
      })
      .returning();

    return NextResponse.json(newExecution, { status: 201 });
  } catch (error) {
    console.error('Error creating tool execution:', error);
    return NextResponse.json(
      { error: 'Failed to create tool execution' },
      { status: 500 }
    );
  }
}
