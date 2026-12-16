"use server";

import { authenticateRequest } from '../../src/lib/auth-server.ts';
import { createPrivateNote } from '../../src/db/queries.ts';
import type { NoteCategory } from '../../src/lib/types.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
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

export async function POST(req: Request) {
  const user = await authenticateRequest(req);
  if (!user) {
    return Response.json({ error: 'Unauthorized' }, { status: 401, headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const content = typeof body.content === 'string' ? body.content : '';

    if (!title || title.length > 180) {
      return Response.json(
        { error: 'Note title is required and must be under 180 characters.' },
        { status: 400, headers: corsHeaders }
      );
    }

    const category: NoteCategory = VALID_CATEGORIES.includes(body.category)
      ? body.category
      : 'Personal';

    const created = await createPrivateNote(user.id, {
      title,
      content: content.slice(0, 15000),
      category,
      pinned: Boolean(body.pinned),
    });

    return Response.json(created, { status: 201, headers: corsHeaders });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to create private note.';
    return Response.json({ error: message }, { status: 500, headers: corsHeaders });
  }
}
