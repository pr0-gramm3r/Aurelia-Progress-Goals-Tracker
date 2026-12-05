import { NextRequest, NextResponse } from 'next/server';
import { authenticateRequest } from '@/src/lib/auth-server.ts';
import { deleteTodo, updateTodo } from '@/src/db/queries.ts';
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

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await authenticateRequest(req);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id: rawId } = await context.params;
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: 'Invalid task ID.' }, { status: 400 });
  }

  try {
    const body = await req.json();
    const payload: Parameters<typeof updateTodo>[2] = {};

    if (typeof body.title === 'string' && body.title.trim().length > 0) {
      payload.title = body.title.slice(0, 200);
    }
    if (typeof body.notes === 'string') {
      payload.notes = body.notes.slice(0, 800);
    }
    if (typeof body.completed === 'boolean') {
      payload.completed = body.completed;
    }
    if (VALID_PRIORITIES.includes(body.priority)) {
      payload.priority = body.priority;
    }
    if (VALID_CATEGORIES.includes(body.category)) {
      payload.category = body.category;
    }
    if (typeof body.dueDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.dueDate)) {
      payload.dueDate = body.dueDate;
    }
    if (
      body.linkedTargetId === null ||
      (typeof body.linkedTargetId === 'number' &&
        Number.isInteger(body.linkedTargetId))
    ) {
      payload.linkedTargetId = body.linkedTargetId;
    }

    const updated = await updateTodo(user.id, id, payload);
    if (!updated) {
      return NextResponse.json({ error: 'Task not found.' }, { status: 404 });
    }
    return NextResponse.json(updated);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to update task.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await authenticateRequest(req);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id: rawId } = await context.params;
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: 'Invalid task ID.' }, { status: 400 });
  }

  try {
    const removed = await deleteTodo(user.id, id);
    if (!removed) {
      return NextResponse.json({ error: 'Task not found.' }, { status: 404 });
    }
    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to delete task.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
