export type Timeframe = 'week' | 'month' | 'year';

export type TargetCategory =
  | 'Career'
  | 'Health'
  | 'Learning'
  | 'Finance'
  | 'Creative';

export type TodoPriority = 'low' | 'medium' | 'high';

export type TodoCategory =
  | 'Career'
  | 'Health'
  | 'Learning'
  | 'Finance'
  | 'Creative'
  | 'Personal';

export type NoteCategory =
  | 'Personal'
  | 'Strategy'
  | 'Reflections'
  | 'Ideas'
  | 'Vault';

export interface TargetItem {
  id: number;
  title: string;
  description: string;
  timeframe: Timeframe;
  category: TargetCategory;
  currentValue: number;
  targetValue: number;
  unit: string;
  deadline: string; // YYYY-MM-DD
  achieved: boolean;
  achievedAt: string | null;
  createdAt: string;
  ownerName?: string;
}

export interface TodoItem {
  id: number;
  title: string;
  notes: string;
  completed: boolean;
  completedAt: string | null;
  priority: TodoPriority;
  category: TodoCategory;
  dueDate: string; // YYYY-MM-DD
  linkedTargetId: number | null;
  createdAt: string;
  ownerName?: string;
}

export interface PrivateNoteItem {
  id: number;
  title: string;
  content: string;
  category: NoteCategory;
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ActivityDay {
  date: string; // YYYY-MM-DD
  tasksCompleted: number;
  targetUpdates: number;
  focusMinutes: number;
}

export interface WorkspaceData {
  targets: TargetItem[];
  todos: TodoItem[];
  notes: PrivateNoteItem[];
  activity: ActivityDay[];
}
