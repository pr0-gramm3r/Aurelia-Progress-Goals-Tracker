import { loginWithNameAndPassword } from '../../../src/lib/auth-server.ts';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const name = typeof body.name === 'string' ? body.name : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!name.trim() || !password) {
      return Response.json(
        { error: 'Please enter both your account name and password.' },
        { status: 400 }
      );
    }

    const normalized = name.trim().toLowerCase();
    if (normalized !== 'ayush' && normalized !== 'divyanshu') {
      return Response.json(
        {
          error:
            'Account not found. Please sign in with "ayush" or "divyanshu".',
        },
        { status: 401 }
      );
    }

    const result = await loginWithNameAndPassword(name, password);
    if (!result) {
      return Response.json(
        {
          error:
            "Oops! That password didn't match. Give it another shot — you've got this!",
        },
        { status: 401 }
      );
    }

    return Response.json(result);
  } catch (error) {
    console.error('Login error:', error);
    return Response.json(
      {
        error:
          'Unable to reach your workspace database right now. Please try again in a moment.',
      },
      { status: 500 }
    );
  }
}
