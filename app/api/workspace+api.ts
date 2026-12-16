"use server";

import { authenticateRequest } from '../../src/lib/auth-server.ts';
import { getWorkspaceData } from '../../src/db/queries.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: corsHeaders });
}

export async function GET(req: Request) {
  const user = await authenticateRequest(req);
  if (!user) {
    return Response.json({ error: 'Unauthorized' }, { status: 401, headers: corsHeaders });
  }

  try {
    const data = await getWorkspaceData(user.id);
    return Response.json(data, { headers: corsHeaders });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to load workspace data.';
    return Response.json({ error: message }, { status: 500, headers: corsHeaders });
  }
}
