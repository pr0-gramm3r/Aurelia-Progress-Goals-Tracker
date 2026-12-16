"use server";

import { authenticateRequest } from '../../src/lib/auth-server.ts';
import { createTodo } from '../../src/db/queries.ts';
import type { TodoCategory, TodoPriority } from '../../src/lib/types.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: corsHeaders });
}

const VALID_PRIORITIES: TodoPriority[] = ['low', 'medium', 'high'];
const VALID_CATEGORIES: TodoCategory[] = [
  'Career',
  'Health',
  'Learning',
  'Finance',
  'Creative',
  'Personal',
];

export async function POST(req: Request) {
  const user = await authenticateRequest(req);
  if (!user) {
    return Response.json({ error: 'Unauthorized' }, { status: 401, headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    if (!title || title.length > 200) {
      return Response.json(
        { error: 'Task title is required and must be under 200 characters.' },
        { status: 400, headers: corsHeaders }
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

    return Response.json(created, { status: 201, headers: corsHeaders });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to create task.';
    return Response.json({ error: message }, { status: 500, headers: corsHeaders });
  }
}
