import { NextRequest, NextResponse } from 'next/server';
import { authenticateRequest } from '@/src/lib/auth-server.ts';
import { getWorkspaceData } from '@/src/db/queries.ts';

export async function GET(req: NextRequest) {
  const user = await authenticateRequest(req);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const data = await getWorkspaceData(user.id);
    return NextResponse.json(data);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to load workspace data.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
