import React, { useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Award,
  Edit3,
  Minus,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react-native';
import { AppHeader } from '@/components/AppHeader';
import { AuraBackground } from '@/components/AuraBackground';
import { GlassCard } from '@/components/GlassCard';
import { useWorkspace } from '@/components/WorkspaceProvider';
import { Colors, Fonts } from '@/src/constants/theme';
import { getTodayISO } from '@/src/lib/seed-data';
import type {
  TargetCategory,
  TargetItem,
  Timeframe,
} from '@/src/lib/types';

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

export default function TargetsScreen() {
  const params = useLocalSearchParams<{ timeframe?: string; new?: string }>();
  const initialTimeframe: 'all' | Timeframe =
    params.timeframe === 'week' ||
    params.timeframe === 'month' ||
    params.timeframe === 'year'
      ? params.timeframe
      : 'all';

  const {
    targets,
    stats,
    addTarget,
    updateTarget,
    deleteTarget,
    refreshWorkspace,
  } = useWorkspace();

  const [timeframeFilter, setTimeframeFilter] = useState<'all' | Timeframe>(
    initialTimeframe
  );
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'active' | 'achieved'
  >('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | TargetCategory>(
    'all'
  );
  const [showForm, setShowForm] = useState(params.new === '1');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [timeframe, setTimeframe] = useState<Timeframe>(
    initialTimeframe === 'all' ? 'week' : initialTimeframe
  );
  const [category, setCategory] = useState<TargetCategory>('Career');
  const [currentValue, setCurrentValue] = useState('0');
  const [targetValue, setTargetValue] = useState('5');
  const [unit, setUnit] = useState('sessions');
  const [deadline, setDeadline] = useState(getTodayISO());
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (
      params.timeframe === 'week' ||
      params.timeframe === 'month' ||
      params.timeframe === 'year'
    ) {
      setTimeframeFilter(params.timeframe);
    }
  }, [params.timeframe]);

  useEffect(() => {
    if (params.new === '1') {
      setShowForm(true);
    }
  }, [params.new]);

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
    setCurrentValue('0');
    setTargetValue('5');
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
    setCurrentValue(String(target.currentValue));
    setTargetValue(String(target.targetValue));
    setUnit(target.unit);
    setDeadline(target.deadline);
    setShowForm(true);
  };

  const handleSubmit = async () => {
    if (!title.trim() || submitting) return;
    setSubmitting(true);
    try {
      const parsedCurrent = Math.max(0, Number(currentValue) || 0);
      const parsedTarget = Math.max(1, Number(targetValue) || 1);
      const normalizedDeadline = /^\d{4}-\d{2}-\d{2}$/.test(deadline.trim())
        ? deadline.trim()
        : getTodayISO();

      if (editingId !== null) {
        await updateTarget(editingId, {
          title: title.trim(),
          description: description.trim(),
          timeframe,
          category,
          currentValue: parsedCurrent,
          targetValue: parsedTarget,
          unit: unit.trim() || 'milestones',
          deadline: normalizedDeadline,
        });
      } else {
        await addTarget({
          title: title.trim(),
          description: description.trim(),
          timeframe,
          category,
          currentValue: parsedCurrent,
          targetValue: parsedTarget,
          unit: unit.trim() || 'milestones',
          deadline: normalizedDeadline,
        });
      }
      resetForm();
      setShowForm(false);
    } finally {
      setSubmitting(false);
    }
  };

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
      <AuraBackground route="targets" />
      <AppHeader breadcrumb="Targets & Achievements" />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void onRefresh()}
            tintColor={Colors.sky}
          />
        }
      >
        {/* Header */}
        <View style={styles.pageHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.pageTitle}>Targets & Achievements</Text>
            <Text style={styles.pageMeta}>
              Weekly sprints, monthly deliverables, and yearly milestones.
            </Text>
          </View>
          <Pressable
            onPress={() => (showForm ? setShowForm(false) : openCreateForm())}
            style={({ pressed }) => [
              styles.addBtn,
              pressed && { opacity: 0.85 },
            ]}
          >
            {showForm ? (
              <X size={16} color={Colors.slate950} />
            ) : (
              <Plus size={16} color={Colors.slate950} />
            )}
            <Text style={styles.addBtnText}>
              {showForm ? 'Close' : 'New Target'}
            </Text>
          </Pressable>
        </View>

        {/* Horizon Summary Strip */}
        <GlassCard padded={false}>
          {stats.horizons.map((h, idx) => {
            const isSelected = timeframeFilter === h.timeframe;
            return (
              <Pressable
                key={h.timeframe}
                onPress={() =>
                  setTimeframeFilter(isSelected ? 'all' : h.timeframe)
                }
                style={[
                  styles.horizonItem,
                  idx > 0 && styles.horizonItemBorder,
                  isSelected && styles.horizonItemSelected,
                ]}
              >
                <View style={styles.horizonRowTop}>
                  <Text style={styles.horizonLabel}>{h.label} Targets</Text>
                  <Text style={styles.horizonPct}>{h.avgProgress}%</Text>
                </View>
                <Text style={styles.horizonCount}>
                  {h.achieved}{' '}
                  <Text style={styles.horizonTotal}>/ {h.total} achieved</Text>
                </Text>
                <View style={styles.track}>
                  <LinearGradient
                    colors={[Colors.sky, Colors.teal]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={[styles.fill, { width: `${h.avgProgress}%` }]}
                  />
                </View>
              </Pressable>
            );
          })}
        </GlassCard>

        {/* Create / Edit Form */}
        {showForm ? (
          <GlassCard style={styles.formCard}>
            <View style={styles.formHeader}>
              <Text style={styles.formTitle}>
                {editingId !== null ? 'Edit Target' : 'Create Target'}
              </Text>
              <Pressable
                onPress={() => {
                  resetForm();
                  setShowForm(false);
                }}
                style={styles.iconBtn}
              >
                <X size={16} color={Colors.textMuted} />
              </Pressable>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Target Title</Text>
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder="e.g. Complete 12 deep-work sprints"
                placeholderTextColor={Colors.textDim}
                style={styles.input}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Description</Text>
              <TextInput
                value={description}
                onChangeText={setDescription}
                placeholder="Define what success looks like for this milestone"
                placeholderTextColor={Colors.textDim}
                style={styles.input}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Horizon</Text>
              <View style={styles.chipRow}>
                {TIMEFRAMES.map((tf) => (
                  <Pressable
                    key={tf.key}
                    onPress={() => setTimeframe(tf.key)}
                    style={[
                      styles.chip,
                      timeframe === tf.key && styles.chipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        timeframe === tf.key && styles.chipTextActive,
                      ]}
                    >
                      {tf.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Category</Text>
              <View style={styles.chipRow}>
                {CATEGORIES.map((c) => (
                  <Pressable
                    key={c}
                    onPress={() => setCategory(c)}
                    style={[
                      styles.chip,
                      category === c && styles.chipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        category === c && styles.chipTextActive,
                      ]}
                    >
                      {c}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={styles.tripleRow}>
              <View style={{ flex: 1, gap: 6 }}>
                <Text style={styles.fieldLabel}>Current</Text>
                <TextInput
                  value={currentValue}
                  onChangeText={setCurrentValue}
                  keyboardType="numeric"
                  style={[styles.input, { fontFamily: Fonts.mono }]}
                />
              </View>
              <View style={{ flex: 1, gap: 6 }}>
                <Text style={styles.fieldLabel}>Goal</Text>
                <TextInput
                  value={targetValue}
                  onChangeText={setTargetValue}
                  keyboardType="numeric"
                  style={[styles.input, { fontFamily: Fonts.mono }]}
                />
              </View>
              <View style={{ flex: 1.3, gap: 6 }}>
                <Text style={styles.fieldLabel}>Unit</Text>
                <TextInput
                  value={unit}
                  onChangeText={setUnit}
                  placeholder="sessions"
                  placeholderTextColor={Colors.textDim}
                  style={styles.input}
                />
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Target Date (YYYY-MM-DD)</Text>
              <TextInput
                value={deadline}
                onChangeText={setDeadline}
                placeholder="2026-12-31"
                placeholderTextColor={Colors.textDim}
                style={[styles.input, { fontFamily: Fonts.mono }]}
              />
            </View>

            <View style={styles.formActions}>
              <Pressable
                onPress={() => {
                  resetForm();
                  setShowForm(false);
                }}
                style={styles.cancelBtn}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={() => void handleSubmit()}
                disabled={submitting || !title.trim()}
                style={[
                  styles.submitBtn,
                  (!title.trim() || submitting) && { opacity: 0.55 },
                ]}
              >
                <Text style={styles.submitBtnText}>
                  {editingId !== null ? 'Save Target' : 'Create Target'}
                </Text>
              </Pressable>
            </View>
          </GlassCard>
        ) : null}

        {/* Filter Controls */}
        <View style={styles.filtersWrap}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}
          >
            {(
              [
                { key: 'all', label: 'All Horizons' },
                { key: 'week', label: 'Week' },
                { key: 'month', label: 'Month' },
                { key: 'year', label: 'Year' },
              ] as const
            ).map((tf) => (
              <Pressable
                key={tf.key}
                onPress={() => setTimeframeFilter(tf.key)}
                style={[
                  styles.filterPill,
                  timeframeFilter === tf.key && styles.filterPillActive,
                ]}
              >
                <Text
                  style={[
                    styles.filterPillText,
                    timeframeFilter === tf.key && styles.filterPillTextActive,
                  ]}
                >
                  {tf.label}
                </Text>
              </Pressable>
            ))}

            <View style={styles.filterDivider} />

            {(['all', 'active', 'achieved'] as const).map((st) => (
              <Pressable
                key={st}
                onPress={() => setStatusFilter(st)}
                style={[
                  styles.filterPill,
                  statusFilter === st && styles.filterPillActive,
                ]}
              >
                <Text
                  style={[
                    styles.filterPillText,
                    statusFilter === st && styles.filterPillTextActive,
                  ]}
                >
                  {st.charAt(0).toUpperCase() + st.slice(1)}
                </Text>
              </Pressable>
            ))}
          </ScrollView>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}
          >
            {(['all', ...CATEGORIES] as const).map((cat) => (
              <Pressable
                key={cat}
                onPress={() => setCategoryFilter(cat)}
                style={[
                  styles.filterPill,
                  categoryFilter === cat && styles.filterPillActive,
                ]}
              >
                <Text
                  style={[
                    styles.filterPillText,
                    categoryFilter === cat && styles.filterPillTextActive,
                  ]}
                >
                  {cat === 'all' ? 'All Categories' : cat}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        {/* Targets List */}
        {filteredTargets.length === 0 ? (
          <GlassCard>
            <View style={styles.emptyBox}>
              <Text style={styles.emptyTitle}>No targets in this view</Text>
              <Text style={styles.emptyText}>
                Create a weekly, monthly, or yearly target to start tracking
                achievements.
              </Text>
              <Pressable onPress={openCreateForm} style={styles.addBtn}>
                <Plus size={14} color={Colors.slate950} />
                <Text style={styles.addBtnText}>Create Target</Text>
              </Pressable>
            </View>
          </GlassCard>
        ) : (
          <View style={styles.cardsStack}>
            {filteredTargets.map((target) => {
              const pct = Math.min(
                100,
                Math.round(
                  (target.currentValue / Math.max(1, target.targetValue)) * 100
                )
              );

              return (
                <GlassCard key={target.id} style={styles.targetCard}>
                  <View style={styles.targetHeader}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.targetTitle}>{target.title}</Text>
                      <Text style={styles.targetMeta}>
                        {target.timeframe.charAt(0).toUpperCase() +
                          target.timeframe.slice(1)}
                        ly · {target.category} · Due{' '}
                        {formatDateLabel(target.deadline)}
                        {target.ownerName ? ` · by ${target.ownerName}` : ''}
                        {target.achieved ? (
                          <Text style={{ color: Colors.teal }}> · Achieved</Text>
                        ) : null}
                      </Text>
                    </View>
                    <View style={styles.targetTopActions}>
                      <Pressable
                        onPress={() => startEdit(target)}
                        accessibilityLabel={`Edit ${target.title}`}
                        style={styles.iconBtn}
                      >
                        <Edit3 size={15} color={Colors.textMuted} />
                      </Pressable>
                      <Pressable
                        onPress={() => void deleteTarget(target.id)}
                        accessibilityLabel={`Delete ${target.title}`}
                        style={styles.iconBtn}
                      >
                        <Trash2 size={15} color={Colors.rose} />
                      </Pressable>
                    </View>
                  </View>

                  {target.description ? (
                    <Text style={styles.targetDesc}>{target.description}</Text>
                  ) : null}

                  <View style={styles.progressSection}>
                    <View style={styles.progressHeader}>
                      <Text style={styles.progressCount}>
                        {target.currentValue} / {target.targetValue}{' '}
                        {target.unit}
                      </Text>
                      <Text
                        style={[
                          styles.progressPct,
                          { color: target.achieved ? Colors.teal : Colors.sky },
                        ]}
                      >
                        {pct}%
                      </Text>
                    </View>
                    <View style={styles.track}>
                      <LinearGradient
                        colors={
                          target.achieved
                            ? ['#5EEAD4', '#34D399']
                            : [Colors.sky, Colors.indigo, Colors.teal]
                        }
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={[styles.fill, { width: `${pct}%` }]}
                      />
                    </View>
                  </View>

                  <View style={styles.targetFooter}>
                    <View style={styles.stepperGroup}>
                      <Pressable
                        disabled={target.currentValue <= 0}
                        onPress={() =>
                          void updateTarget(target.id, {
                            currentValue: Math.max(0, target.currentValue - 1),
                          })
                        }
                        accessibilityLabel={`Decrease progress for ${target.title}`}
                        style={[
                          styles.stepperBtn,
                          target.currentValue <= 0 && { opacity: 0.4 },
                        ]}
                      >
                        <Minus size={15} color={Colors.text} />
                      </Pressable>
                      <Pressable
                        onPress={() =>
                          void updateTarget(target.id, {
                            currentValue: target.currentValue + 1,
                          })
                        }
                        accessibilityLabel={`Increase progress for ${target.title}`}
                        style={styles.stepperBtn}
                      >
                        <Plus size={15} color={Colors.text} />
                      </Pressable>
                    </View>

                    <Pressable
                      onPress={() =>
                        void updateTarget(target.id, {
                          achieved: !target.achieved,
                        })
                      }
                      style={[
                        styles.achieveBtn,
                        target.achieved
                          ? styles.achieveBtnReopen
                          : styles.achieveBtnMark,
                      ]}
                    >
                      {target.achieved ? (
                        <>
                          <RotateCcw size={13} color={Colors.textSecondary} />
                          <Text style={styles.achieveTextReopen}>
                            Reopen Target
                          </Text>
                        </>
                      ) : (
                        <>
                          <Award size={13} color={Colors.slate950} />
                          <Text style={styles.achieveTextMark}>
                            Mark Achieved
                          </Text>
                        </>
                      )}
                    </Pressable>
                  </View>
                </GlassCard>
              );
            })}
          </View>
        )}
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
    gap: 14,
    maxWidth: 960,
    width: '100%',
    alignSelf: 'center',
  },
  pageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  pageTitle: {
    fontFamily: Fonts.displayBold,
    fontSize: 24,
    color: '#FFFFFF',
  },
  pageMeta: {
    fontFamily: Fonts.sans,
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 3,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.sky,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  addBtnText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 13,
    color: Colors.slate950,
  },
  horizonItem: {
    padding: 16,
    gap: 8,
  },
  horizonItemBorder: {
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
  },
  horizonItemSelected: {
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  horizonRowTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  horizonLabel: {
    fontFamily: Fonts.sansMedium,
    fontSize: 12,
    color: Colors.textMuted,
  },
  horizonPct: {
    fontFamily: Fonts.monoSemiBold,
    fontSize: 13,
    color: Colors.sky,
  },
  horizonCount: {
    fontFamily: Fonts.monoSemiBold,
    fontSize: 20,
    color: '#FFFFFF',
  },
  horizonTotal: {
    fontFamily: Fonts.sans,
    fontSize: 13,
    color: Colors.textMuted,
  },
  track: {
    height: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.08)',
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 999,
  },
  formCard: {
    gap: 12,
  },
  formHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  formTitle: {
    fontFamily: Fonts.display,
    fontSize: 17,
    color: '#FFFFFF',
  },
  fieldGroup: {
    gap: 6,
  },
  fieldLabel: {
    fontFamily: Fonts.sansMedium,
    fontSize: 12,
    color: Colors.textSecondary,
  },
  input: {
    backgroundColor: Colors.glassInput,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 10,
    fontFamily: Fonts.sans,
    fontSize: 14,
    color: '#FFFFFF',
  },
  tripleRow: {
    flexDirection: 'row',
    gap: 10,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    backgroundColor: 'rgba(255,255,255,0.04)',
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  chipActive: {
    backgroundColor: 'rgba(56, 189, 248, 0.22)',
    borderColor: Colors.sky,
  },
  chipText: {
    fontFamily: Fonts.sansMedium,
    fontSize: 12,
    color: Colors.textMuted,
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  formActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 4,
  },
  cancelBtn: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  cancelBtnText: {
    fontFamily: Fonts.sansMedium,
    fontSize: 12,
    color: Colors.textSecondary,
  },
  submitBtn: {
    borderRadius: 10,
    backgroundColor: Colors.sky,
    paddingHorizontal: 16,
    paddingVertical: 9,
  },
  submitBtnText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 12,
    color: Colors.slate950,
  },
  filtersWrap: {
    gap: 8,
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  filterPill: {
    borderRadius: 9,
    borderWidth: 1,
    borderColor: Colors.divider,
    backgroundColor: 'rgba(255,255,255,0.04)',
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  filterPillActive: {
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderColor: Colors.glassBorderStrong,
  },
  filterPillText: {
    fontFamily: Fonts.sansMedium,
    fontSize: 12,
    color: Colors.textMuted,
  },
  filterPillTextActive: {
    color: '#FFFFFF',
  },
  filterDivider: {
    width: 1,
    height: 18,
    backgroundColor: Colors.divider,
    marginHorizontal: 4,
  },
  emptyBox: {
    paddingVertical: 26,
    alignItems: 'center',
    gap: 10,
  },
  emptyTitle: {
    fontFamily: Fonts.display,
    fontSize: 17,
    color: '#FFFFFF',
  },
  emptyText: {
    fontFamily: Fonts.sans,
    fontSize: 13,
    color: Colors.textMuted,
    textAlign: 'center',
  },
  cardsStack: {
    gap: 12,
  },
  targetCard: {
    gap: 12,
  },
  targetHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  targetTitle: {
    fontFamily: Fonts.display,
    fontSize: 17,
    color: '#FFFFFF',
  },
  targetMeta: {
    fontFamily: Fonts.sans,
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 3,
  },
  targetTopActions: {
    flexDirection: 'row',
    gap: 4,
  },
  iconBtn: {
    padding: 7,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  targetDesc: {
    fontFamily: Fonts.sans,
    fontSize: 13,
    lineHeight: 19,
    color: Colors.textSecondary,
  },
  progressSection: {
    gap: 6,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressCount: {
    fontFamily: Fonts.mono,
    fontSize: 12,
    color: Colors.textSecondary,
  },
  progressPct: {
    fontFamily: Fonts.monoSemiBold,
    fontSize: 12,
  },
  targetFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
    paddingTop: 12,
  },
  stepperGroup: {
    flexDirection: 'row',
    gap: 8,
  },
  stepperBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    backgroundColor: 'rgba(255,255,255,0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  achieveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 10,
    paddingHorizontal: 13,
    paddingVertical: 9,
  },
  achieveBtnMark: {
    backgroundColor: Colors.teal,
  },
  achieveBtnReopen: {
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  achieveTextMark: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 12,
    color: Colors.slate950,
  },
  achieveTextReopen: {
    fontFamily: Fonts.sansMedium,
    fontSize: 12,
    color: Colors.textSecondary,
  },
});
