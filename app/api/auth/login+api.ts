import { loginWithNameAndPassword } from '../../../src/lib/auth-server.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: corsHeaders });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const name = typeof body.name === 'string' ? body.name : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!name.trim() || !password) {
      return Response.json(
        { error: 'Please enter both your account name and password.' },
        { status: 400, headers: corsHeaders }
      );
    }

    const normalized = name.trim().toLowerCase();
    if (normalized !== 'ayush' && normalized !== 'divyanshu') {
      return Response.json(
        {
          error:
            'Account not found. Please sign in with "ayush" or "divyanshu".',
        },
        { status: 401, headers: corsHeaders }
      );
    }

    const result = await loginWithNameAndPassword(name, password);
    if (!result) {
      return Response.json(
        {
          error:
            "Oops! That password didn't match. Give it another shot — you've got this!",
        },
        { status: 401, headers: corsHeaders }
      );
    }

    return Response.json(result, { headers: corsHeaders });
  } catch (error) {
    console.error('Login error:', error);
    return Response.json(
      {
        error:
          'Unable to reach your workspace database right now. Please try again in a moment.',
      },
      { status: 500, headers: corsHeaders }
    );
  }
}
