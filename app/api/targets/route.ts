import { NextRequest, NextResponse } from 'next/server';
import { authenticateRequest } from '@/src/lib/auth-server.ts';
import { createTarget } from '@/src/db/queries.ts';
import type { TargetCategory, Timeframe } from '@/src/lib/types.ts';

const VALID_TIMEFRAMES: Timeframe[] = ['week', 'month', 'year'];
const VALID_CATEGORIES: TargetCategory[] = [
  'Career',
  'Health',
  'Learning',
  'Finance',
  'Creative',
];

export async function POST(req: NextRequest) {
  const user = await authenticateRequest(req);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    if (!title || title.length > 160) {
      return NextResponse.json(
        { error: 'Target title is required and must be under 160 characters.' },
        { status: 400 }
      );
    }

    const timeframe: Timeframe = VALID_TIMEFRAMES.includes(body.timeframe)
      ? body.timeframe
      : 'week';
    const category: TargetCategory = VALID_CATEGORIES.includes(body.category)
      ? body.category
      : 'Career';
    const targetValue = Number(body.targetValue);
    const currentValue = Number(body.currentValue ?? 0);

    if (!Number.isFinite(targetValue) || targetValue < 1) {
      return NextResponse.json(
        { error: 'Target value must be a positive number.' },
        { status: 400 }
      );
    }

    const deadline =
      typeof body.deadline === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.deadline)
        ? body.deadline
        : new Date().toISOString().slice(0, 10);

    const created = await createTarget(user.id, {
      title,
      description: typeof body.description === 'string' ? body.description : '',
      timeframe,
      category,
      currentValue: Number.isFinite(currentValue) ? Math.max(0, currentValue) : 0,
      targetValue,
      unit: typeof body.unit === 'string' ? body.unit : 'milestones',
      deadline,
    });

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Failed to create target.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
