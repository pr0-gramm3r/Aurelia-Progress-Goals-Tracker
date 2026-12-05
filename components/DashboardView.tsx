'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, Award, Check, Circle } from 'lucide-react';
import { useWorkspace } from './WorkspaceProvider.tsx';
import type { ActivityDay, Timeframe } from '@/src/lib/types.ts';

type RangeKey = '14d' | '30d' | '84d';

const HORIZON_COLORS: Record<
  Timeframe,
  { id: string; start: string; end: string; glow: string }
> = {
  week: {
    id: 'grad-week',
    start: '#38bdf8',
    end: '#2dd4bf',
    glow: 'rgba(56, 189, 248, 0.35)',
  },
  month: {
    id: 'grad-month',
    start: '#818cf8',
    end: '#38bdf8',
    glow: 'rgba(129, 140, 248, 0.35)',
  },
  year: {
    id: 'grad-year',
    start: '#c084fc',
    end: '#f59e0b',
    glow: 'rgba(192, 132, 252, 0.35)',
  },
};

function RadialRing({
  value,
  timeframe,
}: {
  value: number;
  timeframe: Timeframe;
}) {
  const size = 112;
  const stroke = 8;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, value));
  const offset = circumference - (clamped / 100) * circumference;
  const colors = HORIZON_COLORS[timeframe];

  return (
    <div className="relative flex h-28 w-28 shrink-0 items-center justify-center">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={colors.id} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={colors.start} />
            <stop offset="100%" stopColor={colors.end} />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#${colors.id})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{
            transition: 'stroke-dashoffset 550ms cubic-bezier(0.16, 1, 0.3, 1)',
            filter: `drop-shadow(0 0 8px ${colors.glow})`,
          }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-mono text-xl font-semibold tabular-nums text-white">
          {clamped}%
        </span>
      </div>
    </div>
  );
}

function formatShortDate(iso: string): string {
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
  const m = Number(parts[1]) - 1;
  const d = Number(parts[2]);
  return `${months[m] ?? parts[1]} ${d}`;
}

function getHeatmapCellStyle(day: ActivityDay): string {
  const score = day.tasksCompleted + day.targetUpdates * 2;
  if (score === 0) return 'bg-white/[0.05] border-white/[0.04]';
  if (score <= 2) return 'bg-sky-500/25 border-sky-400/20';
  if (score <= 5) return 'bg-sky-400/50 border-sky-300/35';
  if (score <= 8) return 'bg-teal-400/75 border-teal-200/45';
  return 'bg-gradient-to-br from-sky-300 to-teal-300 border-white/50 shadow-[0_0_10px_rgba(56,189,248,0.45)]';
}

export default function DashboardView() {
  const { targets, todos, activity, stats, isLoadingData, updateTodo } =
    useWorkspace();
  const [range, setRange] = useState<RangeKey>('30d');
  const [hoveredDay, setHoveredDay] = useState<ActivityDay | null>(null);

  const velocityData = useMemo(() => {
    const sorted = [...activity].sort((a, b) => a.date.localeCompare(b.date));
    const sliceCount = range === '14d' ? 14 : range === '30d' ? 30 : 84;
    const subset = sorted.slice(-sliceCount);

    if (range === '84d') {
      // Group into 12 weekly buckets for crisp readability
      const buckets: Array<{
        label: string;
        output: number;
        focusHours: number;
      }> = [];
      for (let i = 0; i < subset.length; i += 7) {
        const chunk = subset.slice(i, i + 7);
        const output = chunk.reduce(
          (acc, d) => acc + d.tasksCompleted + d.targetUpdates * 2,
          0
        );
        const focusHours = Number(
          (chunk.reduce((acc, d) => acc + d.focusMinutes, 0) / 60).toFixed(1)
        );
        buckets.push({
          label: formatShortDate(chunk[0]?.date ?? ''),
          output,
          focusHours,
        });
      }
      return buckets;
    }

    return subset.map((d) => ({
      label: formatShortDate(d.date),
      output: d.tasksCompleted + d.targetUpdates * 2,
      focusHours: Number((d.focusMinutes / 60).toFixed(1)),
    }));
  }, [activity, range]);

  const horizonBarData = useMemo(
    () =>
      stats.horizons.map((h) => ({
        name: h.label,
        Planned: h.total,
        Achieved: h.achieved,
        Completion: h.avgProgress,
      })),
    [stats.horizons]
  );

  const recentAchievements = useMemo(
    () => targets.filter((t) => t.achieved).slice(0, 5),
    [targets]
  );

  const upcomingTodos = useMemo(
    () =>
      [...todos]
        .sort((a, b) => Number(a.completed) - Number(b.completed))
        .slice(0, 5),
    [todos]
  );

  const heatmapDays = useMemo(() => {
    const sorted = [...activity].sort((a, b) => a.date.localeCompare(b.date));
    return sorted.slice(-84);
  }, [activity]);

  const activeDay = hoveredDay ?? heatmapDays[heatmapDays.length - 1] ?? null;

  return (
    <div className="space-y-8">
      {/* Hero Section */}
      <section className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl space-y-2">
          <h1 className="font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Progress & Achievement Overview
          </h1>
          <p className="text-sm leading-relaxed text-slate-300/90 sm:text-base">
            Track weekly sprints, monthly milestones, and yearly ambitions with
            live visual analytics across every goal.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <Link
            href="/targets"
            className="inline-flex items-center gap-2 rounded-xl bg-sky-400 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-sky-300 transition-colors whitespace-nowrap shrink-0"
          >
            <span>Explore Targets</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* Primary KPI Strip (Single elevated glass surface, hairline dividers) */}
      <section className="glass-panel rounded-2xl">
        <div className="grid grid-cols-2 divide-y divide-white/[0.08] lg:grid-cols-4 lg:divide-x lg:divide-y-0">
          <div className="p-6">
            <p className="text-xs font-medium text-slate-400">Target Mastery</p>
            <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-white">
              {isLoadingData ? '—' : `${stats.overallTargetRate}%`}
            </p>
            <p className="mt-1.5 text-xs text-slate-400 tabular-nums">
              {stats.achievedTargetsCount} of {stats.totalTargetsCount} targets
              achieved
            </p>
          </div>

          <div className="p-6">
            <p className="text-xs font-medium text-slate-400">Task Completion</p>
            <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-white">
              {isLoadingData ? '—' : `${stats.todoCompletionRate}%`}
            </p>
            <p className="mt-1.5 text-xs text-slate-400 tabular-nums">
              {stats.completedTodosCount} of {stats.totalTodosCount} tasks
              completed
            </p>
          </div>

          <div className="p-6">
            <p className="text-xs font-medium text-slate-400">Active Streak</p>
            <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-white">
              {isLoadingData ? '—' : `${stats.activeStreakDays}d`}
            </p>
            <p className="mt-1.5 text-xs text-slate-400">
              Consecutive active momentum
            </p>
          </div>

          <div className="p-6">
            <p className="text-xs font-medium text-slate-400">Focus Logged</p>
            <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-white">
              {isLoadingData ? '—' : `${stats.totalFocusHours}h`}
            </p>
            <p className="mt-1.5 text-xs text-slate-400">
              Cumulative 12-week output
            </p>
          </div>
        </div>
      </section>

      {/* Horizon Radial Progress Rings (Week, Month, Year) */}
      <section className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {stats.horizons.map((h) => (
          <Link
            key={h.timeframe}
            href={`/targets?timeframe=${h.timeframe}`}
            className="glass-panel group flex items-center justify-between gap-5 rounded-2xl p-6 transition-transform duration-150 hover:-translate-y-0.5"
          >
            <div className="min-w-0 space-y-2">
              <p className="text-xs font-medium text-slate-400">
                {h.label} Horizon
              </p>
              <h2 className="font-display text-xl font-semibold text-white">
                {h.achieved} / {h.total} Achieved
              </h2>
              <p className="text-xs text-slate-400">
                {h.total - h.achieved === 0 && h.total > 0
                  ? 'All targets completed'
                  : `${Math.max(0, h.total - h.achieved)} active in progress`}
              </p>
              <span className="inline-flex items-center gap-1 pt-1 text-xs font-medium text-sky-300 group-hover:text-sky-200 transition-colors">
                <span>View {h.label.toLowerCase()} targets</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </div>
            <RadialRing value={h.avgProgress} timeframe={h.timeframe} />
          </Link>
        ))}
      </section>

      {/* Main Graphs Row: Velocity Area Chart + Category Radar */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Momentum Velocity Area Chart */}
        <div className="glass-panel rounded-2xl p-6 lg:col-span-7">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-white">
                Achievement & Focus Velocity
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Daily combined momentum score alongside logged focus hours
              </p>
            </div>
            <div className="flex items-center gap-1 rounded-lg border border-white/[0.08] bg-white/[0.04] p-1">
              {(
                [
                  { key: '14d', label: '14 Days' },
                  { key: '30d', label: '30 Days' },
                  { key: '84d', label: '12 Weeks' },
                ] as const
              ).map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setRange(item.key)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                    range === item.key
                      ? 'bg-white/[0.14] text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={velocityData}
                margin={{ top: 8, right: 10, left: -18, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="outputFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.42} />
                    <stop offset="95%" stopColor="#38bdf8" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="focusFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2dd4bf" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#2dd4bf" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  stroke="rgba(255,255,255,0.06)"
                  strokeDasharray="3 3"
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#94a3b8', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  minTickGap={22}
                />
                <YAxis
                  tick={{ fill: '#94a3b8', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgba(10, 15, 30, 0.92)',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: '#f8fafc',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="output"
                  name="Momentum Score"
                  stroke="#38bdf8"
                  strokeWidth={2.2}
                  fill="url(#outputFill)"
                />
                <Area
                  type="monotone"
                  dataKey="focusHours"
                  name="Focus Hours"
                  stroke="#2dd4bf"
                  strokeWidth={2}
                  fill="url(#focusFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category Mastery Radar Graphic */}
        <div className="glass-panel flex flex-col justify-between rounded-2xl p-6 lg:col-span-5">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">
              Category Mastery Balance
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Average target completion percentage across life domains
            </p>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart
                cx="50%"
                cy="50%"
                outerRadius="74%"
                data={stats.categoryRadar}
              >
                <PolarGrid stroke="rgba(255,255,255,0.10)" />
                <PolarAngleAxis
                  dataKey="category"
                  tick={{ fill: '#cbd5e1', fontSize: 12 }}
                />
                <Radar
                  name="Mastery %"
                  dataKey="score"
                  stroke="#818cf8"
                  strokeWidth={2}
                  fill="#6366f1"
                  fillOpacity={0.34}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgba(10, 15, 30, 0.92)',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: '#f8fafc',
                  }}
                  formatter={(val: unknown) => [`${val}%`, 'Completion']}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-5 gap-2 border-t border-white/[0.08] pt-4 text-center">
            {stats.categoryRadar.map((c) => (
              <div key={c.category}>
                <p className="font-mono text-sm font-semibold tabular-nums text-white">
                  {c.score}%
                </p>
                <p className="truncate text-[11px] text-slate-400">
                  {c.category}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Secondary Graphs Row: Horizon Comparison Bar + 12-Week Consistency Heatmap */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Horizon Bar Chart */}
        <div className="glass-panel rounded-2xl p-6 lg:col-span-6">
          <div className="mb-5">
            <h2 className="font-display text-lg font-semibold text-white">
              Targets Planned vs. Achieved
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Side-by-side comparison across weekly, monthly, and yearly horizons
            </p>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={horizonBarData}
                margin={{ top: 8, right: 10, left: -20, bottom: 0 }}
                barGap={8}
              >
                <CartesianGrid
                  stroke="rgba(255,255,255,0.06)"
                  strokeDasharray="3 3"
                  vertical={false}
                />
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#cbd5e1', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: '#94a3b8', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                  contentStyle={{
                    backgroundColor: 'rgba(10, 15, 30, 0.92)',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: '#f8fafc',
                  }}
                />
                <Bar
                  dataKey="Planned"
                  fill="#475569"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={36}
                />
                <Bar
                  dataKey="Achieved"
                  fill="#38bdf8"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={36}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 12-Week Consistency Heatmap */}
        <div className="glass-panel flex flex-col justify-between rounded-2xl p-6 lg:col-span-6">
          <div className="mb-4 flex items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-white">
                12-Week Consistency Matrix
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Daily execution intensity across the last 84 days
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-slate-400 shrink-0">
              <span>Less</span>
              <span className="h-3 w-3 rounded-[3px] bg-white/[0.06]" />
              <span className="h-3 w-3 rounded-[3px] bg-sky-500/30" />
              <span className="h-3 w-3 rounded-[3px] bg-sky-400/60" />
              <span className="h-3 w-3 rounded-[3px] bg-teal-300" />
              <span>More</span>
            </div>
          </div>

          <div
            className="grid grid-flow-col grid-rows-7 gap-1.5 py-2"
            role="grid"
            aria-label="84-day activity heatmap"
          >
            {heatmapDays.map((day) => (
              <button
                key={day.date}
                type="button"
                onMouseEnter={() => setHoveredDay(day)}
                onFocus={() => setHoveredDay(day)}
                aria-label={`${day.date}: ${day.tasksCompleted} tasks, ${day.targetUpdates} target updates`}
                className={`aspect-square w-full rounded-[4px] border transition-transform duration-150 hover:scale-110 focus-visible:outline-2 focus-visible:outline-sky-400 ${getHeatmapCellStyle(
                  day
                )}`}
              />
            ))}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] pt-3.5 text-xs text-slate-300">
            {activeDay ? (
              <>
                <span className="font-medium text-white">
                  {formatShortDate(activeDay.date)}
                </span>
                <div className="flex items-center gap-2 font-mono tabular-nums text-slate-400">
                  <span>{activeDay.tasksCompleted} tasks</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeDay.targetUpdates} target updates</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeDay.focusMinutes}m focus</span>
                </div>
              </>
            ) : (
              <span className="text-slate-400">
                Complete tasks or update targets to populate daily momentum.
              </span>
            )}
          </div>
        </div>
      </section>

      {/* Bottom Split: Unlocked Achievements + Priority Tasks */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Unlocked Achievements */}
        <div className="glass-panel rounded-2xl p-6">
          <div className="mb-4 flex items-center justify-between gap-4">
            <h2 className="font-display text-lg font-semibold text-white">
              Unlocked Achievements
            </h2>
            <Link
              href="/targets"
              className="text-xs font-medium text-sky-300 hover:text-sky-200 transition-colors whitespace-nowrap"
            >
              All targets
            </Link>
          </div>

          {recentAchievements.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm text-slate-400">
                No targets achieved yet. Mark a target complete to record your
                first achievement.
              </p>
              <Link
                href="/targets"
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-white/[0.08] px-4 py-2 text-xs font-medium text-white hover:bg-white/[0.14] transition-colors"
              >
                Open Targets
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-white/[0.07]">
              {recentAchievements.map((target) => (
                <li
                  key={target.id}
                  className="flex items-start justify-between gap-4 py-3.5 first:pt-1 last:pb-0"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <Award className="mt-0.5 h-4 w-4 shrink-0 text-teal-300" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-100">
                        {target.title}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-400">
                        <span className="capitalize">{target.timeframe}ly</span>
                        <span aria-hidden="true"> · </span>
                        <span>{target.category}</span>
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-xs tabular-nums text-teal-300 whitespace-nowrap shrink-0">
                    {target.currentValue}/{target.targetValue} {target.unit}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Interactive Priority To-Do Queue */}
        <div className="glass-panel rounded-2xl p-6">
          <div className="mb-4 flex items-center justify-between gap-4">
            <h2 className="font-display text-lg font-semibold text-white">
              Priority To-Do Queue
            </h2>
            <Link
              href="/todos"
              className="text-xs font-medium text-sky-300 hover:text-sky-200 transition-colors whitespace-nowrap"
            >
              Manage all tasks
            </Link>
          </div>

          {upcomingTodos.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm text-slate-400">
                Your task queue is clear. Add a task to keep daily momentum
                going.
              </p>
              <Link
                href="/todos"
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-white/[0.08] px-4 py-2 text-xs font-medium text-white hover:bg-white/[0.14] transition-colors"
              >
                Create Task
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-white/[0.07]">
              {upcomingTodos.map((todo) => (
                <li
                  key={todo.id}
                  className="flex items-start justify-between gap-3 py-3.5 first:pt-1 last:pb-0"
                >
                  <button
                    type="button"
                    onClick={() =>
                      void updateTodo(todo.id, { completed: !todo.completed })
                    }
                    className="group flex min-w-0 flex-1 items-start gap-3 text-left"
                  >
                    <span
                      className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                        todo.completed
                          ? 'border-teal-400 bg-teal-400/20 text-teal-300'
                          : 'border-slate-500 text-transparent group-hover:border-sky-400'
                      }`}
                    >
                      {todo.completed ? (
                        <Check className="h-3 w-3" />
                      ) : (
                        <Circle className="h-2.5 w-2.5 opacity-0" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p
                        className={`truncate text-sm font-medium transition-colors ${
                          todo.completed
                            ? 'text-slate-500 line-through'
                            : 'text-slate-100 group-hover:text-white'
                        }`}
                      >
                        {todo.title}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-400">
                        <span>{todo.category}</span>
                        <span aria-hidden="true"> · </span>
                        <span className="capitalize">
                          {todo.priority} priority
                        </span>
                        <span aria-hidden="true"> · </span>
                        <span className="font-mono tabular-nums">
                          {formatShortDate(todo.dueDate)}
                        </span>
                      </p>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
