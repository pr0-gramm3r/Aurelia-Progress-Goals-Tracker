import React, { useMemo, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowRight, Award, Check } from 'lucide-react-native';
import { AppHeader } from '@/components/AppHeader';
import { AuraBackground } from '@/components/AuraBackground';
import {
  CategoryRadarChart,
  ConsistencyHeatmap,
  HorizonBarChart,
  RadialRing,
  VelocityAreaChart,
  formatShortDate,
} from '@/components/DashboardCharts';
import { GlassCard } from '@/components/GlassCard';
import { useWorkspace } from '@/components/WorkspaceProvider';
import { Colors, Fonts } from '@/src/constants/theme';

type RangeKey = '14d' | '30d' | '84d';

export default function DashboardScreen() {
  const router = useRouter();
  const {
    targets,
    todos,
    activity,
    stats,
    isLoadingData,
    updateTodo,
    refreshWorkspace,
  } = useWorkspace();

  const [range, setRange] = useState<RangeKey>('30d');
  const [refreshing, setRefreshing] = useState(false);

  const velocityData = useMemo(() => {
    const sorted = [...activity].sort((a, b) => a.date.localeCompare(b.date));
    const sliceCount = range === '14d' ? 14 : range === '30d' ? 30 : 84;
    const subset = sorted.slice(-sliceCount);

    if (range === '84d') {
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

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshWorkspace();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <View style={styles.root}>
      <AuraBackground route="dashboard" />
      <AppHeader breadcrumb="Dashboard" />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void onRefresh()}
            tintColor={Colors.sky}
          />
        }
      >
        {/* Hero */}
        <View style={styles.hero}>
          <Text style={styles.heroTitle}>Progress & Achievement Overview</Text>
          <Text style={styles.heroSubtitle}>
            Track weekly sprints, monthly milestones, and yearly ambitions with
            live visual analytics across every goal.
          </Text>
          <Pressable
            onPress={() => router.push('/targets')}
            style={({ pressed }) => [
              styles.heroCta,
              pressed && { opacity: 0.85 },
            ]}
          >
            <Text style={styles.heroCtaText}>Explore Targets</Text>
            <ArrowRight size={15} color={Colors.slate950} />
          </Pressable>
        </View>

        {/* Primary KPI Grid */}
        <GlassCard padded={false}>
          <View style={styles.kpiRow}>
            <View style={[styles.kpiCell, styles.kpiBorderRight, styles.kpiBorderBottom]}>
              <Text style={styles.kpiLabel}>Target Mastery</Text>
              <Text style={styles.kpiValue}>
                {isLoadingData ? '—' : `${stats.overallTargetRate}%`}
              </Text>
              <Text style={styles.kpiMeta}>
                {stats.achievedTargetsCount} of {stats.totalTargetsCount} achieved
              </Text>
            </View>
            <View style={[styles.kpiCell, styles.kpiBorderBottom]}>
              <Text style={styles.kpiLabel}>Task Completion</Text>
              <Text style={styles.kpiValue}>
                {isLoadingData ? '—' : `${stats.todoCompletionRate}%`}
              </Text>
              <Text style={styles.kpiMeta}>
                {stats.completedTodosCount} of {stats.totalTodosCount} completed
              </Text>
            </View>
          </View>
          <View style={styles.kpiRow}>
            <View style={[styles.kpiCell, styles.kpiBorderRight]}>
              <Text style={styles.kpiLabel}>Active Streak</Text>
              <Text style={styles.kpiValue}>
                {isLoadingData ? '—' : `${stats.activeStreakDays}d`}
              </Text>
              <Text style={styles.kpiMeta}>Consecutive momentum</Text>
            </View>
            <View style={styles.kpiCell}>
              <Text style={styles.kpiLabel}>Focus Logged</Text>
              <Text style={styles.kpiValue}>
                {isLoadingData ? '—' : `${stats.totalFocusHours}h`}
              </Text>
              <Text style={styles.kpiMeta}>12-week cumulative</Text>
            </View>
          </View>
        </GlassCard>

        {/* Horizon Radial Progress Rings */}
        <View style={styles.sectionStack}>
          {stats.horizons.map((h) => (
            <Pressable
              key={h.timeframe}
              onPress={() =>
                router.push({
                  pathname: '/targets',
                  params: { timeframe: h.timeframe },
                })
              }
            >
              <GlassCard style={styles.horizonCard}>
                <View style={styles.horizonLeft}>
                  <Text style={styles.horizonLabel}>{h.label} Horizon</Text>
                  <Text style={styles.horizonCount}>
                    {h.achieved} / {h.total} Achieved
                  </Text>
                  <Text style={styles.horizonSub}>
                    {h.total - h.achieved === 0 && h.total > 0
                      ? 'All targets completed'
                      : `${Math.max(0, h.total - h.achieved)} active in progress`}
                  </Text>
                  <View style={styles.horizonLink}>
                    <Text style={styles.horizonLinkText}>
                      View {h.label.toLowerCase()} targets
                    </Text>
                    <ArrowRight size={13} color={Colors.sky} />
                  </View>
                </View>
                <RadialRing value={h.avgProgress} timeframe={h.timeframe} />
              </GlassCard>
            </Pressable>
          ))}
        </View>

        {/* Velocity Area Chart */}
        <GlassCard>
          <View style={styles.cardHeaderRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>Achievement & Focus Velocity</Text>
              <Text style={styles.cardSub}>
                Combined momentum score alongside logged focus hours
              </Text>
            </View>
          </View>
          <View style={styles.segmentRow}>
            {(
              [
                { key: '14d', label: '14 Days' },
                { key: '30d', label: '30 Days' },
                { key: '84d', label: '12 Weeks' },
              ] as const
            ).map((item) => (
              <Pressable
                key={item.key}
                onPress={() => setRange(item.key)}
                style={[
                  styles.segmentBtn,
                  range === item.key && styles.segmentBtnActive,
                ]}
              >
                <Text
                  style={[
                    styles.segmentText,
                    range === item.key && styles.segmentTextActive,
                  ]}
                >
                  {item.label}
                </Text>
              </Pressable>
            ))}
          </View>
          <VelocityAreaChart data={velocityData} />
        </GlassCard>

        {/* Category Mastery Radar */}
        <GlassCard>
          <Text style={styles.cardTitle}>Category Mastery Balance</Text>
          <Text style={[styles.cardSub, { marginBottom: 12 }]}>
            Average target completion percentage across life domains
          </Text>
          <CategoryRadarChart data={stats.categoryRadar} />
        </GlassCard>

        {/* Targets Planned vs Achieved */}
        <GlassCard>
          <Text style={styles.cardTitle}>Targets Planned vs. Achieved</Text>
          <Text style={[styles.cardSub, { marginBottom: 14 }]}>
            Side-by-side comparison across weekly, monthly, and yearly horizons
          </Text>
          <HorizonBarChart horizons={stats.horizons} />
        </GlassCard>

        {/* 12-Week Consistency Matrix */}
        <GlassCard>
          <Text style={styles.cardTitle}>12-Week Consistency Matrix</Text>
          <Text style={[styles.cardSub, { marginBottom: 8 }]}>
            Tap any cell to inspect daily execution intensity
          </Text>
          <ConsistencyHeatmap days={heatmapDays} />
        </GlassCard>

        {/* Unlocked Achievements */}
        <GlassCard>
          <View style={styles.listHeader}>
            <Text style={styles.cardTitle}>Unlocked Achievements</Text>
            <Pressable onPress={() => router.push('/targets')}>
              <Text style={styles.linkAction}>All targets</Text>
            </Pressable>
          </View>

          {recentAchievements.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>
                No targets achieved yet. Mark a target complete to record your
                first achievement.
              </Text>
              <Pressable
                onPress={() => router.push('/targets')}
                style={styles.secondaryBtn}
              >
                <Text style={styles.secondaryBtnText}>Open Targets</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.dividerList}>
              {recentAchievements.map((target, idx) => (
                <View
                  key={target.id}
                  style={[
                    styles.listItem,
                    idx > 0 && styles.listItemBorder,
                  ]}
                >
                  <Award
                    size={16}
                    color={Colors.teal}
                    style={{ marginTop: 2 }}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.itemTitle} numberOfLines={1}>
                      {target.title}
                    </Text>
                    <Text style={styles.itemMeta}>
                      {target.timeframe.charAt(0).toUpperCase() +
                        target.timeframe.slice(1)}
                      ly · {target.category}
                      {target.ownerName ? ` · by ${target.ownerName}` : ''}
                    </Text>
                  </View>
                  <Text style={styles.achievementCount}>
                    {target.currentValue}/{target.targetValue} {target.unit}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </GlassCard>

        {/* Priority To-Do Queue */}
        <GlassCard>
          <View style={styles.listHeader}>
            <Text style={styles.cardTitle}>Priority To-Do Queue</Text>
            <Pressable onPress={() => router.push('/todos')}>
              <Text style={styles.linkAction}>Manage tasks</Text>
            </Pressable>
          </View>

          {upcomingTodos.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>
                Your task queue is clear. Add a task to keep daily momentum
                going.
              </Text>
              <Pressable
                onPress={() => router.push('/todos')}
                style={styles.secondaryBtn}
              >
                <Text style={styles.secondaryBtnText}>Create Task</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.dividerList}>
              {upcomingTodos.map((todo, idx) => (
                <Pressable
                  key={todo.id}
                  onPress={() =>
                    void updateTodo(todo.id, { completed: !todo.completed })
                  }
                  style={[styles.listItem, idx > 0 && styles.listItemBorder]}
                >
                  <View
                    style={[
                      styles.checkbox,
                      todo.completed && styles.checkboxChecked,
                    ]}
                  >
                    {todo.completed ? (
                      <Check size={12} color={Colors.teal} />
                    ) : null}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[
                        styles.itemTitle,
                        todo.completed && styles.itemTitleCompleted,
                      ]}
                      numberOfLines={1}
                    >
                      {todo.title}
                    </Text>
                    <Text style={styles.itemMeta}>
                      {todo.category} · {todo.priority} priority ·{' '}
                      {formatShortDate(todo.dueDate)}
                      {todo.ownerName ? ` · by ${todo.ownerName}` : ''}
                    </Text>
                  </View>
                </Pressable>
              ))}
            </View>
          )}
        </GlassCard>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 36,
    gap: 16,
    maxWidth: 960,
    width: '100%',
    alignSelf: 'center',
  },
  hero: {
    gap: 8,
    paddingVertical: 6,
  },
  heroTitle: {
    fontFamily: Fonts.displayBold,
    fontSize: 26,
    lineHeight: 32,
    color: '#FFFFFF',
    letterSpacing: -0.5,
  },
  heroSubtitle: {
    fontFamily: Fonts.sans,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.textSecondary,
  },
  heroCta: {
    marginTop: 6,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.sky,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  heroCtaText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 13,
    color: Colors.slate950,
  },
  kpiRow: {
    flexDirection: 'row',
  },
  kpiCell: {
    flex: 1,
    padding: 16,
  },
  kpiBorderRight: {
    borderRightWidth: 1,
    borderRightColor: Colors.divider,
  },
  kpiBorderBottom: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
  kpiLabel: {
    fontFamily: Fonts.sansMedium,
    fontSize: 11,
    color: Colors.textMuted,
  },
  kpiValue: {
    fontFamily: Fonts.monoSemiBold,
    fontSize: 25,
    color: '#FFFFFF',
    marginTop: 6,
  },
  kpiMeta: {
    fontFamily: Fonts.sans,
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 4,
  },
  sectionStack: {
    gap: 12,
  },
  horizonCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
  },
  horizonLeft: {
    flex: 1,
    gap: 4,
  },
  horizonLabel: {
    fontFamily: Fonts.sansMedium,
    fontSize: 11,
    color: Colors.textMuted,
  },
  horizonCount: {
    fontFamily: Fonts.display,
    fontSize: 19,
    color: '#FFFFFF',
  },
  horizonSub: {
    fontFamily: Fonts.sans,
    fontSize: 12,
    color: Colors.textMuted,
  },
  horizonLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  horizonLinkText: {
    fontFamily: Fonts.sansMedium,
    fontSize: 12,
    color: Colors.sky,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  cardTitle: {
    fontFamily: Fonts.display,
    fontSize: 17,
    color: '#FFFFFF',
  },
  cardSub: {
    fontFamily: Fonts.sans,
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
  },
  segmentRow: {
    flexDirection: 'row',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: Colors.divider,
    borderRadius: 10,
    padding: 3,
    marginTop: 12,
    marginBottom: 14,
  },
  segmentBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 7,
    borderRadius: 7,
  },
  segmentBtnActive: {
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  segmentText: {
    fontFamily: Fonts.sansMedium,
    fontSize: 12,
    color: Colors.textMuted,
  },
  segmentTextActive: {
    color: '#FFFFFF',
  },
  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  linkAction: {
    fontFamily: Fonts.sansMedium,
    fontSize: 12,
    color: Colors.sky,
  },
  emptyBox: {
    paddingVertical: 20,
    alignItems: 'center',
    gap: 12,
  },
  emptyText: {
    fontFamily: Fonts.sans,
    fontSize: 13,
    color: Colors.textMuted,
    textAlign: 'center',
    lineHeight: 19,
  },
  secondaryBtn: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  secondaryBtnText: {
    fontFamily: Fonts.sansMedium,
    fontSize: 12,
    color: '#FFFFFF',
  },
  dividerList: {
    gap: 0,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingVertical: 12,
  },
  listItemBorder: {
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
  },
  itemTitle: {
    fontFamily: Fonts.sansMedium,
    fontSize: 14,
    color: Colors.text,
  },
  itemTitleCompleted: {
    color: Colors.textDim,
    textDecorationLine: 'line-through',
  },
  itemMeta: {
    fontFamily: Fonts.sans,
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 3,
  },
  achievementCount: {
    fontFamily: Fonts.mono,
    fontSize: 11,
    color: Colors.teal,
    marginTop: 2,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: Colors.textDim,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  checkboxChecked: {
    borderColor: Colors.teal,
    backgroundColor: 'rgba(45, 212, 191, 0.18)',
  },
});
