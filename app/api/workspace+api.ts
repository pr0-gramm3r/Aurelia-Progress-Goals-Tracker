"use server";

import { authenticateRequest } from '../../src/lib/auth-server.ts';
import { getWorkspaceData } from '../../src/db/queries.ts';

export async function GET(req: Request) {
  const user = await authenticateRequest(req);
  if (!user) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const data = await getWorkspaceData(user.id);
    return Response.json(data);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to load workspace data.';
    return Response.json({ error: message }, { status: 500 });
  }
}
