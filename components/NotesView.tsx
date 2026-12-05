'use client';

import React, { useMemo, useState } from 'react';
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
} from 'lucide-react';
import { useWorkspace } from './WorkspaceProvider.tsx';
import type { NoteCategory, PrivateNoteItem } from '@/src/lib/types.ts';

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

export default function NotesView() {
  const { notes, addNote, updateNote, deleteNote } = useWorkspace();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | NoteCategory>(
    'all'
  );
  const [selectedId, setSelectedId] = useState<number | null>(null);
  // Track which note IDs are explicitly revealed; starts empty so NO note content ever appears at first
  const [revealedIds, setRevealedIds] = useState<Record<number, boolean>>({});
  const [isCreating, setIsCreating] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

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
      // Search strictly against title & category so private body text cannot be leaked via search guesses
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
    // Switching notes automatically keeps newly selected note hidden unless explicitly revealed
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

  const handleSaveCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftTitle.trim() || saving) return;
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
        // Select the created note in veiled (hidden) mode so its content stays private
        setSelectedId(created.id);
        setRevealedIds({});
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedNote || !draftTitle.trim() || saving) return;
    setSaving(true);
    try {
      await updateNote(selectedNote.id, {
        title: draftTitle.trim(),
        content: draftContent,
        category: draftCategory,
        pinned: draftPinned,
      });
      setIsEditing(false);
      // Re-veil after saving to keep private data protected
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

  return (
    <div className="space-y-7">
      {/* Header */}
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <h1 className="font-display text-3xl font-semibold tracking-tight text-white">
            Private Notes Vault
          </h1>
          <p className="text-sm text-slate-400">
            Only note titles appear in your directory. Private content remains
            veiled until you explicitly choose to reveal it.
          </p>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto shrink-0">
          {hasAnyRevealed && (
            <button
              type="button"
              onClick={lockAll}
              className="inline-flex items-center gap-2 rounded-xl border border-white/[0.12] bg-white/[0.06] px-4 py-2.5 text-xs font-medium text-slate-200 hover:bg-white/[0.12] transition-colors whitespace-nowrap"
            >
              <EyeOff className="h-4 w-4 text-sky-300" />
              <span>Hide All</span>
            </button>
          )}
          <button
            type="button"
            onClick={openCreateMode}
            className="inline-flex items-center gap-2 rounded-xl bg-sky-400 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-sky-300 transition-colors whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>New Private Note</span>
          </button>
        </div>
      </section>

      {/* Two-Column Vault Layout */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Left: Title-Only Directory (ZERO content preview ever shown) */}
        <div className="glass-panel rounded-2xl lg:col-span-5">
          <div className="border-b border-white/[0.08] p-4 space-y-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by note title..."
                className="glass-input w-full rounded-xl py-2 pl-10 pr-4 text-sm text-white placeholder:text-slate-500"
              />
            </div>

            <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
              {(['all', ...CATEGORIES] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                    categoryFilter === cat
                      ? 'bg-white/[0.14] text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {cat === 'all' ? 'All' : cat}
                </button>
              ))}
            </div>
          </div>

          {filteredNotes.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-sm font-medium text-slate-200">
                No private notes found
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Add a note with a title and hidden content to store it safely
                here.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-white/[0.07]">
              {filteredNotes.map((note) => {
                const isSelected = selectedId === note.id && !isCreating;
                const isRevealed = Boolean(revealedIds[note.id]);

                return (
                  <li key={note.id}>
                    <button
                      type="button"
                      onClick={() => handleSelectNote(note)}
                      className={`flex w-full items-start justify-between gap-3 px-5 py-4 text-left transition-colors ${
                        isSelected
                          ? 'bg-white/[0.08]'
                          : 'hover:bg-white/[0.03]'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <Lock
                            className={`h-3.5 w-3.5 shrink-0 ${
                              isRevealed ? 'text-teal-300' : 'text-slate-400'
                            }`}
                          />
                          <p className="truncate text-sm font-medium text-white">
                            {note.title}
                          </p>
                        </div>
                        <p className="mt-1 pl-5.5 text-xs text-slate-400">
                          <span>{note.category}</span>
                          <span aria-hidden="true"> · </span>
                          <span className="font-mono tabular-nums">
                            {formatDate(note.updatedAt)}
                          </span>
                          <span aria-hidden="true"> · </span>
                          <span>{isRevealed ? 'Visible' : 'Hidden'}</span>
                        </p>
                      </div>
                      {note.pinned && (
                        <Pin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-300" />
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Right: Veiled Reader / Composer / Editor */}
        <div className="glass-panel rounded-2xl p-6 sm:p-8 lg:col-span-7 min-h-[420px] flex flex-col justify-between">
          {isCreating ? (
            <form onSubmit={handleSaveCreate} className="space-y-5 flex-1 flex flex-col">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-xl font-semibold text-white">
                    New Private Note
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-400">
                    Content will automatically lock and hide after saving.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsCreating(false)}
                  aria-label="Close new note form"
                  className="rounded-lg p-2 text-slate-400 hover:bg-white/[0.08] hover:text-white transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="note-title"
                    className="mb-1.5 block text-xs font-medium text-slate-300"
                  >
                    Visible Title
                  </label>
                  <input
                    id="note-title"
                    type="text"
                    required
                    value={draftTitle}
                    onChange={(e) => setDraftTitle(e.target.value)}
                    placeholder="e.g. Annual Strategy Reflection"
                    className="glass-input w-full rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-slate-500"
                  />
                </div>
                <div>
                  <label
                    htmlFor="note-category"
                    className="mb-1.5 block text-xs font-medium text-slate-300"
                  >
                    Category
                  </label>
                  <select
                    id="note-category"
                    value={draftCategory}
                    onChange={(e) =>
                      setDraftCategory(e.target.value as NoteCategory)
                    }
                    className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm text-white"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c} className="bg-slate-900">
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex-1 flex flex-col">
                <label
                  htmlFor="note-content"
                  className="mb-1.5 block text-xs font-medium text-slate-300"
                >
                  Private Content (Hidden by Default)
                </label>
                <textarea
                  id="note-content"
                  required
                  rows={10}
                  value={draftContent}
                  onChange={(e) => setDraftContent(e.target.value)}
                  placeholder="Write private thoughts, sensitive plans, or reflections..."
                  className="glass-input w-full flex-1 rounded-xl px-4 py-3 text-sm leading-relaxed text-white placeholder:text-slate-500 resize-y"
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draftPinned}
                    onChange={(e) => setDraftPinned(e.target.checked)}
                    className="h-4 w-4 rounded border-white/20 bg-slate-900 text-sky-400"
                  />
                  <span>Pin title to top</span>
                </label>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setIsCreating(false)}
                    className="rounded-xl border border-white/[0.1] px-4 py-2 text-xs font-medium text-slate-300 hover:bg-white/[0.06] transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-xl bg-sky-400 px-5 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-300 disabled:opacity-60 transition-colors"
                  >
                    Save & Hide
                  </button>
                </div>
              </div>
            </form>
          ) : !selectedNote ? (
            <div className="flex flex-1 flex-col items-center justify-center py-16 text-center">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-white/[0.1] bg-white/[0.05]">
                <Shield className="h-5 w-5 text-sky-300" />
              </div>
              <h2 className="font-display text-xl font-semibold text-white">
                Select a Title to Inspect
              </h2>
              <p className="mt-2 max-w-sm text-sm leading-relaxed text-slate-400">
                Choose any title from the directory on the left. Its contents
                stay concealed behind a privacy veil until you click Reveal.
              </p>
            </div>
          ) : isEditing ? (
            <form onSubmit={handleSaveEdit} className="space-y-5 flex-1 flex flex-col">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-semibold text-white">
                  Edit Private Note
                </h2>
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  aria-label="Cancel editing"
                  className="rounded-lg p-2 text-slate-400 hover:bg-white/[0.08] hover:text-white transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="edit-note-title"
                    className="mb-1.5 block text-xs font-medium text-slate-300"
                  >
                    Visible Title
                  </label>
                  <input
                    id="edit-note-title"
                    type="text"
                    required
                    value={draftTitle}
                    onChange={(e) => setDraftTitle(e.target.value)}
                    className="glass-input w-full rounded-xl px-4 py-2.5 text-sm text-white"
                  />
                </div>
                <div>
                  <label
                    htmlFor="edit-note-category"
                    className="mb-1.5 block text-xs font-medium text-slate-300"
                  >
                    Category
                  </label>
                  <select
                    id="edit-note-category"
                    value={draftCategory}
                    onChange={(e) =>
                      setDraftCategory(e.target.value as NoteCategory)
                    }
                    className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm text-white"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c} className="bg-slate-900">
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex-1 flex flex-col">
                <label
                  htmlFor="edit-note-content"
                  className="mb-1.5 block text-xs font-medium text-slate-300"
                >
                  Private Content
                </label>
                <textarea
                  id="edit-note-content"
                  required
                  rows={10}
                  value={draftContent}
                  onChange={(e) => setDraftContent(e.target.value)}
                  className="glass-input w-full flex-1 rounded-xl px-4 py-3 text-sm leading-relaxed text-white resize-y"
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draftPinned}
                    onChange={(e) => setDraftPinned(e.target.checked)}
                    className="h-4 w-4 rounded border-white/20 bg-slate-900 text-sky-400"
                  />
                  <span>Pinned</span>
                </label>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="rounded-xl border border-white/[0.1] px-4 py-2 text-xs font-medium text-slate-300 hover:bg-white/[0.06] transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-xl bg-sky-400 px-5 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-300 disabled:opacity-60 transition-colors"
                  >
                    Save & Hide
                  </button>
                </div>
              </div>
            </form>
          ) : (
            <div className="flex flex-1 flex-col justify-between space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/[0.08] pb-5">
                <div className="min-w-0 space-y-1">
                  <h2 className="font-display text-2xl font-semibold text-white">
                    {selectedNote.title}
                  </h2>
                  <p className="text-xs text-slate-400">
                    <span>{selectedNote.category}</span>
                    <span aria-hidden="true"> · </span>
                    <span className="font-mono tabular-nums">
                      Updated {formatDate(selectedNote.updatedAt)}
                    </span>
                    <span aria-hidden="true"> · </span>
                    <span>
                      {isSelectedRevealed ? 'Content revealed' : 'Content hidden'}
                    </span>
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      void updateNote(selectedNote.id, {
                        pinned: !selectedNote.pinned,
                      })
                    }
                    aria-label={
                      selectedNote.pinned ? 'Unpin note' : 'Pin note'
                    }
                    className={`rounded-lg p-2 transition-colors ${
                      selectedNote.pinned
                        ? 'bg-sky-500/15 text-sky-300'
                        : 'text-slate-400 hover:bg-white/[0.08] hover:text-white'
                    }`}
                  >
                    <Pin className="h-4 w-4" />
                  </button>
                  {isSelectedRevealed && (
                    <button
                      type="button"
                      onClick={startEditingSelected}
                      aria-label="Edit note"
                      className="rounded-lg p-2 text-slate-400 hover:bg-white/[0.08] hover:text-white transition-colors"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleDeleteSelected()}
                    aria-label="Delete note"
                    className="rounded-lg p-2 text-slate-400 hover:bg-rose-500/15 hover:text-rose-300 transition-colors"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {isSelectedRevealed ? (
                <div className="flex-1 space-y-6">
                  <div className="whitespace-pre-wrap text-sm leading-7 text-slate-200">
                    {selectedNote.content}
                  </div>
                </div>
              ) : (
                <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.025] px-6 py-16 text-center">
                  <Lock className="mb-3.5 h-6 w-6 text-indigo-300" />
                  <p className="font-display text-lg font-medium text-white">
                    Private Content Concealed
                  </p>
                  <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-slate-400">
                    This note&apos;s data stays hidden on first glance to keep
                    your thoughts private. Reveal it when you are ready to read
                    or edit.
                  </p>
                  <button
                    type="button"
                    onClick={() => toggleReveal(selectedNote.id)}
                    className="mt-6 inline-flex items-center gap-2 rounded-xl bg-sky-400 px-5 py-2.5 text-xs font-semibold text-slate-950 hover:bg-sky-300 transition-colors"
                  >
                    <Eye className="h-4 w-4" />
                    <span>Reveal Content</span>
                  </button>
                </div>
              )}

              {isSelectedRevealed && (
                <div className="flex items-center justify-between border-t border-white/[0.08] pt-4">
                  <button
                    type="button"
                    onClick={startEditingSelected}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-white/[0.09] transition-colors"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    <span>Edit Note</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleReveal(selectedNote.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-white/[0.09] transition-colors"
                  >
                    <EyeOff className="h-3.5 w-3.5 text-sky-300" />
                    <span>Hide Content</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
