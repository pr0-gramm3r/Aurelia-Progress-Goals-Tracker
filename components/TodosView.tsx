'use client';

import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Check,
  Edit3,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useWorkspace } from './WorkspaceProvider.tsx';
import { getTodayISO } from '@/src/lib/seed-data.ts';
import type {
  TodoCategory,
  TodoItem,
  TodoPriority,
} from '@/src/lib/types.ts';

const CATEGORIES: TodoCategory[] = [
  'Career',
  'Health',
  'Learning',
  'Finance',
  'Creative',
  'Personal',
];

const PRIORITIES: TodoPriority[] = ['high', 'medium', 'low'];

function formatDateLabel(iso: string): string {
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  return `${months[Number(parts[1]) - 1] ?? parts[1]} ${Number(parts[2])}`;
}

export default function TodosView() {
  const searchParams = useSearchParams();
  const { todos, targets, addTodo, updateTodo, deleteTodo } = useWorkspace();

  const [showForm, setShowForm] = useState(searchParams.get('new') === '1');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'completed'>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | TodoPriority>('all');

  // Form state
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [priority, setPriority] = useState<TodoPriority>('medium');
  const [category, setCategory] = useState<TodoCategory>('Career');
  const [dueDate, setDueDate] = useState(getTodayISO());
  const [linkedTargetId, setLinkedTargetId] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);

  const targetTitleMap = useMemo(() => {
    const map = new Map<number, string>();
    targets.forEach((t) => map.set(t.id, t.title));
    return map;
  }, [targets]);

  const filteredTodos = useMemo(() => {
    const q = search.trim().toLowerCase();
    return todos.filter((todo) => {
      if (statusFilter === 'active' && todo.completed) return false;
      if (statusFilter === 'completed' && !todo.completed) return false;
      if (priorityFilter !== 'all' && todo.priority !== priorityFilter)
        return false;
      if (
        q &&
        !todo.title.toLowerCase().includes(q) &&
        !todo.notes.toLowerCase().includes(q) &&
        !todo.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [todos, search, statusFilter, priorityFilter]);

  const completedCount = todos.filter((t) => t.completed).length;
  const activeCount = todos.length - completedCount;
  const completionPct =
    todos.length === 0 ? 0 : Math.round((completedCount / todos.length) * 100);

  const resetForm = () => {
    setTitle('');
    setNotes('');
    setPriority('medium');
    setCategory('Career');
    setDueDate(getTodayISO());
    setLinkedTargetId('');
    setEditingId(null);
  };

  const openCreateForm = () => {
    resetForm();
    setShowForm(true);
  };

  const startEdit = (todo: TodoItem) => {
    setEditingId(todo.id);
    setTitle(todo.title);
    setNotes(todo.notes);
    setPriority(todo.priority);
    setCategory(todo.category);
    setDueDate(todo.dueDate);
    setLinkedTargetId(todo.linkedTargetId ? String(todo.linkedTargetId) : '');
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || submitting) return;
    setSubmitting(true);
    try {
      const targetIdNum = linkedTargetId ? Number(linkedTargetId) : null;
      if (editingId !== null) {
        await updateTodo(editingId, {
          title: title.trim(),
          notes: notes.trim(),
          priority,
          category,
          dueDate,
          linkedTargetId: targetIdNum,
        });
      } else {
        await addTodo({
          title: title.trim(),
          notes: notes.trim(),
          priority,
          category,
          dueDate,
          linkedTargetId: targetIdNum,
        });
      }
      resetForm();
      setShowForm(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-7">
      {/* Page Header */}
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <h1 className="font-display text-3xl font-semibold tracking-tight text-white">
            To-Do Workspace
          </h1>
          <p className="text-sm text-slate-400 tabular-nums">
            {activeCount} active
            <span aria-hidden="true"> · </span>
            {completedCount} completed
            <span aria-hidden="true"> · </span>
            {completionPct}% completion rate
          </p>
        </div>

        <button
          type="button"
          onClick={() => (showForm ? setShowForm(false) : openCreateForm())}
          className="inline-flex items-center gap-2 rounded-xl bg-sky-400 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-sky-300 transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          <span>{showForm ? 'Close Form' : 'Add Task'}</span>
        </button>
      </section>

      {/* Progress Bar Strip */}
      <div className="glass-panel rounded-2xl p-5">
        <div className="mb-2.5 flex items-center justify-between text-xs">
          <span className="text-slate-300">Overall task progress</span>
          <span className="font-mono tabular-nums text-sky-300 font-medium">
            {completedCount} / {todos.length} done ({completionPct}%)
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.07]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-sky-400 via-teal-300 to-indigo-400 transition-all duration-300"
            style={{ width: `${completionPct}%` }}
          />
        </div>
      </div>

      {/* Add / Edit Task Composer */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="glass-panel rounded-2xl p-6 space-y-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-white">
              {editingId !== null ? 'Edit Task' : 'Create New Task'}
            </h2>
            <button
              type="button"
              onClick={() => {
                resetForm();
                setShowForm(false);
              }}
              aria-label="Cancel task form"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-white/[0.08] hover:text-white transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="md:col-span-2">
              <label
                htmlFor="todo-title"
                className="mb-1.5 block text-xs font-medium text-slate-300"
              >
                Task Title
              </label>
              <input
                id="todo-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Finish architecture review for Q4 launch"
                className="glass-input w-full rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-slate-500"
              />
            </div>

            <div className="md:col-span-2">
              <label
                htmlFor="todo-notes"
                className="mb-1.5 block text-xs font-medium text-slate-300"
              >
                Details (optional)
              </label>
              <input
                id="todo-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add quick context or acceptance criteria"
                className="glass-input w-full rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-slate-500"
              />
            </div>

            <div>
              <label
                htmlFor="todo-priority"
                className="mb-1.5 block text-xs font-medium text-slate-300"
              >
                Priority
              </label>
              <select
                id="todo-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as TodoPriority)}
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm text-white"
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p} className="bg-slate-900">
                    {p.charAt(0).toUpperCase() + p.slice(1)} Priority
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="todo-category"
                className="mb-1.5 block text-xs font-medium text-slate-300"
              >
                Category
              </label>
              <select
                id="todo-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as TodoCategory)}
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm text-white"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c} className="bg-slate-900">
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="todo-due"
                className="mb-1.5 block text-xs font-medium text-slate-300"
              >
                Due Date
              </label>
              <input
                id="todo-due"
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm text-white font-mono"
              />
            </div>

            <div>
              <label
                htmlFor="todo-target"
                className="mb-1.5 block text-xs font-medium text-slate-300"
              >
                Link to Target (optional)
              </label>
              <select
                id="todo-target"
                value={linkedTargetId}
                onChange={(e) => setLinkedTargetId(e.target.value)}
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm text-white"
              >
                <option value="" className="bg-slate-900">
                  No linked target
                </option>
                {targets.map((t) => (
                  <option key={t.id} value={t.id} className="bg-slate-900">
                    {t.title} ({t.timeframe})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                resetForm();
                setShowForm(false);
              }}
              className="rounded-xl border border-white/[0.1] px-4 py-2 text-xs font-medium text-slate-300 hover:bg-white/[0.06] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-sky-400 px-5 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-300 disabled:opacity-60 transition-colors"
            >
              {editingId !== null ? 'Save Changes' : 'Create Task'}
            </button>
          </div>
        </form>
      )}

      {/* Filter & Search Bar */}
      <section className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tasks by title, notes, or category..."
            className="glass-input w-full rounded-xl py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-slate-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 rounded-xl border border-white/[0.08] bg-white/[0.04] p-1">
            {(['all', 'active', 'completed'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatusFilter(s)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize whitespace-nowrap transition-colors ${
                  statusFilter === s
                    ? 'bg-white/[0.14] text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 rounded-xl border border-white/[0.08] bg-white/[0.04] p-1">
            {(['all', 'high', 'medium', 'low'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPriorityFilter(p)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize whitespace-nowrap transition-colors ${
                  priorityFilter === p
                    ? 'bg-white/[0.14] text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {p === 'all' ? 'Any Priority' : p}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Task List (Single elevated glass surface, hairline dividers) */}
      <section className="glass-panel rounded-2xl">
        {filteredTodos.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="font-display text-lg font-medium text-white">
              No matching tasks
            </p>
            <p className="mt-1.5 text-sm text-slate-400">
              {todos.length === 0
                ? 'Start building momentum by adding your first task.'
                : 'Adjust your search or filters to view other tasks.'}
            </p>
            <button
              type="button"
              onClick={openCreateForm}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-sky-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-300 transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Task</span>
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-white/[0.07]">
            {filteredTodos.map((todo) => {
              const linkedTitle = todo.linkedTargetId
                ? targetTitleMap.get(todo.linkedTargetId)
                : null;
              const priorityColor =
                todo.priority === 'high'
                  ? 'text-amber-300'
                  : todo.priority === 'medium'
                  ? 'text-sky-300'
                  : 'text-slate-400';

              return (
                <li
                  key={todo.id}
                  className="flex flex-col gap-3 px-6 py-4 transition-colors hover:bg-white/[0.025] sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 flex-1 items-start gap-3.5">
                    <button
                      type="button"
                      onClick={() =>
                        void updateTodo(todo.id, { completed: !todo.completed })
                      }
                      aria-label={
                        todo.completed
                          ? `Mark ${todo.title} incomplete`
                          : `Mark ${todo.title} complete`
                      }
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                        todo.completed
                          ? 'border-teal-400 bg-teal-400/20 text-teal-300'
                          : 'border-slate-500 hover:border-sky-400'
                      }`}
                    >
                      {todo.completed && <Check className="h-3.5 w-3.5" />}
                    </button>

                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-sm font-medium ${
                          todo.completed
                            ? 'text-slate-500 line-through'
                            : 'text-slate-100'
                        }`}
                      >
                        {todo.title}
                      </p>
                      {todo.notes && (
                        <p className="mt-1 text-xs leading-relaxed text-slate-400">
                          {todo.notes}
                        </p>
                      )}
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400">
                        <span>{todo.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className={`capitalize ${priorityColor}`}>
                          {todo.priority} priority
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          Due {formatDateLabel(todo.dueDate)}
                        </span>
                        {linkedTitle && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="truncate text-indigo-300">
                              Target: {linkedTitle}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 self-end sm:self-center shrink-0">
                    <button
                      type="button"
                      onClick={() => startEdit(todo)}
                      aria-label={`Edit ${todo.title}`}
                      className="rounded-lg p-2 text-slate-400 hover:bg-white/[0.08] hover:text-white transition-colors"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteTodo(todo.id)}
                      aria-label={`Delete ${todo.title}`}
                      className="rounded-lg p-2 text-slate-400 hover:bg-rose-500/15 hover:text-rose-300 transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
