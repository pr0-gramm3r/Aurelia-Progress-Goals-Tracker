'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import { auth, googleAuthProvider } from '@/src/lib/firebase.ts';
import { buildGuestWorkspaceData, getTodayISO } from '@/src/lib/seed-data.ts';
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
} from '@/src/lib/types.ts';

export interface HorizonStat {
  timeframe: Timeframe;
  label: string;
  total: number;
  achieved: number;
  avgProgress: number;
}

export interface CategoryScore {
  category: TargetCategory;
  score: number;
  achieved: number;
  total: number;
}

export interface ComputedStats {
  overallTargetRate: number;
  achievedTargetsCount: number;
  totalTargetsCount: number;
  todoCompletionRate: number;
  completedTodosCount: number;
  totalTodosCount: number;
  activeStreakDays: number;
  totalFocusHours: number;
  horizons: HorizonStat[];
  categoryRadar: CategoryScore[];
}

interface WorkspaceContextValue {
  user: User | null;
  authReady: boolean;
  isLoadingData: boolean;
  error: string | null;
  clearError: () => void;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  targets: TargetItem[];
  todos: TodoItem[];
  notes: PrivateNoteItem[];
  activity: ActivityDay[];
  stats: ComputedStats;
  addTarget: (input: {
    title: string;
    description: string;
    timeframe: Timeframe;
    category: TargetCategory;
    currentValue: number;
    targetValue: number;
    unit: string;
    deadline: string;
  }) => Promise<void>;
  updateTarget: (
    id: number,
    patch: Partial<{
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
  ) => Promise<void>;
  deleteTarget: (id: number) => Promise<void>;
  addTodo: (input: {
    title: string;
    notes: string;
    priority: TodoPriority;
    category: TodoCategory;
    dueDate: string;
    linkedTargetId: number | null;
  }) => Promise<void>;
  updateTodo: (
    id: number,
    patch: Partial<{
      title: string;
      notes: string;
      completed: boolean;
      priority: TodoPriority;
      category: TodoCategory;
      dueDate: string;
      linkedTargetId: number | null;
    }>
  ) => Promise<void>;
  deleteTodo: (id: number) => Promise<void>;
  addNote: (input: {
    title: string;
    content: string;
    category: NoteCategory;
    pinned?: boolean;
  }) => Promise<PrivateNoteItem | null>;
  updateNote: (
    id: number,
    patch: Partial<{
      title: string;
      content: string;
      category: NoteCategory;
      pinned: boolean;
    }>
  ) => Promise<void>;
  deleteNote: (id: number) => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

const CATEGORIES: TargetCategory[] = [
  'Career',
  'Health',
  'Learning',
  'Finance',
  'Creative',
];

function computeStats(data: WorkspaceData): ComputedStats {
  const { targets, todos, activity } = data;

  const totalTargetsCount = targets.length;
  const achievedTargetsCount = targets.filter((t) => t.achieved).length;

  const overallTargetRate =
    totalTargetsCount === 0
      ? 0
      : Math.round(
          (targets.reduce(
            (sum, t) =>
              sum + Math.min(1, t.currentValue / Math.max(1, t.targetValue)),
            0
          ) /
            totalTargetsCount) *
            100
        );

  const totalTodosCount = todos.length;
  const completedTodosCount = todos.filter((t) => t.completed).length;
  const todoCompletionRate =
    totalTodosCount === 0
      ? 0
      : Math.round((completedTodosCount / totalTodosCount) * 100);

  const horizons: HorizonStat[] = (
    [
      { timeframe: 'week', label: 'Weekly' },
      { timeframe: 'month', label: 'Monthly' },
      { timeframe: 'year', label: 'Yearly' },
    ] as const
  ).map(({ timeframe, label }) => {
    const subset = targets.filter((t) => t.timeframe === timeframe);
    const achieved = subset.filter((t) => t.achieved).length;
    const avgProgress =
      subset.length === 0
        ? 0
        : Math.round(
            (subset.reduce(
              (acc, t) =>
                acc + Math.min(1, t.currentValue / Math.max(1, t.targetValue)),
              0
            ) /
              subset.length) *
              100
          );
    return {
      timeframe,
      label,
      total: subset.length,
      achieved,
      avgProgress,
    };
  });

  const categoryRadar: CategoryScore[] = CATEGORIES.map((category) => {
    const subset = targets.filter((t) => t.category === category);
    const achieved = subset.filter((t) => t.achieved).length;
    const score =
      subset.length === 0
        ? 0
        : Math.round(
            (subset.reduce(
              (acc, t) =>
                acc + Math.min(1, t.currentValue / Math.max(1, t.targetValue)),
              0
            ) /
              subset.length) *
              100
          );
    return {
      category,
      score,
      achieved,
      total: subset.length,
    };
  });

  // Compute current active streak from most recent activity days
  const sortedActivity = [...activity].sort((a, b) =>
    b.date.localeCompare(a.date)
  );
  let activeStreakDays = 0;
  for (const day of sortedActivity) {
    if (day.tasksCompleted > 0 || day.targetUpdates > 0) {
      activeStreakDays += 1;
    } else {
      break;
    }
  }

  const totalFocusMinutes = activity.reduce(
    (sum, day) => sum + day.focusMinutes,
    0
  );

  return {
    overallTargetRate,
    achievedTargetsCount,
    totalTargetsCount,
    todoCompletionRate,
    completedTodosCount,
    totalTodosCount,
    activeStreakDays,
    totalFocusHours: Math.round(totalFocusMinutes / 60),
    horizons,
    categoryRadar,
  };
}

function bumpTodayActivity(
  prev: ActivityDay[],
  deltas: { tasks?: number; targets?: number; focus?: number }
): ActivityDay[] {
  const today = getTodayISO();
  const idx = prev.findIndex((a) => a.date === today);
  if (idx === -1) {
    return [
      ...prev,
      {
        date: today,
        tasksCompleted: Math.max(0, deltas.tasks ?? 0),
        targetUpdates: Math.max(0, deltas.targets ?? 0),
        focusMinutes: Math.max(0, deltas.focus ?? 0),
      },
    ];
  }
  const next = [...prev];
  const cur = next[idx];
  next[idx] = {
    ...cur,
    tasksCompleted: Math.max(0, cur.tasksCompleted + (deltas.tasks ?? 0)),
    targetUpdates: Math.max(0, cur.targetUpdates + (deltas.targets ?? 0)),
    focusMinutes: Math.max(0, cur.focusMinutes + (deltas.focus ?? 0)),
  };
  return next;
}

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<WorkspaceData>(() =>
    buildGuestWorkspaceData()
  );

  // Store Firebase ID token strictly in memory (never localStorage)
  const tokenRef = useRef<string | null>(null);
  const guestIdCounterRef = useRef<number>(1000);

  const getAuthHeaders = useCallback(async (): Promise<Record<string, string>> => {
    const activeUser = auth.currentUser;
    if (!activeUser) return {};
    const freshToken = await activeUser.getIdToken();
    tokenRef.current = freshToken;
    return {
      Authorization: `Bearer ${freshToken}`,
      'Content-Type': 'application/json',
    };
  }, []);

  const loadWorkspaceFromServer = useCallback(
    async (activeUser: User) => {
      setIsLoadingData(true);
      setError(null);
      try {
        const token = await activeUser.getIdToken();
        tokenRef.current = token;
        const res = await fetch('/api/workspace', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: 'no-store',
        });
        if (!res.ok) {
          const payload = await res.json().catch(() => ({}));
          throw new Error(payload.error || 'Could not load your saved workspace.');
        }
        const workspace: WorkspaceData = await res.json();
        setData(workspace);
      } catch (err) {
        console.error('Failed to fetch workspace:', err);
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to load your saved workspace right now.'
        );
      } finally {
        setIsLoadingData(false);
      }
    },
    []
  );

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (firebaseUser) {
        void loadWorkspaceFromServer(firebaseUser);
      } else {
        tokenRef.current = null;
        setData(buildGuestWorkspaceData());
      }
    });
    return () => unsubscribe();
  }, [loadWorkspaceFromServer]);

  const signInWithGoogle = useCallback(async () => {
    setError(null);
    try {
      await signInWithPopup(auth, googleAuthProvider);
    } catch (err) {
      console.error('Google sign-in error:', err);
      setError('Sign-in was cancelled or blocked by the browser popup settings.');
    }
  }, []);

  const signOut = useCallback(async () => {
    setError(null);
    try {
      tokenRef.current = null;
      await firebaseSignOut(auth);
    } catch (err) {
      console.error('Sign-out error:', err);
      setError('Unable to sign out right now.');
    }
  }, []);

  const clearError = useCallback(() => setError(null), []);

  // --- TARGETS ---
  const addTarget = useCallback(
    async (input: {
      title: string;
      description: string;
      timeframe: Timeframe;
      category: TargetCategory;
      currentValue: number;
      targetValue: number;
      unit: string;
      deadline: string;
    }) => {
      setError(null);
      if (!auth.currentUser) {
        const nextId = ++guestIdCounterRef.current;
        const nowIso = new Date().toISOString();
        const achieved = input.currentValue >= input.targetValue;
        const created: TargetItem = {
          id: nextId,
          ...input,
          achieved,
          achievedAt: achieved ? nowIso : null,
          createdAt: nowIso,
        };
        setData((prev) => ({
          ...prev,
          targets: [created, ...prev.targets],
          activity: bumpTodayActivity(prev.activity, { targets: 1, focus: 15 }),
        }));
        return;
      }

      try {
        const headers = await getAuthHeaders();
        const res = await fetch('/api/targets', {
          method: 'POST',
          headers,
          body: JSON.stringify(input),
        });
        if (!res.ok) {
          const payload = await res.json().catch(() => ({}));
          throw new Error(payload.error || 'Could not create target.');
        }
        const created: TargetItem = await res.json();
        setData((prev) => ({
          ...prev,
          targets: [created, ...prev.targets],
          activity: bumpTodayActivity(prev.activity, { targets: 1, focus: 15 }),
        }));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to create target.');
      }
    },
    [getAuthHeaders]
  );

  const updateTarget = useCallback(
    async (
      id: number,
      patch: Partial<{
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
    ) => {
      setError(null);
      if (!auth.currentUser) {
        setData((prev) => {
          let bumped = false;
          const nextTargets = prev.targets.map((t) => {
            if (t.id !== id) return t;
            const nextTargetVal = patch.targetValue ?? t.targetValue;
            let nextCurrent = patch.currentValue ?? t.currentValue;
            let nextAchieved =
              patch.achieved !== undefined
                ? patch.achieved
                : nextCurrent >= nextTargetVal;

            if (patch.achieved === true && nextCurrent < nextTargetVal) {
              nextCurrent = nextTargetVal;
            } else if (patch.achieved === false && nextCurrent >= nextTargetVal) {
              nextCurrent = Math.max(0, nextTargetVal - 1);
            }
            if (patch.currentValue !== undefined && patch.achieved === undefined) {
              nextAchieved = nextCurrent >= nextTargetVal;
            }
            if (nextCurrent > t.currentValue || (nextAchieved && !t.achieved)) {
              bumped = true;
            }
            return {
              ...t,
              ...patch,
              currentValue: nextCurrent,
              targetValue: nextTargetVal,
              achieved: nextAchieved,
              achievedAt: nextAchieved
                ? t.achievedAt ?? new Date().toISOString()
                : null,
            };
          });
          return {
            ...prev,
            targets: nextTargets,
            activity: bumped
              ? bumpTodayActivity(prev.activity, { targets: 1, focus: 20 })
              : prev.activity,
          };
        });
        return;
      }

      try {
        const headers = await getAuthHeaders();
        const res = await fetch(`/api/targets/${id}`, {
          method: 'PATCH',
          headers,
          body: JSON.stringify(patch),
        });
        if (!res.ok) {
          const payload = await res.json().catch(() => ({}));
          throw new Error(payload.error || 'Could not update target.');
        }
        const updated: TargetItem = await res.json();
        setData((prev) => {
          const existing = prev.targets.find((t) => t.id === id);
          const progressed =
            existing &&
            (updated.currentValue > existing.currentValue ||
              (updated.achieved && !existing.achieved));
          return {
            ...prev,
            targets: prev.targets.map((t) => (t.id === id ? updated : t)),
            activity: progressed
              ? bumpTodayActivity(prev.activity, { targets: 1, focus: 20 })
              : prev.activity,
          };
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to update target.');
      }
    },
    [getAuthHeaders]
  );

  const deleteTarget = useCallback(
    async (id: number) => {
      setError(null);
      if (!auth.currentUser) {
        setData((prev) => ({
          ...prev,
          targets: prev.targets.filter((t) => t.id !== id),
          todos: prev.todos.map((td) =>
            td.linkedTargetId === id ? { ...td, linkedTargetId: null } : td
          ),
        }));
        return;
      }

      try {
        const headers = await getAuthHeaders();
        const res = await fetch(`/api/targets/${id}`, {
          method: 'DELETE',
          headers,
        });
        if (!res.ok) {
          const payload = await res.json().catch(() => ({}));
          throw new Error(payload.error || 'Could not delete target.');
        }
        setData((prev) => ({
          ...prev,
          targets: prev.targets.filter((t) => t.id !== id),
          todos: prev.todos.map((td) =>
            td.linkedTargetId === id ? { ...td, linkedTargetId: null } : td
          ),
        }));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to delete target.');
      }
    },
    [getAuthHeaders]
  );

  // --- TODOS ---
  const addTodo = useCallback(
    async (input: {
      title: string;
      notes: string;
      priority: TodoPriority;
      category: TodoCategory;
      dueDate: string;
      linkedTargetId: number | null;
    }) => {
      setError(null);
      if (!auth.currentUser) {
        const nextId = ++guestIdCounterRef.current;
        const created: TodoItem = {
          id: nextId,
          ...input,
          completed: false,
          completedAt: null,
          createdAt: new Date().toISOString(),
        };
        setData((prev) => ({
          ...prev,
          todos: [created, ...prev.todos],
        }));
        return;
      }

      try {
        const headers = await getAuthHeaders();
        const res = await fetch('/api/todos', {
          method: 'POST',
          headers,
          body: JSON.stringify(input),
        });
        if (!res.ok) {
          const payload = await res.json().catch(() => ({}));
          throw new Error(payload.error || 'Could not create task.');
        }
        const created: TodoItem = await res.json();
        setData((prev) => ({
          ...prev,
          todos: [created, ...prev.todos],
        }));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to create task.');
      }
    },
    [getAuthHeaders]
  );

  const updateTodo = useCallback(
    async (
      id: number,
      patch: Partial<{
        title: string;
        notes: string;
        completed: boolean;
        priority: TodoPriority;
        category: TodoCategory;
        dueDate: string;
        linkedTargetId: number | null;
      }>
    ) => {
      setError(null);
      if (!auth.currentUser) {
        setData((prev) => {
          let taskDelta = 0;
          const nextTodos = prev.todos.map((td) => {
            if (td.id !== id) return td;
            const nextCompleted =
              patch.completed !== undefined ? patch.completed : td.completed;
            if (nextCompleted !== td.completed) {
              taskDelta = nextCompleted ? 1 : -1;
            }
            return {
              ...td,
              ...patch,
              completed: nextCompleted,
              completedAt: nextCompleted
                ? td.completedAt ?? new Date().toISOString()
                : null,
            };
          });
          return {
            ...prev,
            todos: nextTodos,
            activity:
              taskDelta !== 0
                ? bumpTodayActivity(prev.activity, {
                    tasks: taskDelta,
                    focus: taskDelta * 25,
                  })
                : prev.activity,
          };
        });
        return;
      }

      try {
        const headers = await getAuthHeaders();
        const res = await fetch(`/api/todos/${id}`, {
          method: 'PATCH',
          headers,
          body: JSON.stringify(patch),
        });
        if (!res.ok) {
          const payload = await res.json().catch(() => ({}));
          throw new Error(payload.error || 'Could not update task.');
        }
        const updated: TodoItem = await res.json();
        setData((prev) => {
          const existing = prev.todos.find((t) => t.id === id);
          const taskDelta =
            existing && updated.completed !== existing.completed
              ? updated.completed
                ? 1
                : -1
              : 0;
          return {
            ...prev,
            todos: prev.todos.map((t) => (t.id === id ? updated : t)),
            activity:
              taskDelta !== 0
                ? bumpTodayActivity(prev.activity, {
                    tasks: taskDelta,
                    focus: taskDelta * 25,
                  })
                : prev.activity,
          };
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to update task.');
      }
    },
    [getAuthHeaders]
  );

  const deleteTodo = useCallback(
    async (id: number) => {
      setError(null);
      if (!auth.currentUser) {
        setData((prev) => ({
          ...prev,
          todos: prev.todos.filter((t) => t.id !== id),
        }));
        return;
      }

      try {
        const headers = await getAuthHeaders();
        const res = await fetch(`/api/todos/${id}`, {
          method: 'DELETE',
          headers,
        });
        if (!res.ok) {
          const payload = await res.json().catch(() => ({}));
          throw new Error(payload.error || 'Could not delete task.');
        }
        setData((prev) => ({
          ...prev,
          todos: prev.todos.filter((t) => t.id !== id),
        }));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to delete task.');
      }
    },
    [getAuthHeaders]
  );

  // --- PRIVATE NOTES ---
  const addNote = useCallback(
    async (input: {
      title: string;
      content: string;
      category: NoteCategory;
      pinned?: boolean;
    }): Promise<PrivateNoteItem | null> => {
      setError(null);
      if (!auth.currentUser) {
        const nextId = ++guestIdCounterRef.current;
        const nowIso = new Date().toISOString();
        const created: PrivateNoteItem = {
          id: nextId,
          title: input.title.trim(),
          content: input.content,
          category: input.category,
          pinned: Boolean(input.pinned),
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        setData((prev) => ({
          ...prev,
          notes: [created, ...prev.notes],
        }));
        return created;
      }

      try {
        const headers = await getAuthHeaders();
        const res = await fetch('/api/notes', {
          method: 'POST',
          headers,
          body: JSON.stringify(input),
        });
        if (!res.ok) {
          const payload = await res.json().catch(() => ({}));
          throw new Error(payload.error || 'Could not create private note.');
        }
        const created: PrivateNoteItem = await res.json();
        setData((prev) => ({
          ...prev,
          notes: [created, ...prev.notes],
        }));
        return created;
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Failed to create private note.'
        );
        return null;
      }
    },
    [getAuthHeaders]
  );

  const updateNote = useCallback(
    async (
      id: number,
      patch: Partial<{
        title: string;
        content: string;
        category: NoteCategory;
        pinned: boolean;
      }>
    ) => {
      setError(null);
      if (!auth.currentUser) {
        const nowIso = new Date().toISOString();
        setData((prev) => ({
          ...prev,
          notes: prev.notes.map((n) =>
            n.id === id ? { ...n, ...patch, updatedAt: nowIso } : n
          ),
        }));
        return;
      }

      try {
        const headers = await getAuthHeaders();
        const res = await fetch(`/api/notes/${id}`, {
          method: 'PATCH',
          headers,
          body: JSON.stringify(patch),
        });
        if (!res.ok) {
          const payload = await res.json().catch(() => ({}));
          throw new Error(payload.error || 'Could not save note.');
        }
        const updated: PrivateNoteItem = await res.json();
        setData((prev) => ({
          ...prev,
          notes: prev.notes.map((n) => (n.id === id ? updated : n)),
        }));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to update note.');
      }
    },
    [getAuthHeaders]
  );

  const deleteNote = useCallback(
    async (id: number) => {
      setError(null);
      if (!auth.currentUser) {
        setData((prev) => ({
          ...prev,
          notes: prev.notes.filter((n) => n.id !== id),
        }));
        return;
      }

      try {
        const headers = await getAuthHeaders();
        const res = await fetch(`/api/notes/${id}`, {
          method: 'DELETE',
          headers,
        });
        if (!res.ok) {
          const payload = await res.json().catch(() => ({}));
          throw new Error(payload.error || 'Could not delete note.');
        }
        setData((prev) => ({
          ...prev,
          notes: prev.notes.filter((n) => n.id !== id),
        }));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to delete note.');
      }
    },
    [getAuthHeaders]
  );

  const stats = useMemo(() => computeStats(data), [data]);

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      user,
      authReady,
      isLoadingData,
      error,
      clearError,
      signInWithGoogle,
      signOut,
      targets: data.targets,
      todos: data.todos,
      notes: data.notes,
      activity: data.activity,
      stats,
      addTarget,
      updateTarget,
      deleteTarget,
      addTodo,
      updateTodo,
      deleteTodo,
      addNote,
      updateNote,
      deleteNote,
    }),
    [
      user,
      authReady,
      isLoadingData,
      error,
      clearError,
      signInWithGoogle,
      signOut,
      data,
      stats,
      addTarget,
      updateTarget,
      deleteTarget,
      addTodo,
      updateTodo,
      deleteTodo,
      addNote,
      updateNote,
      deleteNote,
    ]
  );

  return (
    <WorkspaceContext.Provider value={value}>
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error('useWorkspace must be used within WorkspaceProvider.');
  }
  return ctx;
}
