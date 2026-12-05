import { NextRequest, NextResponse } from 'next/server';
import { authenticateRequest } from '@/src/lib/auth-server.ts';
import { deletePrivateNote, updatePrivateNote } from '@/src/db/queries.ts';
import type { NoteCategory } from '@/src/lib/types.ts';

const VALID_CATEGORIES: NoteCategory[] = [
  'Personal',
  'Strategy',
  'Reflections',
  'Ideas',
  'Vault',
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
    return NextResponse.json({ error: 'Invalid note ID.' }, { status: 400 });
  }

  try {
    const body = await req.json();
    const payload: Parameters<typeof updatePrivateNote>[2] = {};

    if (typeof body.title === 'string' && body.title.trim().length > 0) {
      payload.title = body.title.slice(0, 180);
    }
    if (typeof body.content === 'string') {
      payload.content = body.content.slice(0, 15000);
    }
    if (VALID_CATEGORIES.includes(body.category)) {
      payload.category = body.category;
    }
    if (typeof body.pinned === 'boolean') {
      payload.pinned = body.pinned;
    }

    const updated = await updatePrivateNote(user.id, id, payload);
    if (!updated) {
      return NextResponse.json({ error: 'Note not found.' }, { status: 404 });
    }
    return NextResponse.json(updated);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to update note.';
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
    return NextResponse.json({ error: 'Invalid note ID.' }, { status: 400 });
  }

  try {
    const removed = await deletePrivateNote(user.id, id);
    if (!removed) {
      return NextResponse.json({ error: 'Note not found.' }, { status: 404 });
    }
    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to delete note.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
