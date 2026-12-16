import { authenticateRequest } from '../../../src/lib/auth-server.ts';

export async function GET(req: Request) {
  const user = await authenticateRequest(req);
  if (!user) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }
  return Response.json({ user });
}
