import { NextRequest, NextResponse } from 'next/server';
import { authenticateRequest } from '@/src/lib/auth-server.ts';
import { createTodo } from '@/src/db/queries.ts';
import type { TodoCategory, TodoPriority } from '@/src/lib/types.ts';

const VALID_PRIORITIES: TodoPriority[] = ['low', 'medium', 'high'];
const VALID_CATEGORIES: TodoCategory[] = [
  'Career',
  'Health',
  'Learning',
  'Finance',
  'Creative',
  'Personal',
];

export async function POST(req: NextRequest) {
  const user = await authenticateRequest(req);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    if (!title || title.length > 200) {
      return NextResponse.json(
        { error: 'Task title is required and must be under 200 characters.' },
        { status: 400 }
      );
    }

    const priority: TodoPriority = VALID_PRIORITIES.includes(body.priority)
      ? body.priority
      : 'medium';
    const category: TodoCategory = VALID_CATEGORIES.includes(body.category)
      ? body.category
      : 'Personal';
    const dueDate =
      typeof body.dueDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.dueDate)
        ? body.dueDate
        : new Date().toISOString().slice(0, 10);

    const linkedTargetId =
      typeof body.linkedTargetId === 'number' && Number.isInteger(body.linkedTargetId)
        ? body.linkedTargetId
        : null;

    const created = await createTodo(user.id, {
      title,
      notes: typeof body.notes === 'string' ? body.notes.slice(0, 800) : '',
      priority,
      category,
      dueDate,
      linkedTargetId,
    });

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to create task.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
