import { authenticateRequest } from '../../../src/lib/auth-server.ts';
import { deleteTarget, updateTarget } from '../../../src/db/queries.ts';
import type { TargetCategory, Timeframe } from '../../../src/lib/types.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'PATCH, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: corsHeaders });
}

const VALID_TIMEFRAMES: Timeframe[] = ['week', 'month', 'year'];
const VALID_CATEGORIES: TargetCategory[] = [
  'Career',
  'Health',
  'Learning',
  'Finance',
  'Creative',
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
    return Response.json({ error: 'Invalid target ID.' }, { status: 400, headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const payload: Parameters<typeof updateTarget>[2] = {};

    if (typeof body.title === 'string' && body.title.trim().length > 0) {
      payload.title = body.title.slice(0, 160);
    }
    if (typeof body.description === 'string') {
      payload.description = body.description.slice(0, 600);
    }
    if (VALID_TIMEFRAMES.includes(body.timeframe)) {
      payload.timeframe = body.timeframe;
    }
    if (VALID_CATEGORIES.includes(body.category)) {
      payload.category = body.category;
    }
    if (typeof body.currentValue === 'number' && Number.isFinite(body.currentValue)) {
      payload.currentValue = Math.max(0, body.currentValue);
    }
    if (typeof body.targetValue === 'number' && Number.isFinite(body.targetValue)) {
      payload.targetValue = Math.max(1, body.targetValue);
    }
    if (typeof body.unit === 'string') {
      payload.unit = body.unit.slice(0, 40);
    }
    if (typeof body.deadline === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.deadline)) {
      payload.deadline = body.deadline;
    }
    if (typeof body.achieved === 'boolean') {
      payload.achieved = body.achieved;
    }

    const updated = await updateTarget(user.id, id, payload);
    if (!updated) {
      return Response.json({ error: 'Target not found.' }, { status: 404, headers: corsHeaders });
    }
    return Response.json(updated, { headers: corsHeaders });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to update target.';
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
    return Response.json({ error: 'Invalid target ID.' }, { status: 400, headers: corsHeaders });
  }

  try {
    const removed = await deleteTarget(user.id, id);
    if (!removed) {
      return Response.json({ error: 'Target not found.' }, { status: 404, headers: corsHeaders });
    }
    return Response.json({ deleted: true, id }, { headers: corsHeaders });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to delete target.';
    return Response.json({ error: message }, { status: 500, headers: corsHeaders });
  }
}
