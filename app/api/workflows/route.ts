import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { workflows } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import { nanoid } from 'nanoid';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// GET /api/workflows - List all workflows for a user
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

    const userWorkflows = await db
      .select()
      .from(workflows)
      .where(eq(workflows.userId, userId))
      .orderBy(workflows.createdAt);

    return NextResponse.json({ workflows: userWorkflows });
  } catch (error) {
    console.error('Error fetching workflows:', error);
    return NextResponse.json(
      { error: 'Failed to fetch workflows' },
      { status: 500 }
    );
  }
}

// POST /api/workflows - Create a new workflow
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId, name, description, steps, isActive } = body;

    if (!userId || !name || !steps) {
      return NextResponse.json(
        { error: 'userId, name, and steps are required' },
        { status: 400 }
      );
    }

    if (!Array.isArray(steps)) {
      return NextResponse.json(
        { error: 'steps must be an array' },
        { status: 400 }
      );
    }

    const id = nanoid();
    const now = new Date();

    const [newWorkflow] = await db
      .insert(workflows)
      .values({
        id,
        userId,
        name,
        description,
        steps,
        isActive: isActive !== undefined ? isActive : true,
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    return NextResponse.json(newWorkflow, { status: 201 });
  } catch (error) {
    console.error('Error creating workflow:', error);
    return NextResponse.json(
      { error: 'Failed to create workflow' },
      { status: 500 }
    );
  }
}
