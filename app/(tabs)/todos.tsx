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
  Check,
  Edit3,
  Plus,
  Search,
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
  TodoCategory,
  TodoItem,
  TodoPriority,
} from '@/src/lib/types';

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

export default function TodosScreen() {
  const params = useLocalSearchParams<{ new?: string }>();
  const {
    todos,
    targets,
    addTodo,
    updateTodo,
    deleteTodo,
    refreshWorkspace,
  } = useWorkspace();

  const [showForm, setShowForm] = useState(params.new === '1');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'completed'>(
    'all'
  );
  const [priorityFilter, setPriorityFilter] = useState<'all' | TodoPriority>(
    'all'
  );
  const [refreshing, setRefreshing] = useState(false);

  // Form state
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [priority, setPriority] = useState<TodoPriority>('medium');
  const [category, setCategory] = useState<TodoCategory>('Career');
  const [dueDate, setDueDate] = useState(getTodayISO());
  const [linkedTargetId, setLinkedTargetId] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (params.new === '1') {
      setShowForm(true);
    }
  }, [params.new]);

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
    setLinkedTargetId(null);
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
    setLinkedTargetId(todo.linkedTargetId);
    setShowForm(true);
  };

  const handleSubmit = async () => {
    if (!title.trim() || submitting) return;
    setSubmitting(true);
    try {
      const normalizedDue = /^\d{4}-\d{2}-\d{2}$/.test(dueDate.trim())
        ? dueDate.trim()
        : getTodayISO();

      if (editingId !== null) {
        await updateTodo(editingId, {
          title: title.trim(),
          notes: notes.trim(),
          priority,
          category,
          dueDate: normalizedDue,
          linkedTargetId,
        });
      } else {
        await addTodo({
          title: title.trim(),
          notes: notes.trim(),
          priority,
          category,
          dueDate: normalizedDue,
          linkedTargetId,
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
      <AuraBackground route="todos" />
      <AppHeader breadcrumb="To-Do" />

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
            <Text style={styles.pageTitle}>To-Do Workspace</Text>
            <Text style={styles.pageMeta}>
              {activeCount} active · {completedCount} completed · {completionPct}%
              rate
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
              {showForm ? 'Close' : 'Add Task'}
            </Text>
          </Pressable>
        </View>

        {/* Progress Bar */}
        <GlassCard>
          <View style={styles.progressHeader}>
            <Text style={styles.progressLabel}>Overall task progress</Text>
            <Text style={styles.progressValue}>
              {completedCount} / {todos.length} done ({completionPct}%)
            </Text>
          </View>
          <View style={styles.progressTrack}>
            <LinearGradient
              colors={[Colors.sky, Colors.teal, Colors.indigo]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={[styles.progressFill, { width: `${completionPct}%` }]}
            />
          </View>
        </GlassCard>

        {/* Create / Edit Composer */}
        {showForm ? (
          <GlassCard style={styles.formCard}>
            <View style={styles.formHeader}>
              <Text style={styles.formTitle}>
                {editingId !== null ? 'Edit Task' : 'Create New Task'}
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
              <Text style={styles.fieldLabel}>Task Title</Text>
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder="e.g. Finish architecture review for launch"
                placeholderTextColor={Colors.textDim}
                style={styles.input}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Details (optional)</Text>
              <TextInput
                value={notes}
                onChangeText={setNotes}
                placeholder="Add quick context or acceptance criteria"
                placeholderTextColor={Colors.textDim}
                style={styles.input}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Priority</Text>
              <View style={styles.chipRow}>
                {PRIORITIES.map((p) => (
                  <Pressable
                    key={p}
                    onPress={() => setPriority(p)}
                    style={[
                      styles.chip,
                      priority === p && styles.chipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        priority === p && styles.chipTextActive,
                      ]}
                    >
                      {p.charAt(0).toUpperCase() + p.slice(1)}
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

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Due Date (YYYY-MM-DD)</Text>
              <TextInput
                value={dueDate}
                onChangeText={setDueDate}
                placeholder="2026-12-10"
                placeholderTextColor={Colors.textDim}
                style={[styles.input, { fontFamily: Fonts.mono }]}
              />
            </View>

            {targets.length > 0 ? (
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Link to Target (optional)</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.chipRow}
                >
                  <Pressable
                    onPress={() => setLinkedTargetId(null)}
                    style={[
                      styles.chip,
                      linkedTargetId === null && styles.chipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        linkedTargetId === null && styles.chipTextActive,
                      ]}
                    >
                      None
                    </Text>
                  </Pressable>
                  {targets.map((t) => (
                    <Pressable
                      key={t.id}
                      onPress={() => setLinkedTargetId(t.id)}
                      style={[
                        styles.chip,
                        linkedTargetId === t.id && styles.chipActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          linkedTargetId === t.id && styles.chipTextActive,
                        ]}
                        numberOfLines={1}
                      >
                        {t.title}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
            ) : null}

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
                  {editingId !== null ? 'Save Changes' : 'Create Task'}
                </Text>
              </Pressable>
            </View>
          </GlassCard>
        ) : null}

        {/* Search & Filters */}
        <View style={styles.filterSection}>
          <View style={styles.searchWrap}>
            <Search size={16} color={Colors.textDim} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search tasks by title, notes, or category..."
              placeholderTextColor={Colors.textDim}
              style={styles.searchInput}
            />
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}
          >
            {(['all', 'active', 'completed'] as const).map((s) => (
              <Pressable
                key={s}
                onPress={() => setStatusFilter(s)}
                style={[
                  styles.filterPill,
                  statusFilter === s && styles.filterPillActive,
                ]}
              >
                <Text
                  style={[
                    styles.filterPillText,
                    statusFilter === s && styles.filterPillTextActive,
                  ]}
                >
                  {s.charAt(0).toUpperCase() + s.slice(1)}
                </Text>
              </Pressable>
            ))}
            <View style={styles.filterDivider} />
            {(['all', 'high', 'medium', 'low'] as const).map((p) => (
              <Pressable
                key={p}
                onPress={() => setPriorityFilter(p)}
                style={[
                  styles.filterPill,
                  priorityFilter === p && styles.filterPillActive,
                ]}
              >
                <Text
                  style={[
                    styles.filterPillText,
                    priorityFilter === p && styles.filterPillTextActive,
                  ]}
                >
                  {p === 'all'
                    ? 'Any Priority'
                    : p.charAt(0).toUpperCase() + p.slice(1)}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        {/* Task List */}
        <GlassCard padded={false}>
          {filteredTodos.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyTitle}>No matching tasks</Text>
              <Text style={styles.emptyText}>
                {todos.length === 0
                  ? 'Start building momentum by adding your first task.'
                  : 'Adjust your search or filters to view other tasks.'}
              </Text>
              <Pressable onPress={openCreateForm} style={styles.addBtn}>
                <Plus size={14} color={Colors.slate950} />
                <Text style={styles.addBtnText}>Add Task</Text>
              </Pressable>
            </View>
          ) : (
            filteredTodos.map((todo, idx) => {
              const linkedTitle = todo.linkedTargetId
                ? targetTitleMap.get(todo.linkedTargetId)
                : null;
              const priorityColor =
                todo.priority === 'high'
                  ? Colors.amber
                  : todo.priority === 'medium'
                  ? Colors.sky
                  : Colors.textMuted;

              return (
                <View
                  key={todo.id}
                  style={[
                    styles.todoRow,
                    idx > 0 && styles.todoRowBorder,
                  ]}
                >
                  <Pressable
                    onPress={() =>
                      void updateTodo(todo.id, { completed: !todo.completed })
                    }
                    style={styles.todoMain}
                  >
                    <View
                      style={[
                        styles.checkbox,
                        todo.completed && styles.checkboxChecked,
                      ]}
                    >
                      {todo.completed ? (
                        <Check size={13} color={Colors.teal} />
                      ) : null}
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          styles.todoTitle,
                          todo.completed && styles.todoTitleDone,
                        ]}
                      >
                        {todo.title}
                      </Text>
                      {todo.notes ? (
                        <Text style={styles.todoNotes}>{todo.notes}</Text>
                      ) : null}
                      <Text style={styles.todoMeta}>
                        {todo.category} ·{' '}
                        <Text style={{ color: priorityColor }}>
                          {todo.priority} priority
                        </Text>{' '}
                        · Due {formatDateLabel(todo.dueDate)}
                        {todo.ownerName ? ` · by ${todo.ownerName}` : ''}
                        {linkedTitle ? ` · Target: ${linkedTitle}` : ''}
                      </Text>
                    </View>
                  </Pressable>

                  <View style={styles.todoActions}>
                    <Pressable
                      onPress={() => startEdit(todo)}
                      accessibilityLabel={`Edit ${todo.title}`}
                      style={styles.iconBtn}
                    >
                      <Edit3 size={15} color={Colors.textMuted} />
                    </Pressable>
                    <Pressable
                      onPress={() => void deleteTodo(todo.id)}
                      accessibilityLabel={`Delete ${todo.title}`}
                      style={styles.iconBtn}
                    >
                      <Trash2 size={15} color={Colors.rose} />
                    </Pressable>
                  </View>
                </View>
              );
            })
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
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  progressLabel: {
    fontFamily: Fonts.sans,
    fontSize: 12,
    color: Colors.textSecondary,
  },
  progressValue: {
    fontFamily: Fonts.monoSemiBold,
    fontSize: 12,
    color: Colors.sky,
  },
  progressTrack: {
    height: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.08)',
    overflow: 'hidden',
  },
  progressFill: {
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
    maxWidth: 180,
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
  filterSection: {
    gap: 10,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.glassInput,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 9,
  },
  searchInput: {
    flex: 1,
    fontFamily: Fonts.sans,
    fontSize: 14,
    color: '#FFFFFF',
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
    padding: 32,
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
  todoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  todoRowBorder: {
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
  },
  todoMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: Colors.textDim,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  checkboxChecked: {
    borderColor: Colors.teal,
    backgroundColor: 'rgba(45, 212, 191, 0.2)',
  },
  todoTitle: {
    fontFamily: Fonts.sansMedium,
    fontSize: 14,
    color: Colors.text,
  },
  todoTitleDone: {
    color: Colors.textDim,
    textDecorationLine: 'line-through',
  },
  todoNotes: {
    fontFamily: Fonts.sans,
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 3,
  },
  todoMeta: {
    fontFamily: Fonts.sans,
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 5,
  },
  todoActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  iconBtn: {
    padding: 7,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
});
