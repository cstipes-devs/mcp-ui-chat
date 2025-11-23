import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { toolExecutions } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// GET /api/tool-executions/[id] - Get a specific tool execution
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const [execution] = await db
      .select()
      .from(toolExecutions)
      .where(eq(toolExecutions.id, id));

    if (!execution) {
      return NextResponse.json(
        { error: 'Tool execution not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(execution);
  } catch (error) {
    console.error('Error fetching tool execution:', error);
    return NextResponse.json(
      { error: 'Failed to fetch tool execution' },
      { status: 500 }
    );
  }
}

// PUT /api/tool-executions/[id] - Update a tool execution
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { result, status, errorMessage, duration } = body;

    const updateData: any = {};

    if (result !== undefined) updateData.result = result;
    if (status !== undefined) {
      updateData.status = status;
      // Set completedAt when status changes to success or error
      if (status === 'success' || status === 'error') {
        updateData.completedAt = new Date();
      }
    }
    if (errorMessage !== undefined) updateData.errorMessage = errorMessage;
    if (duration !== undefined) updateData.duration = duration;

    const [updatedExecution] = await db
      .update(toolExecutions)
      .set(updateData)
      .where(eq(toolExecutions.id, id))
      .returning();

    if (!updatedExecution) {
      return NextResponse.json(
        { error: 'Tool execution not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(updatedExecution);
  } catch (error) {
    console.error('Error updating tool execution:', error);
    return NextResponse.json(
      { error: 'Failed to update tool execution' },
      { status: 500 }
    );
  }
}

// DELETE /api/tool-executions/[id] - Delete a tool execution
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const [deletedExecution] = await db
      .delete(toolExecutions)
      .where(eq(toolExecutions.id, id))
      .returning();

    if (!deletedExecution) {
      return NextResponse.json(
        { error: 'Tool execution not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting tool execution:', error);
    return NextResponse.json(
      { error: 'Failed to delete tool execution' },
      { status: 500 }
    );
  }
}
