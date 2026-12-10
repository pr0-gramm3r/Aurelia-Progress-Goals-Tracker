import React, { useMemo, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  Edit3,
  Eye,
  EyeOff,
  Lock,
  Pin,
  Plus,
  Search,
  Shield,
  Trash2,
  X,
} from 'lucide-react-native';
import { AppHeader } from '@/components/AppHeader';
import { AuraBackground } from '@/components/AuraBackground';
import { GlassCard } from '@/components/GlassCard';
import { useWorkspace } from '@/components/WorkspaceProvider';
import { Colors, Fonts } from '@/src/constants/theme';
import type { NoteCategory, PrivateNoteItem } from '@/src/lib/types';

const CATEGORIES: NoteCategory[] = [
  'Personal',
  'Strategy',
  'Reflections',
  'Ideas',
  'Vault',
];

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function NotesScreen() {
  const { notes, addNote, updateNote, deleteNote, refreshWorkspace } =
    useWorkspace();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | NoteCategory>(
    'all'
  );
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [revealedIds, setRevealedIds] = useState<Record<number, boolean>>({});
  const [isCreating, setIsCreating] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Composer / Editor fields
  const [draftTitle, setDraftTitle] = useState('');
  const [draftContent, setDraftContent] = useState('');
  const [draftCategory, setDraftCategory] = useState<NoteCategory>('Personal');
  const [draftPinned, setDraftPinned] = useState(false);
  const [saving, setSaving] = useState(false);

  const filteredNotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notes.filter((note) => {
      if (categoryFilter !== 'all' && note.category !== categoryFilter)
        return false;
      // Search strictly against title & category so private body text cannot be leaked
      if (
        q &&
        !note.title.toLowerCase().includes(q) &&
        !note.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [notes, search, categoryFilter]);

  const selectedNote: PrivateNoteItem | null = useMemo(
    () => notes.find((n) => n.id === selectedId) ?? null,
    [notes, selectedId]
  );

  const isSelectedRevealed =
    selectedNote !== null && Boolean(revealedIds[selectedNote.id]);
  const hasAnyRevealed = Object.values(revealedIds).some(Boolean);

  const handleSelectNote = (note: PrivateNoteItem) => {
    setIsCreating(false);
    setIsEditing(false);
    setSelectedId(note.id);
    setRevealedIds({});
  };

  const toggleReveal = (id: number) => {
    setRevealedIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const lockAll = () => {
    setRevealedIds({});
    setIsEditing(false);
  };

  const openCreateMode = () => {
    setIsEditing(false);
    setSelectedId(null);
    setRevealedIds({});
    setDraftTitle('');
    setDraftContent('');
    setDraftCategory('Personal');
    setDraftPinned(false);
    setIsCreating(true);
  };

  const startEditingSelected = () => {
    if (!selectedNote) return;
    setDraftTitle(selectedNote.title);
    setDraftContent(selectedNote.content);
    setDraftCategory(selectedNote.category);
    setDraftPinned(selectedNote.pinned);
    setIsEditing(true);
  };

  const handleSaveCreate = async () => {
    if (!draftTitle.trim() || !draftContent.trim() || saving) return;
    setSaving(true);
    try {
      const created = await addNote({
        title: draftTitle.trim(),
        content: draftContent,
        category: draftCategory,
        pinned: draftPinned,
      });
      setIsCreating(false);
      setDraftTitle('');
      setDraftContent('');
      if (created) {
        setSelectedId(created.id);
        setRevealedIds({});
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSaveEdit = async () => {
    if (!selectedNote || !draftTitle.trim() || !draftContent.trim() || saving)
      return;
    setSaving(true);
    try {
      await updateNote(selectedNote.id, {
        title: draftTitle.trim(),
        content: draftContent,
        category: draftCategory,
        pinned: draftPinned,
      });
      setIsEditing(false);
      setRevealedIds({});
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSelected = async () => {
    if (!selectedNote) return;
    const idToRemove = selectedNote.id;
    await deleteNote(idToRemove);
    setSelectedId(null);
    setIsEditing(false);
    setRevealedIds({});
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
      <AuraBackground route="notes" />
      <AppHeader breadcrumb="Private Notes" />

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
            <Text style={styles.pageTitle}>Private Notes Vault</Text>
            <Text style={styles.pageMeta}>
              Only titles appear in your directory. Content remains veiled until
              explicitly revealed.
            </Text>
          </View>

          <View style={styles.headerActions}>
            {hasAnyRevealed ? (
              <Pressable onPress={lockAll} style={styles.hideAllBtn}>
                <EyeOff size={15} color={Colors.sky} />
                <Text style={styles.hideAllText}>Hide All</Text>
              </Pressable>
            ) : null}
            <Pressable onPress={openCreateMode} style={styles.addBtn}>
              <Plus size={15} color={Colors.slate950} />
              <Text style={styles.addBtnText}>New Note</Text>
            </Pressable>
          </View>
        </View>

        {/* Veiled Reader / Composer / Editor */}
        {isCreating ? (
          <GlassCard style={styles.panelGap}>
            <View style={styles.formHeader}>
              <View>
                <Text style={styles.formTitle}>New Private Note</Text>
                <Text style={styles.formSub}>
                  Content will automatically lock and hide after saving.
                </Text>
              </View>
              <Pressable
                onPress={() => setIsCreating(false)}
                style={styles.iconBtn}
              >
                <X size={16} color={Colors.textMuted} />
              </Pressable>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Visible Title</Text>
              <TextInput
                value={draftTitle}
                onChangeText={setDraftTitle}
                placeholder="e.g. Annual Strategy Reflection"
                placeholderTextColor={Colors.textDim}
                style={styles.input}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Category</Text>
              <View style={styles.chipRow}>
                {CATEGORIES.map((c) => (
                  <Pressable
                    key={c}
                    onPress={() => setDraftCategory(c)}
                    style={[
                      styles.chip,
                      draftCategory === c && styles.chipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        draftCategory === c && styles.chipTextActive,
                      ]}
                    >
                      {c}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>
                Private Content (Hidden by Default)
              </Text>
              <TextInput
                value={draftContent}
                onChangeText={setDraftContent}
                placeholder="Write private thoughts, sensitive plans, or reflections..."
                placeholderTextColor={Colors.textDim}
                multiline
                numberOfLines={7}
                textAlignVertical="top"
                style={[styles.input, styles.textArea]}
              />
            </View>

            <View style={styles.switchRow}>
              <Text style={styles.fieldLabel}>Pin title to top</Text>
              <Switch
                value={draftPinned}
                onValueChange={setDraftPinned}
                trackColor={{ false: '#1E293B', true: '#0284C7' }}
                thumbColor={draftPinned ? Colors.sky : '#94A3B8'}
              />
            </View>

            <View style={styles.formActions}>
              <Pressable
                onPress={() => setIsCreating(false)}
                style={styles.cancelBtn}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={() => void handleSaveCreate()}
                disabled={saving || !draftTitle.trim() || !draftContent.trim()}
                style={[
                  styles.submitBtn,
                  (!draftTitle.trim() || !draftContent.trim() || saving) && {
                    opacity: 0.55,
                  },
                ]}
              >
                <Text style={styles.submitBtnText}>Save & Hide</Text>
              </Pressable>
            </View>
          </GlassCard>
        ) : !selectedNote ? (
          <GlassCard>
            <View style={styles.emptyInspector}>
              <View style={styles.shieldCircle}>
                <Shield size={20} color={Colors.sky} />
              </View>
              <Text style={styles.emptyTitle}>Select a Title to Inspect</Text>
              <Text style={styles.emptyText}>
                Choose any title from your directory below. Its contents stay
                concealed behind a privacy veil until you tap Reveal.
              </Text>
            </View>
          </GlassCard>
        ) : isEditing ? (
          <GlassCard style={styles.panelGap}>
            <View style={styles.formHeader}>
              <Text style={styles.formTitle}>Edit Private Note</Text>
              <Pressable
                onPress={() => setIsEditing(false)}
                style={styles.iconBtn}
              >
                <X size={16} color={Colors.textMuted} />
              </Pressable>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Visible Title</Text>
              <TextInput
                value={draftTitle}
                onChangeText={setDraftTitle}
                style={styles.input}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Category</Text>
              <View style={styles.chipRow}>
                {CATEGORIES.map((c) => (
                  <Pressable
                    key={c}
                    onPress={() => setDraftCategory(c)}
                    style={[
                      styles.chip,
                      draftCategory === c && styles.chipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        draftCategory === c && styles.chipTextActive,
                      ]}
                    >
                      {c}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Private Content</Text>
              <TextInput
                value={draftContent}
                onChangeText={setDraftContent}
                multiline
                numberOfLines={7}
                textAlignVertical="top"
                style={[styles.input, styles.textArea]}
              />
            </View>

            <View style={styles.switchRow}>
              <Text style={styles.fieldLabel}>Pinned</Text>
              <Switch
                value={draftPinned}
                onValueChange={setDraftPinned}
                trackColor={{ false: '#1E293B', true: '#0284C7' }}
                thumbColor={draftPinned ? Colors.sky : '#94A3B8'}
              />
            </View>

            <View style={styles.formActions}>
              <Pressable
                onPress={() => setIsEditing(false)}
                style={styles.cancelBtn}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={() => void handleSaveEdit()}
                disabled={saving || !draftTitle.trim() || !draftContent.trim()}
                style={[
                  styles.submitBtn,
                  (!draftTitle.trim() || !draftContent.trim() || saving) && {
                    opacity: 0.55,
                  },
                ]}
              >
                <Text style={styles.submitBtnText}>Save & Hide</Text>
              </Pressable>
            </View>
          </GlassCard>
        ) : (
          <GlassCard style={styles.panelGap}>
            <View style={styles.selectedHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.selectedTitle}>{selectedNote.title}</Text>
                <Text style={styles.selectedMeta}>
                  {selectedNote.category} · Updated{' '}
                  {formatDate(selectedNote.updatedAt)} ·{' '}
                  {isSelectedRevealed ? 'Content revealed' : 'Content hidden'}
                </Text>
              </View>

              <View style={styles.noteActionIcons}>
                <Pressable
                  onPress={() =>
                    void updateNote(selectedNote.id, {
                      pinned: !selectedNote.pinned,
                    })
                  }
                  accessibilityLabel={
                    selectedNote.pinned ? 'Unpin note' : 'Pin note'
                  }
                  style={[
                    styles.iconBtn,
                    selectedNote.pinned && {
                      backgroundColor: 'rgba(56, 189, 248, 0.16)',
                    },
                  ]}
                >
                  <Pin
                    size={15}
                    color={selectedNote.pinned ? Colors.sky : Colors.textMuted}
                  />
                </Pressable>
                {isSelectedRevealed ? (
                  <Pressable
                    onPress={startEditingSelected}
                    accessibilityLabel="Edit note"
                    style={styles.iconBtn}
                  >
                    <Edit3 size={15} color={Colors.textMuted} />
                  </Pressable>
                ) : null}
                <Pressable
                  onPress={() => void handleDeleteSelected()}
                  accessibilityLabel="Delete note"
                  style={styles.iconBtn}
                >
                  <Trash2 size={15} color={Colors.rose} />
                </Pressable>
              </View>
            </View>

            {isSelectedRevealed ? (
              <>
                <Text style={styles.revealedBody}>{selectedNote.content}</Text>
                <View style={styles.revealedFooter}>
                  <Pressable
                    onPress={startEditingSelected}
                    style={styles.outlineBtn}
                  >
                    <Edit3 size={13} color={Colors.textSecondary} />
                    <Text style={styles.outlineBtnText}>Edit Note</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => toggleReveal(selectedNote.id)}
                    style={styles.outlineBtn}
                  >
                    <EyeOff size={13} color={Colors.sky} />
                    <Text style={styles.outlineBtnText}>Hide Content</Text>
                  </Pressable>
                </View>
              </>
            ) : (
              <View style={styles.veilBox}>
                <Lock size={24} color={Colors.indigo} />
                <Text style={styles.veilTitle}>Private Content Concealed</Text>
                <Text style={styles.veilText}>
                  This note&apos;s data stays hidden on first glance to keep your
                  thoughts private. Reveal it when you are ready to read or
                  edit.
                </Text>
                <Pressable
                  onPress={() => toggleReveal(selectedNote.id)}
                  style={styles.revealBtn}
                >
                  <Eye size={15} color={Colors.slate950} />
                  <Text style={styles.revealBtnText}>Reveal Content</Text>
                </Pressable>
              </View>
            )}
          </GlassCard>
        )}

        {/* Title-Only Directory */}
        <GlassCard padded={false}>
          <View style={styles.directoryTop}>
            <View style={styles.searchWrap}>
              <Search size={15} color={Colors.textDim} />
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Search by note title..."
                placeholderTextColor={Colors.textDim}
                style={styles.searchInput}
              />
            </View>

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
                    {cat === 'all' ? 'All' : cat}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>

          {filteredNotes.length === 0 ? (
            <View style={styles.emptyDirectory}>
              <Text style={styles.emptyTitle}>No private notes found</Text>
              <Text style={styles.emptyText}>
                Add a note with a title and hidden content to store it safely
                here.
              </Text>
            </View>
          ) : (
            filteredNotes.map((note, idx) => {
              const isSelected = selectedId === note.id && !isCreating;
              const isRevealed = Boolean(revealedIds[note.id]);

              return (
                <Pressable
                  key={note.id}
                  onPress={() => handleSelectNote(note)}
                  style={[
                    styles.directoryRow,
                    idx > 0 && styles.directoryRowBorder,
                    isSelected && styles.directoryRowSelected,
                  ]}
                >
                  <Lock
                    size={14}
                    color={isRevealed ? Colors.teal : Colors.textMuted}
                    style={{ marginTop: 2 }}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.noteTitle} numberOfLines={1}>
                      {note.title}
                    </Text>
                    <Text style={styles.noteMeta}>
                      {note.category} · {formatDate(note.updatedAt)} ·{' '}
                      {isRevealed ? 'Visible' : 'Hidden'}
                    </Text>
                  </View>
                  {note.pinned ? <Pin size={14} color={Colors.sky} /> : null}
                </Pressable>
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
    flexWrap: 'wrap',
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
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  hideAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: Colors.glassBorderStrong,
    backgroundColor: 'rgba(255,255,255,0.06)',
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  hideAllText: {
    fontFamily: Fonts.sansMedium,
    fontSize: 12,
    color: Colors.text,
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
  panelGap: {
    gap: 14,
  },
  formHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  formTitle: {
    fontFamily: Fonts.display,
    fontSize: 18,
    color: '#FFFFFF',
  },
  formSub: {
    fontFamily: Fonts.sans,
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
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
  textArea: {
    minHeight: 130,
    lineHeight: 20,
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
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  formActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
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
  emptyInspector: {
    paddingVertical: 24,
    alignItems: 'center',
    gap: 8,
  },
  shieldCircle: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    backgroundColor: 'rgba(255,255,255,0.05)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    fontFamily: Fonts.display,
    fontSize: 17,
    color: '#FFFFFF',
  },
  emptyText: {
    fontFamily: Fonts.sans,
    fontSize: 13,
    lineHeight: 19,
    color: Colors.textMuted,
    textAlign: 'center',
    maxWidth: 320,
  },
  selectedHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
    paddingBottom: 12,
  },
  selectedTitle: {
    fontFamily: Fonts.displayBold,
    fontSize: 20,
    color: '#FFFFFF',
  },
  selectedMeta: {
    fontFamily: Fonts.sans,
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 4,
  },
  noteActionIcons: {
    flexDirection: 'row',
    gap: 6,
  },
  iconBtn: {
    padding: 7,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  revealedBody: {
    fontFamily: Fonts.sans,
    fontSize: 14,
    lineHeight: 23,
    color: Colors.textSecondary,
  },
  revealedFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
    paddingTop: 12,
  },
  outlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    backgroundColor: 'rgba(255,255,255,0.04)',
    paddingHorizontal: 13,
    paddingVertical: 9,
  },
  outlineBtnText: {
    fontFamily: Fonts.sansMedium,
    fontSize: 12,
    color: Colors.text,
  },
  veilBox: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.divider,
    backgroundColor: 'rgba(255,255,255,0.025)',
    paddingHorizontal: 20,
    paddingVertical: 32,
    alignItems: 'center',
    gap: 8,
  },
  veilTitle: {
    fontFamily: Fonts.display,
    fontSize: 17,
    color: '#FFFFFF',
    marginTop: 4,
  },
  veilText: {
    fontFamily: Fonts.sans,
    fontSize: 12,
    lineHeight: 18,
    color: Colors.textMuted,
    textAlign: 'center',
    maxWidth: 300,
  },
  revealBtn: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: Colors.sky,
    borderRadius: 11,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  revealBtnText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 13,
    color: Colors.slate950,
  },
  directoryTop: {
    padding: 14,
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.glassInput,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    borderRadius: 11,
    paddingHorizontal: 12,
    paddingVertical: 8,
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
    paddingHorizontal: 10,
    paddingVertical: 5,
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
  emptyDirectory: {
    padding: 28,
    alignItems: 'center',
    gap: 6,
  },
  directoryRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11,
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
  directoryRowBorder: {
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
  },
  directoryRowSelected: {
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  noteTitle: {
    fontFamily: Fonts.sansMedium,
    fontSize: 14,
    color: '#FFFFFF',
  },
  noteMeta: {
    fontFamily: Fonts.sans,
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 3,
  },
});
