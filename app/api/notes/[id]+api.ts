import { authenticateRequest } from '../../../src/lib/auth-server.ts';
import { deletePrivateNote, updatePrivateNote } from '../../../src/db/queries.ts';
import type { NoteCategory } from '../../../src/lib/types.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'PATCH, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: corsHeaders });
}

const VALID_CATEGORIES: NoteCategory[] = [
  'Personal',
  'Strategy',
  'Reflections',
  'Ideas',
  'Vault',
];

export async function PATCH(
  req: Request,
  params: Record<string, string>
) {
  const user = await authenticateRequest(req);
  if (!user) {
    return Response.json({ error: 'Unauthorized' }, { status: 401, headers: corsHeaders });
  }

  const id = Number(params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return Response.json({ error: 'Invalid note ID.' }, { status: 400, headers: corsHeaders });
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
      return Response.json({ error: 'Note not found.' }, { status: 404, headers: corsHeaders });
    }
    return Response.json(updated, { headers: corsHeaders });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to update note.';
    return Response.json({ error: message }, { status: 500, headers: corsHeaders });
  }
}

export async function DELETE(
  req: Request,
  params: Record<string, string>
) {
  const user = await authenticateRequest(req);
  if (!user) {
    return Response.json({ error: 'Unauthorized' }, { status: 401, headers: corsHeaders });
  }

  const id = Number(params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return Response.json({ error: 'Invalid note ID.' }, { status: 400, headers: corsHeaders });
  }

  try {
    const removed = await deletePrivateNote(user.id, id);
    if (!removed) {
      return Response.json({ error: 'Note not found.' }, { status: 404, headers: corsHeaders });
    }
    return Response.json({ deleted: true, id }, { headers: corsHeaders });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to delete note.';
    return Response.json({ error: message }, { status: 500, headers: corsHeaders });
  }
}
