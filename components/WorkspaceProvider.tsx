import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApiUrl } from '@/src/lib/api-client';
import { getTodayISO } from '@/src/lib/seed-data';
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
} from '@/src/lib/types';

export interface AccountUser {
  id: number;
  uid: string;
  email: string;
  displayName: string | null;
  photoUrl: string | null;
}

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
  user: AccountUser | null;
  authReady: boolean;
  isLoadingData: boolean;
  error: string | null;
  clearError: () => void;
  authModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  signInWithName: (name: string, password: string) => Promise<boolean>;
  changePassword: (
    currentPassword: string,
    newPassword: string
  ) => Promise<{ ok: boolean; error?: string }>;
  signOut: () => Promise<void>;
  refreshWorkspace: () => Promise<void>;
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

const GUEST_STORAGE_KEY = 'aurelia_guest_workspace_v1';
const AUTH_SESSION_KEY = 'aurelia_auth_session_v1';

const EMPTY_WORKSPACE: WorkspaceData = {
  targets: [],
  todos: [],
  notes: [],
  activity: [],
};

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
  const [user, setUser] = useState<AccountUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [data, setData] = useState<WorkspaceData>(EMPTY_WORKSPACE);

  const tokenRef = useRef<string | null>(null);
  const guestIdCounterRef = useRef<number>(1000);

  const persistGuestWorkspace = useCallback((nextData: WorkspaceData) => {
    void AsyncStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(nextData)).catch(
      () => undefined
    );
  }, []);

  const updateGuestWorkspace = useCallback(
    (updater: (prev: WorkspaceData) => WorkspaceData) => {
      setData((prev) => {
        const next = updater(prev);
        persistGuestWorkspace(next);
        return next;
      });
    },
    [persistGuestWorkspace]
  );

  const loadGuestWorkspace = useCallback(async () => {
    try {
      const raw = await AsyncStorage.getItem(GUEST_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as WorkspaceData;
        if (parsed && Array.isArray(parsed.targets)) {
          setData(parsed);
          return;
        }
      }
    } catch {
      // Ignore corrupt cache
    }
    setData(EMPTY_WORKSPACE);
  }, []);

  const getAuthHeaders = useCallback((): Record<string, string> => {
    const token = tokenRef.current;
    if (!token) return {};
    return {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    };
  }, []);

  const loadWorkspaceFromServer = useCallback(async (token: string) => {
    setIsLoadingData(true);
    setError(null);
    try {
      const res = await fetch(getApiUrl('/api/workspace'), {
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
  }, []);

  useEffect(() => {
    let active = true;
    const bootstrapSession = async () => {
      try {
        const raw = await AsyncStorage.getItem(AUTH_SESSION_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as {
            token?: string;
            user?: AccountUser;
          };
          if (parsed?.token) {
            const meRes = await fetch(getApiUrl('/api/auth/me'), {
              headers: { Authorization: `Bearer ${parsed.token}` },
            });
            if (meRes.ok) {
              const payload = (await meRes.json()) as { user: AccountUser };
              if (!active) return;
              tokenRef.current = parsed.token;
              setUser(payload.user);
              setAuthReady(true);
              await loadWorkspaceFromServer(parsed.token);
              return;
            }
            await AsyncStorage.removeItem(AUTH_SESSION_KEY).catch(() => undefined);
          }
        }
      } catch {
        // Fall back to guest mode if offline or invalid session
      }
      if (!active) return;
      tokenRef.current = null;
      setUser(null);
      setAuthReady(true);
      await loadGuestWorkspace();
    };

    void bootstrapSession();
    return () => {
      active = false;
    };
  }, [loadWorkspaceFromServer, loadGuestWorkspace]);

  const refreshWorkspace = useCallback(async () => {
    if (tokenRef.current) {
      await loadWorkspaceFromServer(tokenRef.current);
    } else {
      await loadGuestWorkspace();
    }
  }, [loadWorkspaceFromServer, loadGuestWorkspace]);

  const signInWithName = useCallback(
    async (name: string, password: string): Promise<boolean> => {
      setError(null);
      try {
        const res = await fetch(getApiUrl('/api/auth/login'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: name.trim(), password }),
        });
        const payload = await res.json().catch(() => ({}));
        if (!res.ok || !payload.token || !payload.user) {
          throw new Error(payload.error || 'Invalid account name or password.');
        }

        tokenRef.current = payload.token;
        setUser(payload.user as AccountUser);
        await AsyncStorage.setItem(
          AUTH_SESSION_KEY,
          JSON.stringify({ token: payload.token, user: payload.user })
        );
        setAuthModalOpen(false);
        await loadWorkspaceFromServer(payload.token);
        return true;
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Unable to sign in right now.'
        );
        return false;
      }
    },
    [loadWorkspaceFromServer]
  );

  const changePassword = useCallback(
    async (
      currentPassword: string,
      newPassword: string
    ): Promise<{ ok: boolean; error?: string }> => {
      if (!tokenRef.current) {
        return { ok: false, error: 'You must be signed in first.' };
      }
      try {
        const res = await fetch(getApiUrl('/api/auth/change-password'), {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({ currentPassword, newPassword }),
        });
        const payload = await res.json().catch(() => ({}));
        if (!res.ok) {
          return {
            ok: false,
            error: payload.error || 'Failed to update password.',
          };
        }
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error:
            err instanceof Error ? err.message : 'Failed to update password.',
        };
      }
    },
    [getAuthHeaders]
  );

  const signOut = useCallback(async () => {
    setError(null);
    tokenRef.current = null;
    setUser(null);
    await AsyncStorage.removeItem(AUTH_SESSION_KEY).catch(() => undefined);
    await loadGuestWorkspace();
  }, [loadGuestWorkspace]);

  const clearError = useCallback(() => setError(null), []);
  const openAuthModal = useCallback(() => setAuthModalOpen(true), []);
  const closeAuthModal = useCallback(() => setAuthModalOpen(false), []);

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
      if (!tokenRef.current) {
        const nextId = ++guestIdCounterRef.current + Date.now();
        const nowIso = new Date().toISOString();
        const achieved = input.currentValue >= input.targetValue;
        const created: TargetItem = {
          id: nextId,
          ...input,
          achieved,
          achievedAt: achieved ? nowIso : null,
          createdAt: nowIso,
        };
        updateGuestWorkspace((prev) => ({
          ...prev,
          targets: [created, ...prev.targets],
          activity: bumpTodayActivity(prev.activity, { targets: 1, focus: 15 }),
        }));
        return;
      }

      try {
        const headers = getAuthHeaders();
        const res = await fetch(getApiUrl('/api/targets'), {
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
    [getAuthHeaders, updateGuestWorkspace]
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
      if (!tokenRef.current) {
        updateGuestWorkspace((prev) => {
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
        const headers = getAuthHeaders();
        const res = await fetch(getApiUrl(`/api/targets/${id}`), {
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
    [getAuthHeaders, updateGuestWorkspace]
  );

  const deleteTarget = useCallback(
    async (id: number) => {
      setError(null);
      if (!tokenRef.current) {
        updateGuestWorkspace((prev) => ({
          ...prev,
          targets: prev.targets.filter((t) => t.id !== id),
          todos: prev.todos.map((td) =>
            td.linkedTargetId === id ? { ...td, linkedTargetId: null } : td
          ),
        }));
        return;
      }

      try {
        const headers = getAuthHeaders();
        const res = await fetch(getApiUrl(`/api/targets/${id}`), {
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
    [getAuthHeaders, updateGuestWorkspace]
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
      if (!tokenRef.current) {
        const nextId = ++guestIdCounterRef.current + Date.now();
        const created: TodoItem = {
          id: nextId,
          ...input,
          completed: false,
          completedAt: null,
          createdAt: new Date().toISOString(),
        };
        updateGuestWorkspace((prev) => ({
          ...prev,
          todos: [created, ...prev.todos],
        }));
        return;
      }

      try {
        const headers = getAuthHeaders();
        const res = await fetch(getApiUrl('/api/todos'), {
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
    [getAuthHeaders, updateGuestWorkspace]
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
      if (!tokenRef.current) {
        updateGuestWorkspace((prev) => {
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
        const headers = getAuthHeaders();
        const res = await fetch(getApiUrl(`/api/todos/${id}`), {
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
    [getAuthHeaders, updateGuestWorkspace]
  );

  const deleteTodo = useCallback(
    async (id: number) => {
      setError(null);
      if (!tokenRef.current) {
        updateGuestWorkspace((prev) => ({
          ...prev,
          todos: prev.todos.filter((t) => t.id !== id),
        }));
        return;
      }

      try {
        const headers = getAuthHeaders();
        const res = await fetch(getApiUrl(`/api/todos/${id}`), {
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
    [getAuthHeaders, updateGuestWorkspace]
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
      if (!tokenRef.current) {
        const nextId = ++guestIdCounterRef.current + Date.now();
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
        updateGuestWorkspace((prev) => ({
          ...prev,
          notes: [created, ...prev.notes],
        }));
        return created;
      }

      try {
        const headers = getAuthHeaders();
        const res = await fetch(getApiUrl('/api/notes'), {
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
    [getAuthHeaders, updateGuestWorkspace]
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
      if (!tokenRef.current) {
        updateGuestWorkspace((prev) => ({
          ...prev,
          notes: prev.notes.map((n) =>
            n.id === id
              ? {
                  ...n,
                  ...patch,
                  updatedAt: new Date().toISOString(),
                }
              : n
          ),
        }));
        return;
      }

      try {
        const headers = getAuthHeaders();
        const res = await fetch(getApiUrl(`/api/notes/${id}`), {
          method: 'PATCH',
          headers,
          body: JSON.stringify(patch),
        });
        if (!res.ok) {
          const payload = await res.json().catch(() => ({}));
          throw new Error(payload.error || 'Could not update private note.');
        }
        const updated: PrivateNoteItem = await res.json();
        setData((prev) => ({
          ...prev,
          notes: prev.notes.map((n) => (n.id === id ? updated : n)),
        }));
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Failed to update private note.'
        );
      }
    },
    [getAuthHeaders, updateGuestWorkspace]
  );

  const deleteNote = useCallback(
    async (id: number) => {
      setError(null);
      if (!tokenRef.current) {
        updateGuestWorkspace((prev) => ({
          ...prev,
          notes: prev.notes.filter((n) => n.id !== id),
        }));
        return;
      }

      try {
        const headers = getAuthHeaders();
        const res = await fetch(getApiUrl(`/api/notes/${id}`), {
          method: 'DELETE',
          headers,
        });
        if (!res.ok) {
          const payload = await res.json().catch(() => ({}));
          throw new Error(payload.error || 'Could not delete private note.');
        }
        setData((prev) => ({
          ...prev,
          notes: prev.notes.filter((n) => n.id !== id),
        }));
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Failed to delete private note.'
        );
      }
    },
    [getAuthHeaders, updateGuestWorkspace]
  );

  const stats = useMemo(() => computeStats(data), [data]);

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      user,
      authReady,
      isLoadingData,
      error,
      clearError,
      authModalOpen,
      openAuthModal,
      closeAuthModal,
      signInWithName,
      changePassword,
      signOut,
      refreshWorkspace,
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
      authModalOpen,
      openAuthModal,
      closeAuthModal,
      signInWithName,
      changePassword,
      signOut,
      refreshWorkspace,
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

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error('useWorkspace must be used inside WorkspaceProvider');
  }
  return ctx;
}
