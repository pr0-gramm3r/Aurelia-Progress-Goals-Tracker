import { NextRequest, NextResponse } from 'next/server';
import { authenticateRequest } from '@/src/lib/auth-server.ts';
import { createPrivateNote } from '@/src/db/queries.ts';
import type { NoteCategory } from '@/src/lib/types.ts';

const VALID_CATEGORIES: NoteCategory[] = [
  'Personal',
  'Strategy',
  'Reflections',
  'Ideas',
  'Vault',
];

export async function POST(req: NextRequest) {
  const user = await authenticateRequest(req);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const content = typeof body.content === 'string' ? body.content : '';

    if (!title || title.length > 180) {
      return NextResponse.json(
        { error: 'Note title is required and must be under 180 characters.' },
        { status: 400 }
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

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to create private note.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
