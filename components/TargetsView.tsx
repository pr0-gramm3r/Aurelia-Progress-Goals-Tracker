'use client';

import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Award,
  Edit3,
  Minus,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { useWorkspace } from './WorkspaceProvider.tsx';
import { getTodayISO } from '@/src/lib/seed-data.ts';
import type {
  TargetCategory,
  TargetItem,
  Timeframe,
} from '@/src/lib/types.ts';

const CATEGORIES: TargetCategory[] = [
  'Career',
  'Health',
  'Learning',
  'Finance',
  'Creative',
];

const TIMEFRAMES: Array<{ key: Timeframe; label: string }> = [
  { key: 'week', label: 'Weekly' },
  { key: 'month', label: 'Monthly' },
  { key: 'year', label: 'Yearly' },
];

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
  return `${months[Number(parts[1]) - 1] ?? parts[1]} ${Number(parts[2])}, ${parts[0]}`;
}

export default function TargetsView() {
  const searchParams = useSearchParams();
  const initialParam = searchParams.get('timeframe');
  const initialTimeframe: 'all' | Timeframe =
    initialParam === 'week' ||
    initialParam === 'month' ||
    initialParam === 'year'
      ? initialParam
      : 'all';

  const { targets, stats, addTarget, updateTarget, deleteTarget } =
    useWorkspace();

  const [timeframeFilter, setTimeframeFilter] = useState<'all' | Timeframe>(
    initialTimeframe
  );
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'achieved'>(
    'all'
  );
  const [categoryFilter, setCategoryFilter] = useState<'all' | TargetCategory>(
    'all'
  );
  const [showForm, setShowForm] = useState(searchParams.get('new') === '1');
  const [editingId, setEditingId] = useState<number | null>(null);

  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [timeframe, setTimeframe] = useState<Timeframe>(
    initialTimeframe === 'all' ? 'week' : initialTimeframe
  );
  const [category, setCategory] = useState<TargetCategory>('Career');
  const [currentValue, setCurrentValue] = useState(0);
  const [targetValue, setTargetValue] = useState(5);
  const [unit, setUnit] = useState('sessions');
  const [deadline, setDeadline] = useState(getTodayISO());
  const [submitting, setSubmitting] = useState(false);

  const filteredTargets = useMemo(() => {
    return targets.filter((t) => {
      if (timeframeFilter !== 'all' && t.timeframe !== timeframeFilter)
        return false;
      if (statusFilter === 'active' && t.achieved) return false;
      if (statusFilter === 'achieved' && !t.achieved) return false;
      if (categoryFilter !== 'all' && t.category !== categoryFilter)
        return false;
      return true;
    });
  }, [targets, timeframeFilter, statusFilter, categoryFilter]);

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setTimeframe(timeframeFilter === 'all' ? 'week' : timeframeFilter);
    setCategory('Career');
    setCurrentValue(0);
    setTargetValue(5);
    setUnit('milestones');
    setDeadline(getTodayISO());
    setEditingId(null);
  };

  const openCreateForm = () => {
    resetForm();
    setShowForm(true);
  };

  const startEdit = (target: TargetItem) => {
    setEditingId(target.id);
    setTitle(target.title);
    setDescription(target.description);
    setTimeframe(target.timeframe);
    setCategory(target.category);
    setCurrentValue(target.currentValue);
    setTargetValue(target.targetValue);
    setUnit(target.unit);
    setDeadline(target.deadline);
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || submitting) return;
    setSubmitting(true);
    try {
      if (editingId !== null) {
        await updateTarget(editingId, {
          title: title.trim(),
          description: description.trim(),
          timeframe,
          category,
          currentValue: Math.max(0, Number(currentValue)),
          targetValue: Math.max(1, Number(targetValue)),
          unit: unit.trim() || 'milestones',
          deadline,
        });
      } else {
        await addTarget({
          title: title.trim(),
          description: description.trim(),
          timeframe,
          category,
          currentValue: Math.max(0, Number(currentValue)),
          targetValue: Math.max(1, Number(targetValue)),
          unit: unit.trim() || 'milestones',
          deadline,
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
      {/* Header */}
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <h1 className="font-display text-3xl font-semibold tracking-tight text-white">
            Targets & Achievements
          </h1>
          <p className="text-sm text-slate-400">
            Structure weekly sprints, monthly deliverables, and yearly milestones
            in one clear rhythm.
          </p>
        </div>

        <button
          type="button"
          onClick={() => (showForm ? setShowForm(false) : openCreateForm())}
          className="inline-flex items-center gap-2 rounded-xl bg-sky-400 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-sky-300 transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          <span>{showForm ? 'Close Form' : 'New Target'}</span>
        </button>
      </section>

      {/* Horizon Summary Strip (Week / Month / Year) */}
      <section className="glass-panel rounded-2xl">
        <div className="grid grid-cols-1 divide-y divide-white/[0.08] md:grid-cols-3 md:divide-x md:divide-y-0">
          {stats.horizons.map((h) => {
            const isSelected = timeframeFilter === h.timeframe;
            return (
              <button
                key={h.timeframe}
                type="button"
                onClick={() =>
                  setTimeframeFilter(isSelected ? 'all' : h.timeframe)
                }
                className={`p-5 text-left transition-colors ${
                  isSelected ? 'bg-white/[0.07]' : 'hover:bg-white/[0.03]'
                }`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs font-medium text-slate-400">
                    {h.label} Targets
                  </span>
                  <span className="font-mono text-sm font-semibold tabular-nums text-sky-300">
                    {h.avgProgress}%
                  </span>
                </div>
                <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-white">
                  {h.achieved}{' '}
                  <span className="text-base font-normal text-slate-400">
                    / {h.total} achieved
                  </span>
                </p>
                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-sky-400 to-teal-300 transition-all duration-300"
                    style={{ width: `${h.avgProgress}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Create / Edit Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="glass-panel rounded-2xl p-6 space-y-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-white">
              {editingId !== null ? 'Edit Target' : 'Create Target'}
            </h2>
            <button
              type="button"
              onClick={() => {
                resetForm();
                setShowForm(false);
              }}
              aria-label="Cancel target form"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-white/[0.08] hover:text-white transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="md:col-span-2">
              <label
                htmlFor="target-title"
                className="mb-1.5 block text-xs font-medium text-slate-300"
              >
                Target Title
              </label>
              <input
                id="target-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Complete 12 deep-work sprints"
                className="glass-input w-full rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-slate-500"
              />
            </div>

            <div className="md:col-span-2">
              <label
                htmlFor="target-desc"
                className="mb-1.5 block text-xs font-medium text-slate-300"
              >
                Description
              </label>
              <input
                id="target-desc"
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Define what success looks like for this milestone"
                className="glass-input w-full rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-slate-500"
              />
            </div>

            <div>
              <label
                htmlFor="target-timeframe"
                className="mb-1.5 block text-xs font-medium text-slate-300"
              >
                Horizon
              </label>
              <select
                id="target-timeframe"
                value={timeframe}
                onChange={(e) => setTimeframe(e.target.value as Timeframe)}
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm text-white"
              >
                {TIMEFRAMES.map((tf) => (
                  <option key={tf.key} value={tf.key} className="bg-slate-900">
                    {tf.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="target-category"
                className="mb-1.5 block text-xs font-medium text-slate-300"
              >
                Category
              </label>
              <select
                id="target-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as TargetCategory)}
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm text-white"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c} className="bg-slate-900">
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label
                  htmlFor="target-current"
                  className="mb-1.5 block text-xs font-medium text-slate-300"
                >
                  Current
                </label>
                <input
                  id="target-current"
                  type="number"
                  min={0}
                  required
                  value={currentValue}
                  onChange={(e) => setCurrentValue(Number(e.target.value))}
                  className="glass-input w-full rounded-xl px-3 py-2.5 text-sm font-mono tabular-nums text-white"
                />
              </div>
              <div>
                <label
                  htmlFor="target-goal"
                  className="mb-1.5 block text-xs font-medium text-slate-300"
                >
                  Goal
                </label>
                <input
                  id="target-goal"
                  type="number"
                  min={1}
                  required
                  value={targetValue}
                  onChange={(e) => setTargetValue(Number(e.target.value))}
                  className="glass-input w-full rounded-xl px-3 py-2.5 text-sm font-mono tabular-nums text-white"
                />
              </div>
              <div>
                <label
                  htmlFor="target-unit"
                  className="mb-1.5 block text-xs font-medium text-slate-300"
                >
                  Unit
                </label>
                <input
                  id="target-unit"
                  type="text"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  placeholder="sessions"
                  className="glass-input w-full rounded-xl px-3 py-2.5 text-sm text-white"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="target-deadline"
                className="mb-1.5 block text-xs font-medium text-slate-300"
              >
                Target Date
              </label>
              <input
                id="target-deadline"
                type="date"
                required
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm font-mono text-white"
              />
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
              {editingId !== null ? 'Save Target' : 'Create Target'}
            </button>
          </div>
        </form>
      )}

      {/* Filter Controls */}
      <section className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 rounded-xl border border-white/[0.08] bg-white/[0.04] p-1">
          {(
            [
              { key: 'all', label: 'All Horizons' },
              { key: 'week', label: 'Week' },
              { key: 'month', label: 'Month' },
              { key: 'year', label: 'Year' },
            ] as const
          ).map((tf) => (
            <button
              key={tf.key}
              type="button"
              onClick={() => setTimeframeFilter(tf.key)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                timeframeFilter === tf.key
                  ? 'bg-white/[0.14] text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {tf.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 rounded-xl border border-white/[0.08] bg-white/[0.04] p-1">
            {(['all', 'active', 'achieved'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize whitespace-nowrap transition-colors ${
                  statusFilter === st
                    ? 'bg-white/[0.14] text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) =>
              setCategoryFilter(e.target.value as 'all' | TargetCategory)
            }
            className="glass-input rounded-xl px-3.5 py-2 text-xs text-slate-200"
          >
            <option value="all" className="bg-slate-900">
              All Categories
            </option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c} className="bg-slate-900">
                {c}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* Targets Grid */}
      {filteredTargets.length === 0 ? (
        <div className="glass-panel rounded-2xl px-6 py-16 text-center">
          <p className="font-display text-lg font-medium text-white">
            No targets in this view
          </p>
          <p className="mt-1.5 text-sm text-slate-400">
            Create a weekly, monthly, or yearly target to start tracking
            achievements.
          </p>
          <button
            type="button"
            onClick={openCreateForm}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-sky-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-300 transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Create Target</span>
          </button>
        </div>
      ) : (
        <section className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {filteredTargets.map((target) => {
            const pct = Math.min(
              100,
              Math.round(
                (target.currentValue / Math.max(1, target.targetValue)) * 100
              )
            );
            return (
              <article
                key={target.id}
                className="glass-panel flex flex-col justify-between rounded-2xl p-6"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <h3 className="font-display text-lg font-semibold text-white">
                        {target.title}
                      </h3>
                      <p className="mt-1 text-xs text-slate-400">
                        <span className="capitalize">{target.timeframe}ly</span>
                        <span aria-hidden="true"> · </span>
                        <span>{target.category}</span>
                        <span aria-hidden="true"> · </span>
                        <span className="font-mono tabular-nums">
                          Due {formatDateLabel(target.deadline)}
                        </span>
                        {target.achieved && (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span className="text-teal-300 font-medium">
                              Achieved
                            </span>
                          </>
                        )}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEdit(target)}
                        aria-label={`Edit ${target.title}`}
                        className="rounded-lg p-2 text-slate-400 hover:bg-white/[0.08] hover:text-white transition-colors"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteTarget(target.id)}
                        aria-label={`Delete ${target.title}`}
                        className="rounded-lg p-2 text-slate-400 hover:bg-rose-500/15 hover:text-rose-300 transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {target.description && (
                    <p className="text-sm leading-relaxed text-slate-300/90">
                      {target.description}
                    </p>
                  )}
                </div>

                <div className="mt-6 space-y-4">
                  <div>
                    <div className="mb-2 flex items-baseline justify-between text-xs">
                      <span className="font-mono tabular-nums text-slate-200">
                        {target.currentValue} / {target.targetValue}{' '}
                        {target.unit}
                      </span>
                      <span
                        className={`font-mono font-semibold tabular-nums ${
                          target.achieved ? 'text-teal-300' : 'text-sky-300'
                        }`}
                      >
                        {pct}%
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.08]">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          target.achieved
                            ? 'bg-gradient-to-r from-teal-300 to-emerald-400'
                            : 'bg-gradient-to-r from-sky-400 via-indigo-400 to-teal-300'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 border-t border-white/[0.07] pt-4">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={target.currentValue <= 0}
                        onClick={() =>
                          void updateTarget(target.id, {
                            currentValue: Math.max(0, target.currentValue - 1),
                          })
                        }
                        aria-label={`Decrease progress for ${target.title}`}
                        className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.1] bg-white/[0.04] text-slate-200 hover:bg-white/[0.1] disabled:opacity-40 transition-colors"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void updateTarget(target.id, {
                            currentValue: target.currentValue + 1,
                          })
                        }
                        aria-label={`Increase progress for ${target.title}`}
                        className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.1] bg-white/[0.04] text-slate-200 hover:bg-white/[0.1] transition-colors"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        void updateTarget(target.id, {
                          achieved: !target.achieved,
                        })
                      }
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
                        target.achieved
                          ? 'border border-white/[0.1] bg-white/[0.04] text-slate-300 hover:bg-white/[0.09]'
                          : 'bg-teal-400/90 text-slate-950 font-semibold hover:bg-teal-300'
                      }`}
                    >
                      {target.achieved ? (
                        <>
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>Reopen Target</span>
                        </>
                      ) : (
                        <>
                          <Award className="h-3.5 w-3.5" />
                          <span>Mark Achieved</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
