import { and, asc, desc, eq, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  activityLogs,
  privateNotes,
  targets,
  todos,
  users,
} from './schema.ts';
import { buildSeedInputs, getTodayISO } from '../lib/seed-data.ts';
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
} from '../lib/types.ts';

function serializeTarget(row: typeof targets.$inferSelect): TargetItem {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    timeframe: row.timeframe as Timeframe,
    category: row.category as TargetCategory,
    currentValue: row.currentValue,
    targetValue: row.targetValue,
    unit: row.unit,
    deadline: row.deadline,
    achieved: row.achieved,
    achievedAt: row.achievedAt ? row.achievedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
  };
}

function serializeTodo(row: typeof todos.$inferSelect): TodoItem {
  return {
    id: row.id,
    title: row.title,
    notes: row.notes,
    completed: row.completed,
    completedAt: row.completedAt ? row.completedAt.toISOString() : null,
    priority: row.priority as TodoPriority,
    category: row.category as TodoCategory,
    dueDate: row.dueDate,
    linkedTargetId: row.linkedTargetId,
    createdAt: row.createdAt.toISOString(),
  };
}

function serializeNote(row: typeof privateNotes.$inferSelect): PrivateNoteItem {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    category: row.category as NoteCategory,
    pinned: row.pinned,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function serializeActivity(row: typeof activityLogs.$inferSelect): ActivityDay {
  return {
    date: row.date,
    tasksCompleted: row.tasksCompleted,
    targetUpdates: row.targetUpdates,
    focusMinutes: row.focusMinutes,
  };
}

export async function getOrCreateUser(params: {
  uid: string;
  email: string;
  displayName?: string | null;
  photoUrl?: string | null;
}) {
  try {
    const result = await db
      .insert(users)
      .values({
        uid: params.uid,
        email: params.email,
        displayName: params.displayName ?? null,
        photoUrl: params.photoUrl ?? null,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: params.email,
          displayName: params.displayName ?? null,
          photoUrl: params.photoUrl ?? null,
        },
      })
      .returning();

    return result[0];
  } catch (error) {
    console.error('Failed to sync user record:', error);
    throw new Error('Unable to synchronize user profile.', { cause: error });
  }
}

async function seedNewUserWorkspace(userId: number) {
  const seeds = buildSeedInputs();

  const insertedTargets = await db
    .insert(targets)
    .values(
      seeds.targets.map((t) => ({
        userId,
        title: t.title,
        description: t.description,
        timeframe: t.timeframe,
        category: t.category,
        currentValue: t.currentValue,
        targetValue: t.targetValue,
        unit: t.unit,
        deadline: t.deadline,
        achieved: t.achieved,
        achievedAt: t.achieved ? new Date() : null,
      }))
    )
    .returning();

  await db.insert(todos).values(
    seeds.todos.map((t) => ({
      userId,
      title: t.title,
      notes: t.notes,
      completed: t.completed,
      completedAt: t.completed ? new Date() : null,
      priority: t.priority,
      category: t.category,
      dueDate: t.dueDate,
      linkedTargetId:
        typeof t.linkedTargetIndex === 'number'
          ? insertedTargets[t.linkedTargetIndex]?.id ?? null
          : null,
    }))
  );

  await db.insert(privateNotes).values(
    seeds.notes.map((n) => ({
      userId,
      title: n.title,
      content: n.content,
      category: n.category,
      pinned: n.pinned,
    }))
  );

  await db
    .insert(activityLogs)
    .values(
      seeds.activity.map((a) => ({
        userId,
        date: a.date,
        tasksCompleted: a.tasksCompleted,
        targetUpdates: a.targetUpdates,
        focusMinutes: a.focusMinutes,
      }))
    )
    .onConflictDoNothing();
}

export async function recordDailyActivity(
  userId: number,
  deltas: { tasksDelta?: number; targetDelta?: number; focusDelta?: number }
) {
  const today = getTodayISO();
  const tasksDelta = deltas.tasksDelta ?? 0;
  const targetDelta = deltas.targetDelta ?? 0;
  const focusDelta = deltas.focusDelta ?? 0;

  try {
    await db
      .insert(activityLogs)
      .values({
        userId,
        date: today,
        tasksCompleted: Math.max(0, tasksDelta),
        targetUpdates: Math.max(0, targetDelta),
        focusMinutes: Math.max(0, focusDelta),
      })
      .onConflictDoUpdate({
        target: [activityLogs.userId, activityLogs.date],
        set: {
          tasksCompleted: sql`GREATEST(0, ${activityLogs.tasksCompleted} + ${tasksDelta})`,
          targetUpdates: sql`GREATEST(0, ${activityLogs.targetUpdates} + ${targetDelta})`,
          focusMinutes: sql`GREATEST(0, ${activityLogs.focusMinutes} + ${focusDelta})`,
        },
      });
  } catch (error) {
    console.error('Failed to record daily activity:', error);
  }
}

export async function getWorkspaceData(userId: number): Promise<WorkspaceData> {
  try {
    const [existingTargets, existingTodos, existingNotes, existingActivity] =
      await Promise.all([
        db
          .select()
          .from(targets)
          .where(eq(targets.userId, userId))
          .orderBy(desc(targets.createdAt)),
        db
          .select()
          .from(todos)
          .where(eq(todos.userId, userId))
          .orderBy(asc(todos.completed), asc(todos.dueDate), desc(todos.createdAt)),
        db
          .select()
          .from(privateNotes)
          .where(eq(privateNotes.userId, userId))
          .orderBy(desc(privateNotes.pinned), desc(privateNotes.updatedAt)),
        db
          .select()
          .from(activityLogs)
          .where(eq(activityLogs.userId, userId))
          .orderBy(asc(activityLogs.date)),
      ]);

    if (
      existingTargets.length === 0 &&
      existingTodos.length === 0 &&
      existingNotes.length === 0 &&
      existingActivity.length === 0
    ) {
      await seedNewUserWorkspace(userId);
      const [seededTargets, seededTodos, seededNotes, seededActivity] =
        await Promise.all([
          db
            .select()
            .from(targets)
            .where(eq(targets.userId, userId))
            .orderBy(desc(targets.createdAt)),
          db
            .select()
            .from(todos)
            .where(eq(todos.userId, userId))
            .orderBy(
              asc(todos.completed),
              asc(todos.dueDate),
              desc(todos.createdAt)
            ),
          db
            .select()
            .from(privateNotes)
            .where(eq(privateNotes.userId, userId))
            .orderBy(desc(privateNotes.pinned), desc(privateNotes.updatedAt)),
          db
            .select()
            .from(activityLogs)
            .where(eq(activityLogs.userId, userId))
            .orderBy(asc(activityLogs.date)),
        ]);

      return {
        targets: seededTargets.map(serializeTarget),
        todos: seededTodos.map(serializeTodo),
        notes: seededNotes.map(serializeNote),
        activity: seededActivity.map(serializeActivity),
      };
    }

    return {
      targets: existingTargets.map(serializeTarget),
      todos: existingTodos.map(serializeTodo),
      notes: existingNotes.map(serializeNote),
      activity: existingActivity.map(serializeActivity),
    };
  } catch (error) {
    console.error('Database query failed in getWorkspaceData:', error);
    throw new Error('Failed to load workspace data. Please try again.', {
      cause: error,
    });
  }
}

export async function createTarget(
  userId: number,
  input: {
    title: string;
    description?: string;
    timeframe: Timeframe;
    category: TargetCategory;
    currentValue?: number;
    targetValue: number;
    unit?: string;
    deadline: string;
  }
): Promise<TargetItem> {
  try {
    const targetVal = Math.max(1, Math.round(input.targetValue));
    const currentVal = Math.max(0, Math.round(input.currentValue ?? 0));
    const achieved = currentVal >= targetVal;

    const [created] = await db
      .insert(targets)
      .values({
        userId,
        title: input.title.trim(),
        description: (input.description ?? '').trim(),
        timeframe: input.timeframe,
        category: input.category,
        currentValue: currentVal,
        targetValue: targetVal,
        unit: (input.unit ?? 'milestones').trim() || 'milestones',
        deadline: input.deadline,
        achieved,
        achievedAt: achieved ? new Date() : null,
      })
      .returning();

    await recordDailyActivity(userId, { targetDelta: 1, focusDelta: 15 });
    return serializeTarget(created);
  } catch (error) {
    console.error('Database query failed in createTarget:', error);
    throw new Error('Failed to create target.', { cause: error });
  }
}

export async function updateTarget(
  userId: number,
  id: number,
  input: Partial<{
    title: string;
    description: string;
    timeframe: Timeframe;
    category: TargetCategory;
    currentValue: number;
    targetValue: number;
    unit: string;
    deadline: string;
    achieved: boolean;
  }>
): Promise<TargetItem | null> {
  try {
    const [existing] = await db
      .select()
      .from(targets)
      .where(and(eq(targets.id, id), eq(targets.userId, userId)));

    if (!existing) return null;

    const nextTargetValue =
      typeof input.targetValue === 'number'
        ? Math.max(1, Math.round(input.targetValue))
        : existing.targetValue;

    let nextCurrentValue =
      typeof input.currentValue === 'number'
        ? Math.max(0, Math.round(input.currentValue))
        : existing.currentValue;

    let nextAchieved =
      typeof input.achieved === 'boolean'
        ? input.achieved
        : nextCurrentValue >= nextTargetValue;

    if (input.achieved === true && nextCurrentValue < nextTargetValue) {
      nextCurrentValue = nextTargetValue;
    } else if (
      input.achieved === false &&
      nextCurrentValue >= nextTargetValue
    ) {
      nextCurrentValue = Math.max(0, nextTargetValue - 1);
    }

    if (typeof input.currentValue === 'number' && typeof input.achieved !== 'boolean') {
      nextAchieved = nextCurrentValue >= nextTargetValue;
    }

    const [updated] = await db
      .update(targets)
      .set({
        title: input.title !== undefined ? input.title.trim() : existing.title,
        description:
          input.description !== undefined
            ? input.description.trim()
            : existing.description,
        timeframe: input.timeframe ?? existing.timeframe,
        category: input.category ?? existing.category,
        currentValue: nextCurrentValue,
        targetValue: nextTargetValue,
        unit: input.unit !== undefined ? input.unit.trim() || 'milestones' : existing.unit,
        deadline: input.deadline ?? existing.deadline,
        achieved: nextAchieved,
        achievedAt: nextAchieved ? existing.achievedAt ?? new Date() : null,
      })
      .where(and(eq(targets.id, id), eq(targets.userId, userId)))
      .returning();

    if (nextCurrentValue > existing.currentValue || (nextAchieved && !existing.achieved)) {
      await recordDailyActivity(userId, { targetDelta: 1, focusDelta: 20 });
    }

    return updated ? serializeTarget(updated) : null;
  } catch (error) {
    console.error('Database query failed in updateTarget:', error);
    throw new Error('Failed to update target.', { cause: error });
  }
}

export async function deleteTarget(userId: number, id: number): Promise<boolean> {
  try {
    const deleted = await db
      .delete(targets)
      .where(and(eq(targets.id, id), eq(targets.userId, userId)))
      .returning({ id: targets.id });
    return deleted.length > 0;
  } catch (error) {
    console.error('Database query failed in deleteTarget:', error);
    throw new Error('Failed to delete target.', { cause: error });
  }
}

export async function createTodo(
  userId: number,
  input: {
    title: string;
    notes?: string;
    priority?: TodoPriority;
    category?: TodoCategory;
    dueDate: string;
    linkedTargetId?: number | null;
  }
): Promise<TodoItem> {
  try {
    const [created] = await db
      .insert(todos)
      .values({
        userId,
        title: input.title.trim(),
        notes: (input.notes ?? '').trim(),
        completed: false,
        priority: input.priority ?? 'medium',
        category: input.category ?? 'Personal',
        dueDate: input.dueDate,
        linkedTargetId: input.linkedTargetId ?? null,
      })
      .returning();

    return serializeTodo(created);
  } catch (error) {
    console.error('Database query failed in createTodo:', error);
    throw new Error('Failed to create task.', { cause: error });
  }
}

export async function updateTodo(
  userId: number,
  id: number,
  input: Partial<{
    title: string;
    notes: string;
    completed: boolean;
    priority: TodoPriority;
    category: TodoCategory;
    dueDate: string;
    linkedTargetId: number | null;
  }>
): Promise<TodoItem | null> {
  try {
    const [existing] = await db
      .select()
      .from(todos)
      .where(and(eq(todos.id, id), eq(todos.userId, userId)));

    if (!existing) return null;

    const nextCompleted =
      typeof input.completed === 'boolean' ? input.completed : existing.completed;

    const [updated] = await db
      .update(todos)
      .set({
        title: input.title !== undefined ? input.title.trim() : existing.title,
        notes: input.notes !== undefined ? input.notes.trim() : existing.notes,
        completed: nextCompleted,
        completedAt: nextCompleted ? existing.completedAt ?? new Date() : null,
        priority: input.priority ?? existing.priority,
        category: input.category ?? existing.category,
        dueDate: input.dueDate ?? existing.dueDate,
        linkedTargetId:
          input.linkedTargetId !== undefined
            ? input.linkedTargetId
            : existing.linkedTargetId,
      })
      .where(and(eq(todos.id, id), eq(todos.userId, userId)))
      .returning();

    if (nextCompleted !== existing.completed) {
      await recordDailyActivity(userId, {
        tasksDelta: nextCompleted ? 1 : -1,
        focusDelta: nextCompleted ? 25 : -25,
      });
    }

    return updated ? serializeTodo(updated) : null;
  } catch (error) {
    console.error('Database query failed in updateTodo:', error);
    throw new Error('Failed to update task.', { cause: error });
  }
}

export async function deleteTodo(userId: number, id: number): Promise<boolean> {
  try {
    const deleted = await db
      .delete(todos)
      .where(and(eq(todos.id, id), eq(todos.userId, userId)))
      .returning({ id: todos.id });
    return deleted.length > 0;
  } catch (error) {
    console.error('Database query failed in deleteTodo:', error);
    throw new Error('Failed to delete task.', { cause: error });
  }
}

export async function createPrivateNote(
  userId: number,
  input: {
    title: string;
    content: string;
    category?: NoteCategory;
    pinned?: boolean;
  }
): Promise<PrivateNoteItem> {
  try {
    const [created] = await db
      .insert(privateNotes)
      .values({
        userId,
        title: input.title.trim(),
        content: input.content,
        category: input.category ?? 'Personal',
        pinned: input.pinned ?? false,
      })
      .returning();

    return serializeNote(created);
  } catch (error) {
    console.error('Database query failed in createPrivateNote:', error);
    throw new Error('Failed to create private note.', { cause: error });
  }
}

export async function updatePrivateNote(
  userId: number,
  id: number,
  input: Partial<{
    title: string;
    content: string;
    category: NoteCategory;
    pinned: boolean;
  }>
): Promise<PrivateNoteItem | null> {
  try {
    const [existing] = await db
      .select()
      .from(privateNotes)
      .where(and(eq(privateNotes.id, id), eq(privateNotes.userId, userId)));

    if (!existing) return null;

    const [updated] = await db
      .update(privateNotes)
      .set({
        title: input.title !== undefined ? input.title.trim() : existing.title,
        content: input.content !== undefined ? input.content : existing.content,
        category: input.category ?? existing.category,
        pinned: input.pinned !== undefined ? input.pinned : existing.pinned,
        updatedAt: new Date(),
      })
      .where(and(eq(privateNotes.id, id), eq(privateNotes.userId, userId)))
      .returning();

    return updated ? serializeNote(updated) : null;
  } catch (error) {
    console.error('Database query failed in updatePrivateNote:', error);
    throw new Error('Failed to update private note.', { cause: error });
  }
}

export async function deletePrivateNote(
  userId: number,
  id: number
): Promise<boolean> {
  try {
    const deleted = await db
      .delete(privateNotes)
      .where(and(eq(privateNotes.id, id), eq(privateNotes.userId, userId)))
      .returning({ id: privateNotes.id });
    return deleted.length > 0;
  } catch (error) {
    console.error('Database query failed in deletePrivateNote:', error);
    throw new Error('Failed to delete private note.', { cause: error });
  }
}
