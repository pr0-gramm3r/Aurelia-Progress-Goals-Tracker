import {
  authenticateRequest,
  changeUserPassword,
} from '../../../src/lib/auth-server.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: corsHeaders });
}

export async function POST(req: Request) {
  const user = await authenticateRequest(req);
  if (!user) {
    return Response.json({ error: 'Unauthorized' }, { status: 401, headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const currentPassword =
      typeof body.currentPassword === 'string' ? body.currentPassword : '';
    const newPassword =
      typeof body.newPassword === 'string' ? body.newPassword : '';

    if (!currentPassword || !newPassword) {
      return Response.json(
        { error: 'Both current password and new password are required.' },
        { status: 400, headers: corsHeaders }
      );
    }

    const result = await changeUserPassword(
      user.id,
      currentPassword,
      newPassword
    );
    if (!result.ok) {
      return Response.json(
        { error: result.error || 'Could not change password.' },
        { status: 400, headers: corsHeaders }
      );
    }

    return Response.json({ updated: true }, { headers: corsHeaders });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to change password.';
    return Response.json({ error: message }, { status: 500, headers: corsHeaders });
  }
}
