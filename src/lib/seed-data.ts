import type {
  ActivityDay,
  NoteCategory,
  PrivateNoteItem,
  TargetCategory,
  TargetItem,
  Timeframe,
  TodoCategory,
  TodoItem,
  TodoPriority,
  WorkspaceData,
} from './types.ts';

function formatOffsetDate(offsetDays: number): string {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + offsetDays);
  return date.toISOString().slice(0, 10);
}

export function getTodayISO(): string {
  return formatOffsetDate(0);
}

export interface SeedTargetInput {
  title: string;
  description: string;
  timeframe: Timeframe;
  category: TargetCategory;
  currentValue: number;
  targetValue: number;
  unit: string;
  deadline: string;
  achieved: boolean;
}

export interface SeedTodoInput {
  title: string;
  notes: string;
  completed: boolean;
  priority: TodoPriority;
  category: TodoCategory;
  dueDate: string;
  linkedTargetIndex?: number;
}

export interface SeedNoteInput {
  title: string;
  content: string;
  category: NoteCategory;
  pinned: boolean;
}

export function buildSeedInputs(): {
  targets: SeedTargetInput[];
  todos: SeedTodoInput[];
  notes: SeedNoteInput[];
  activity: ActivityDay[];
} {
  const seedTargets: SeedTargetInput[] = [
    {
      title: 'Deep Focus Engineering Blocks',
      description: 'Complete uninterrupted 90-minute architecture and coding sessions.',
      timeframe: 'week',
      category: 'Career',
      currentValue: 5,
      targetValue: 5,
      unit: 'sessions',
      deadline: formatOffsetDate(3),
      achieved: true,
    },
    {
      title: 'Zone 2 Cardio & Mobility',
      description: 'Maintain consistent cardiovascular conditioning throughout the week.',
      timeframe: 'week',
      category: 'Health',
      currentValue: 3,
      targetValue: 4,
      unit: 'workouts',
      deadline: formatOffsetDate(3),
      achieved: false,
    },
    {
      title: 'Systems Design Reading Notes',
      description: 'Summarize core chapters on distributed databases and consensus.',
      timeframe: 'week',
      category: 'Learning',
      currentValue: 4,
      targetValue: 5,
      unit: 'chapters',
      deadline: formatOffsetDate(2),
      achieved: false,
    },
    {
      title: 'Ship Q4 Portfolio Redesign',
      description: 'Design, build, and benchmark the new case-study presentation.',
      timeframe: 'month',
      category: 'Creative',
      currentValue: 7,
      targetValue: 8,
      unit: 'milestones',
      deadline: formatOffsetDate(18),
      achieved: false,
    },
    {
      title: 'Zero-Waste Monthly Budget Audit',
      description: 'Review subscriptions, automate savings transfers, and log investments.',
      timeframe: 'month',
      category: 'Finance',
      currentValue: 4,
      targetValue: 4,
      unit: 'checkpoints',
      deadline: formatOffsetDate(22),
      achieved: true,
    },
    {
      title: 'Strength Progression Cycle',
      description: 'Log structured strength training sessions with progressive overload.',
      timeframe: 'month',
      category: 'Health',
      currentValue: 13,
      targetValue: 16,
      unit: 'sessions',
      deadline: formatOffsetDate(25),
      achieved: false,
    },
    {
      title: 'Publish 12 Technical Essays',
      description: 'Write long-form engineering and product craft essays across the year.',
      timeframe: 'year',
      category: 'Creative',
      currentValue: 10,
      targetValue: 12,
      unit: 'essays',
      deadline: formatOffsetDate(27),
      achieved: false,
    },
    {
      title: 'Annual Index Savings Target',
      description: 'Automate monthly transfers toward long-term reserve allocation.',
      timeframe: 'year',
      category: 'Finance',
      currentValue: 12,
      targetValue: 12,
      unit: 'months',
      deadline: formatOffsetDate(27),
      achieved: true,
    },
    {
      title: 'Master Full-Stack Cloud Architecture',
      description: 'Complete hands-on production deployments, SQL tuning, and observability.',
      timeframe: 'year',
      category: 'Learning',
      currentValue: 9,
      targetValue: 10,
      unit: 'projects',
      deadline: formatOffsetDate(27),
      achieved: false,
    },
    {
      title: 'Lead Two Flagship Product Launches',
      description: 'Own end-to-end architecture, performance budgets, and launch metrics.',
      timeframe: 'year',
      category: 'Career',
      currentValue: 2,
      targetValue: 2,
      unit: 'launches',
      deadline: formatOffsetDate(27),
      achieved: true,
    },
  ];

  const seedTodos: SeedTodoInput[] = [
    {
      title: 'Finalize database query indexes for dashboard stats',
      notes: 'Verify composite index on activity logs and measure response latency.',
      completed: true,
      priority: 'high',
      category: 'Career',
      dueDate: formatOffsetDate(0),
      linkedTargetIndex: 0,
    },
    {
      title: 'Complete 45-minute evening Zone 2 run',
      notes: 'Keep heart rate steady between 135 and 145 bpm.',
      completed: false,
      priority: 'medium',
      category: 'Health',
      dueDate: formatOffsetDate(0),
      linkedTargetIndex: 1,
    },
    {
      title: 'Write chapter 5 summary on Raft log replication',
      notes: 'Diagram leader election edge cases and append-entries flow.',
      completed: false,
      priority: 'high',
      category: 'Learning',
      dueDate: formatOffsetDate(1),
      linkedTargetIndex: 2,
    },
    {
      title: 'Polish interactive chart transitions and responsive breakpoints',
      notes: 'Audit tablet and 1440px desktop spacing across all routes.',
      completed: true,
      priority: 'medium',
      category: 'Creative',
      dueDate: formatOffsetDate(-1),
      linkedTargetIndex: 3,
    },
    {
      title: 'Rebalance Q4 savings allocation and archive receipts',
      notes: 'Confirm automated monthly transfer settled without issues.',
      completed: true,
      priority: 'low',
      category: 'Finance',
      dueDate: formatOffsetDate(-2),
      linkedTargetIndex: 4,
    },
    {
      title: 'Draft outline for Essay #11 on spatial UI craft',
      notes: 'Include examples of glass depth, lighting restraint, and motion timing.',
      completed: false,
      priority: 'medium',
      category: 'Creative',
      dueDate: formatOffsetDate(2),
      linkedTargetIndex: 6,
    },
    {
      title: 'Review weekly target milestones before Sunday planning',
      notes: 'Carry over any unfinished items and calibrate next week workload.',
      completed: false,
      priority: 'low',
      category: 'Personal',
      dueDate: formatOffsetDate(3),
    },
  ];

  const seedNotes: SeedNoteInput[] = [
    {
      title: '2027 Career Roadmap & Compensation Targets',
      content:
        'Focus on staff-level architecture ownership by Q2 2027.\n\nKey leverage areas:\n1. Lead the real-time analytics platform rewrite end to end.\n2. Mentor two mid-level engineers through their senior promotion packets.\n3. Target total compensation band adjustment +22% at annual review.',
      category: 'Strategy',
      pinned: true,
    },
    {
      title: 'Personal Reflection — December Energy Audit',
      content:
        'Morning deep work between 07:30 and 10:30 consistently generates 80% of meaningful output.\n\nEnergy drains to eliminate:\n- Checking notifications before finishing the first focus block.\n- Late evening screen time past 22:30.\n\nKeep protecting Sunday evening planning ritual.',
      category: 'Reflections',
      pinned: true,
    },
    {
      title: 'Private Venture Concept — Ambient Workspace OS',
      content:
        'Working thesis: Personal productivity tools feel sterile and stressful. Combining calm atmospheric depth, crystal-clear visual progress loops, and zero-friction private journaling creates daily emotional pull.\n\nNext validation step: Share prototype with 15 founders and designers for candid feedback.',
      category: 'Ideas',
      pinned: false,
    },
    {
      title: 'Emergency Reserve & Account Recovery Checklist',
      content:
        'Primary emergency fund threshold: 9 months of core living expenses (reached 100%).\nHardware backup keys verified and stored offline.\nAnnual security audit scheduled for January 15.',
      category: 'Vault',
      pinned: false,
    },
  ];

  // Deterministic 84-day activity curve so charts & heatmap look authentic and never flicker on hydration
  const activity: ActivityDay[] = [];
  for (let i = 83; i >= 0; i--) {
    const dayStr = formatOffsetDate(-i);
    const wave = Math.sin(i * 0.42) * 0.5 + 0.5;
    const pulse = ((i * 17 + 13) % 7) / 6;
    const isRestDay = i > 5 && (i % 11 === 0 || i % 19 === 0);
    const tasksCompleted = isRestDay
      ? 0
      : Math.max(1, Math.round(1.5 + wave * 3.5 + pulse * 2));
    const targetUpdates = isRestDay
      ? 0
      : Math.max(0, Math.round(wave * 2.2 + (i % 3 === 0 ? 1 : 0)));
    const focusMinutes = isRestDay
      ? 0
      : Math.round(45 + tasksCompleted * 24 + targetUpdates * 18);

    activity.push({
      date: dayStr,
      tasksCompleted,
      targetUpdates,
      focusMinutes,
    });
  }

  return {
    targets: seedTargets,
    todos: seedTodos,
    notes: seedNotes,
    activity,
  };
}

export function buildGuestWorkspaceData(): WorkspaceData {
  const nowIso = new Date().toISOString();
  const seeds = buildSeedInputs();

  const targets: TargetItem[] = seeds.targets.map((t, index) => ({
    id: index + 1,
    ...t,
    achievedAt: t.achieved ? nowIso : null,
    createdAt: nowIso,
  }));

  const todos: TodoItem[] = seeds.todos.map((t, index) => ({
    id: index + 1,
    title: t.title,
    notes: t.notes,
    completed: t.completed,
    completedAt: t.completed ? nowIso : null,
    priority: t.priority,
    category: t.category,
    dueDate: t.dueDate,
    linkedTargetId:
      typeof t.linkedTargetIndex === 'number' ? t.linkedTargetIndex + 1 : null,
    createdAt: nowIso,
  }));

  const notes: PrivateNoteItem[] = seeds.notes.map((n, index) => ({
    id: index + 1,
    ...n,
    createdAt: nowIso,
    updatedAt: nowIso,
  }));

  return {
    targets,
    todos,
    notes,
    activity: seeds.activity,
  };
}
