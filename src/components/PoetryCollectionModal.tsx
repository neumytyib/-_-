import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  BookOpen,
  Check,
  Feather,
  ImagePlus,
  Plus,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { EDITORIAL_COVERS, POPULAR_TOPICS } from '../data/literaryCatalog';
import {
  BookChapter,
  BookProgressStatus,
  UserProfile,
  VisibilityOption,
  WorkItem,
} from '../types';
import { findForbiddenLetters } from '../utils/textFilter';
import { TiltBookCover } from './TiltBookCover';

interface PoetryCollectionModalProps {
  isOpen: boolean;
  user: UserProfile;
  works: WorkItem[];
  editingCollection?: WorkItem | null;
  onClose: () => void;
  onPublish: (collection: WorkItem, newlyCreatedPoems: WorkItem[]) => void;
  onSaveDraft: (collection: WorkItem, newlyCreatedPoems: WorkItem[]) => void;
}

interface CollectionPoemEntry {
  entryId: string;
  sourcePoemId?: string;
  title: string;
  content: string;
  isDraftSource?: boolean;
  isNewInline?: boolean;
  tags?: string[];
  coverImage?: string;
}

const COLLECTION_PALETTES = [
  { id: 'slate', label: 'Сланцевий', spine: '#4F5278', accent: '#E3E4F5' },
  { id: 'pine', label: 'Хвойний', spine: '#375A53', accent: '#D4B483' },
  { id: 'ocean', label: 'Річковий', spine: '#3D5D61', accent: '#DCEBEE' },
  { id: 'plum', label: 'Вечірній', spine: '#665363', accent: '#EFE0EC' },
  { id: 'burgundy', label: 'Вишневий', spine: '#5B3E3E', accent: '#E8C5A5' },
  { id: 'ochre', label: 'Пергамент', spine: '#7A6855', accent: '#F3E5D0' },
];

const STATUS_OPTIONS: Array<{ id: BookProgressStatus; label: string }> = [
  { id: 'completed', label: 'Завершено' },
  { id: 'in_progress', label: 'В процесі' },
];

function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

export const PoetryCollectionModal: React.FC<PoetryCollectionModalProps> = ({
  isOpen,
  user,
  works,
  editingCollection,
  onClose,
  onPublish,
  onSaveDraft,
}) => {
  const myPoems = useMemo(
    () =>
      works.filter(
        (w) =>
          w.kind === 'poem' &&
          (w.authorId === user.id || w.authorName === user.name),
      ),
    [works, user.id, user.name],
  );

  const [title, setTitle] = useState('');
  const [preface, setPreface] = useState('');
  const [selectedPaletteId, setSelectedPaletteId] = useState(
    COLLECTION_PALETTES[0].id,
  );
  const [coverImage, setCoverImage] = useState('');
  const [bookStatus, setBookStatus] = useState<BookProgressStatus>('completed');
  const [visibility, setVisibility] =
    useState<VisibilityOption>('Усім читачам');
  const [tags, setTags] = useState<string[]>(['#поезія']);
  const [customTagInput, setCustomTagInput] = useState('');
  const [selectedEntries, setSelectedEntries] = useState<CollectionPoemEntry[]>(
    [],
  );

  const [showInlineComposer, setShowInlineComposer] = useState(false);
  const [newPoemTitle, setNewPoemTitle] = useState('');
  const [newPoemBody, setNewPoemBody] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    setFormError(null);
    setNewPoemTitle('');
    setNewPoemBody('');
    setCustomTagInput('');

    if (editingCollection) {
      setTitle(editingCollection.title);
      setPreface(editingCollection.excerpt || '');
      const matchedPalette =
        COLLECTION_PALETTES.find(
          (p) => p.spine === editingCollection.bookSpineColor,
        ) || COLLECTION_PALETTES[0];
      setSelectedPaletteId(matchedPalette.id);
      setCoverImage(editingCollection.coverImage || '');
      setBookStatus(editingCollection.bookStatus || 'completed');
      setVisibility(
        editingCollection.visibility ||
          (editingCollection.isDraft ? 'Приватна чернетка' : 'Усім читачам'),
      );
      setTags(
        editingCollection.tags.length > 0
          ? editingCollection.tags
          : ['#поезія'],
      );

      const ids = editingCollection.collectionPoemIds || [];
      const chapters = editingCollection.chapters || [];
      const initialEntries: CollectionPoemEntry[] = chapters.map((ch, idx) => {
        const linkedId = ids[idx];
        const matchedPoem =
          (linkedId && myPoems.find((p) => p.id === linkedId)) ||
          myPoems.find(
            (p) =>
              p.title.trim().toLowerCase() === ch.title.trim().toLowerCase(),
          );
        return {
          entryId: ch.id || `entry-${idx}-${Date.now()}`,
          sourcePoemId: matchedPoem?.id || linkedId,
          title: ch.title,
          content: ch.content,
          isDraftSource: matchedPoem?.isDraft,
        };
      });
      setSelectedEntries(initialEntries);
      setShowInlineComposer(myPoems.length === 0 && initialEntries.length === 0);
    } else {
      setTitle('');
      setPreface('');
      setSelectedPaletteId(COLLECTION_PALETTES[0].id);
      setCoverImage('');
      setBookStatus('completed');
      setVisibility('Усім читачам');
      setTags(['#поезія', '#осінь']);
      setSelectedEntries([]);
      setShowInlineComposer(myPoems.length === 0);
    }
  }, [isOpen, editingCollection, myPoems]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const activePalette =
    COLLECTION_PALETTES.find((p) => p.id === selectedPaletteId) ||
    COLLECTION_PALETTES[0];

  const selectedPoemIds = useMemo(
    () =>
      new Set(
        selectedEntries
          .map((e) => e.sourcePoemId)
          .filter((id): id is string => Boolean(id)),
      ),
    [selectedEntries],
  );

  const forbiddenFound = useMemo(() => {
    const pieces = [
      title,
      preface,
      tags.join(' '),
      newPoemTitle,
      newPoemBody,
      ...selectedEntries.flatMap((e) => [e.title, e.content]),
    ];
    return findForbiddenLetters(pieces.join('\n'));
  }, [title, preface, tags, newPoemTitle, newPoemBody, selectedEntries]);

  if (!isOpen) return null;

  const handleToggleExistingPoem = (poem: WorkItem) => {
    setFormError(null);
    if (selectedPoemIds.has(poem.id)) {
      setSelectedEntries((prev) =>
        prev.filter((item) => item.sourcePoemId !== poem.id),
      );
      return;
    }
    setSelectedEntries((prev) => [
      ...prev,
      {
        entryId: `entry-${poem.id}-${Date.now()}`,
        sourcePoemId: poem.id,
        title: poem.title,
        content: poem.body,
        isDraftSource: poem.isDraft,
        tags: poem.tags,
        coverImage: poem.coverImage,
      },
    ]);
  };

  const handleMoveEntry = (index: number, direction: -1 | 1) => {
    const nextIdx = index + direction;
    if (nextIdx < 0 || nextIdx >= selectedEntries.length) return;
    setSelectedEntries((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(nextIdx, 0, item);
      return copy;
    });
  };

  const handleRemoveEntry = (entryId: string) => {
    setSelectedEntries((prev) => prev.filter((e) => e.entryId !== entryId));
  };

  const handleAddInlinePoem = () => {
    const cleanTitle = newPoemTitle.trim();
    const cleanBody = newPoemBody.trim();
    if (!cleanTitle || !cleanBody) {
      setFormError('Вкажіть назву та текст нового вірша, щоб додати його до збірки.');
      return;
    }
    const newId = `poem-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    setSelectedEntries((prev) => [
      ...prev,
      {
        entryId: `entry-${newId}`,
        sourcePoemId: newId,
        title: cleanTitle,
        content: cleanBody,
        isNewInline: true,
        tags: tags.slice(0, 3),
        coverImage: coverImage || EDITORIAL_COVERS[0].src,
      },
    ]);
    setNewPoemTitle('');
    setNewPoemBody('');
    setShowInlineComposer(false);
    setFormError(null);
  };

  const handleToggleTag = (tag: string) => {
    setTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    );
  };

  const handleAddCustomTag = () => {
    const raw = customTagInput.trim();
    if (!raw) return;
    const normalized = raw.startsWith('#') ? raw : `#${raw}`;
    if (!tags.includes(normalized)) {
      setTags((prev) => [...prev, normalized]);
    }
    setCustomTagInput('');
  };

  const handleUploadCover = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCoverImage(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const buildPayload = (isDraft: boolean) => {
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setFormError('Введіть назву збірки віршів.');
      return null;
    }
    if (!isDraft && selectedEntries.length === 0) {
      setFormError('Додайте принаймні один вірш до збірки перед публікацією.');
      return null;
    }
    if (!isDraft && forbiddenFound.length > 0) {
      setFormError(
        `У тексті збірки виявлено недопустимі символи: ${forbiddenFound.join(', ')}.`,
      );
      return null;
    }

    const baseId = editingCollection?.id || `book-col-${Date.now()}`;
    const chapters: BookChapter[] = selectedEntries.map((entry, index) => ({
      id: `${baseId}-ch-${index + 1}`,
      title: entry.title,
      content: entry.content,
      wordCount: countWords(entry.content),
      status: 'published',
    }));

    const collectionPoemIds = selectedEntries
      .map((e) => e.sourcePoemId)
      .filter((id): id is string => Boolean(id));

    const autoPreface =
      preface.trim() ||
      (selectedEntries.length > 0
        ? `Авторська збірка поезій, до якої увійшли ${selectedEntries.length} ${
            selectedEntries.length === 1
              ? 'вірш'
              : selectedEntries.length < 5
                ? 'вірші'
                : 'віршів'
          }: ${selectedEntries
            .slice(0, 3)
            .map((e) => `«${e.title}»`)
            .join(', ')}.`
        : 'Нова авторська збірка поезій.');

    const resolvedVisibility: VisibilityOption = isDraft
      ? 'Приватна чернетка'
      : visibility === 'Приватна чернетка'
        ? 'Усім читачам'
        : visibility;

    const collectionItem: WorkItem = {
      id: baseId,
      kind: 'book',
      isPoetryCollection: true,
      collectionPoemIds,
      genre: 'Поезія',
      title: cleanTitle,
      excerpt: autoPreface,
      body: `Передмова.\n\n${autoPreface}`,
      chapters,
      authorId: editingCollection?.authorId || user.id,
      authorName: editingCollection?.authorName || user.name,
      authorInitial: editingCollection?.authorInitial || user.initial,
      coverImage: coverImage || undefined,
      bookSpineColor: activePalette.spine,
      bookAccentColor: activePalette.accent,
      bookStatus,
      ratingAverage: editingCollection?.ratingAverage ?? 5.0,
      ratingCount: editingCollection?.ratingCount ?? 1,
      tags: tags.length > 0 ? tags : ['#поезія'],
      publishedAt: isDraft
        ? 'Чернетка'
        : editingCollection && !editingCollection.isDraft
          ? editingCollection.publishedAt
          : 'Щойно',
      isDraft,
      visibility: resolvedVisibility,
      likes: editingCollection?.likes ?? 0,
      isLiked: editingCollection?.isLiked ?? false,
      isBookmarked: editingCollection?.isBookmarked ?? false,
    };

    const newlyCreatedPoems: WorkItem[] = selectedEntries
      .filter((entry) => entry.isNewInline && entry.sourcePoemId)
      .map((entry) => {
        const firstLines = entry.content
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean)
          .slice(0, 2)
          .join(' ');
        return {
          id: entry.sourcePoemId!,
          kind: 'poem',
          title: entry.title,
          excerpt:
            firstLines.length > 130
              ? `${firstLines.slice(0, 127)}…`
              : firstLines || entry.title,
          body: entry.content,
          authorId: user.id,
          authorName: user.name,
          authorInitial: user.initial,
          coverImage: entry.coverImage || EDITORIAL_COVERS[0].src,
          tags: tags.length > 0 ? tags : ['#поезія'],
          publishedAt: isDraft ? 'Чернетка' : 'Щойно',
          isDraft,
          visibility: resolvedVisibility,
          likes: 0,
        };
      });

    return { collectionItem, newlyCreatedPoems };
  };

  const handleSubmit = (isDraft: boolean) => {
    const built = buildPayload(isDraft);
    if (!built) return;
    if (isDraft) {
      onSaveDraft(built.collectionItem, built.newlyCreatedPoems);
    } else {
      onPublish(built.collectionItem, built.newlyCreatedPoems);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-5 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="poetry-collection-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-ui-enter relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-card)] shadow-2xl dark:shadow-[0_24px_56px_rgba(0,0,0,0.75)]">
        {/* Header */}
        <header className="flex items-center justify-between gap-3 border-b border-[var(--border-hairline)] px-5 sm:px-7 py-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--tag-bg)] text-[var(--tag-text)]">
              <BookOpen className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <h2
                id="poetry-collection-modal-title"
                className="text-base sm:text-lg font-semibold text-[var(--text-primary)] truncate"
              >
                {editingCollection
                  ? 'Редагувати збірку віршів'
                  : 'Зібрати збірку віршів'}
              </h2>
              <p className="text-xs text-[var(--text-secondary)] truncate">
                Об’єднайте власні поезії в окреме видання з обкладинкою та змістом
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Закрити вікно"
            className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        {/* Scrollable Two-Column Workspace */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-7">
          {forbiddenFound.length > 0 && (
            <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-800 dark:text-amber-300">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <div>
                Виявлено заборонені символи ({forbiddenFound.join(', ')}). Будь ласка, приберіть їх із назви, передмови або тексту віршів перед публікацією.
              </div>
            </div>
          )}

          {formError && (
            <div className="mb-5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-700 dark:text-rose-300">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
            {/* LEFT COLUMN: Cover & Collection Metadata */}
            <div className="lg:col-span-5 space-y-5">
              {/* Cover Live Preview */}
              <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 sm:p-5 flex items-center gap-4">
                <div className="w-28 sm:w-32 shrink-0">
                  <TiltBookCover
                    title={title.trim() || 'Назва збірки'}
                    authorName={user.name}
                    genre="Збірка віршів"
                    coverImage={coverImage || undefined}
                    spineColor={activePalette.spine}
                    accentColor={activePalette.accent}
                  />
                </div>

                <div className="flex-1 min-w-0 space-y-3">
                  <div>
                    <div className="text-xs font-semibold text-[var(--text-primary)]">
                      Палітурка збірки
                    </div>
                    <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                      Оберіть колір корінця або ілюстрацію
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {COLLECTION_PALETTES.map((pal) => {
                      const active = pal.id === selectedPaletteId;
                      return (
                        <button
                          key={pal.id}
                          type="button"
                          title={pal.label}
                          aria-label={`Колір палітурки: ${pal.label}`}
                          onClick={() => setSelectedPaletteId(pal.id)}
                          className={`h-7 w-7 rounded-lg border transition-transform cursor-pointer flex items-center justify-center ${
                            active
                              ? 'scale-110 border-[var(--text-primary)] ring-2 ring-[var(--accent)]/40'
                              : 'border-white/20 hover:scale-105'
                          }`}
                          style={{ backgroundColor: pal.spine }}
                        >
                          {active && (
                            <Check
                              className="h-3.5 w-3.5"
                              style={{ color: pal.accent }}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-card)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <ImagePlus className="h-3.5 w-3.5 text-[var(--accent)]" />
                      <span>Фото обкладинки</span>
                    </button>
                    {coverImage && (
                      <button
                        type="button"
                        onClick={() => setCoverImage('')}
                        className="text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        Прибрати фото
                      </button>
                    )}
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleUploadCover}
                      className="hidden"
                    />
                  </div>
                </div>
              </div>

              {/* Quick Editorial Cover Presets */}
              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-[var(--text-secondary)]">
                  Або оберіть готову атмосферну ілюстрацію
                </span>
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
                  {EDITORIAL_COVERS.map((preset) => {
                    const active = coverImage === preset.src;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() =>
                          setCoverImage(active ? '' : preset.src)
                        }
                        title={preset.label}
                        className={`relative h-12 w-16 shrink-0 overflow-hidden rounded-lg border transition-all cursor-pointer ${
                          active
                            ? 'border-[var(--accent)] ring-2 ring-[var(--accent)]/40'
                            : 'border-[var(--border-hairline)] opacity-80 hover:opacity-100'
                        }`}
                      >
                        <img
                          src={preset.src}
                          alt={preset.label}
                          className="h-full w-full object-cover"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Collection Title */}
              <div>
                <label
                  htmlFor="collection-title-input"
                  className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
                >
                  Назва збірки
                </label>
                <input
                  id="collection-title-input"
                  type="text"
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    setFormError(null);
                  }}
                  placeholder="Наприклад: Вірші з осіннього трамвая"
                  className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm font-medium text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

              {/* Preface / Annotation */}
              <div>
                <label
                  htmlFor="collection-preface-input"
                  className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
                >
                  Передмова або анотація
                </label>
                <textarea
                  id="collection-preface-input"
                  rows={3}
                  value={preface}
                  onChange={(e) => setPreface(e.target.value)}
                  placeholder="Коротко розкажіть про настрій і задум цієї збірки..."
                  className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent)] focus:outline-none resize-none"
                />
              </div>

              {/* Status & Visibility */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                    Статус збірки
                  </label>
                  <div className="flex rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/70 p-1">
                    {STATUS_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setBookStatus(opt.id)}
                        className={`flex-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          bookStatus === opt.id
                            ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="collection-visibility-select"
                    className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
                  >
                    Видимість
                  </label>
                  <select
                    id="collection-visibility-select"
                    value={visibility}
                    onChange={(e) =>
                      setVisibility(e.target.value as VisibilityOption)
                    }
                    className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                  >
                    <option value="Усім читачам">Усім читачам</option>
                    <option value="Тільки підписникам">
                      Тільки підписникам
                    </option>
                    <option value="Приватна чернетка">Приватна чернетка</option>
                  </select>
                </div>
              </div>

              {/* Tags */}
              <div className="space-y-2">
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  Теми та настрій
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {POPULAR_TOPICS.map((tag) => {
                    const active = tags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => handleToggleTag(tag)}
                        className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          active
                            ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                            : 'border border-[var(--border-hairline)] bg-[var(--tag-bg)] text-[var(--tag-text)] hover:border-[var(--accent)]'
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                  {tags
                    .filter((t) => !POPULAR_TOPICS.includes(t))
                    .map((custom) => (
                      <button
                        key={custom}
                        type="button"
                        onClick={() => handleToggleTag(custom)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent)] px-2.5 py-1 text-xs font-medium text-[var(--accent-fg)] whitespace-nowrap cursor-pointer"
                      >
                        <span>{custom}</span>
                        <X className="h-3 w-3" />
                      </button>
                    ))}
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customTagInput}
                    onChange={(e) => setCustomTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddCustomTag();
                      }
                    }}
                    placeholder="Додати свій #тег…"
                    className="flex-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent)] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomTag}
                    className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] whitespace-nowrap cursor-pointer"
                  >
                    Додати
                  </button>
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: Select & Order Poems */}
            <div className="lg:col-span-7 space-y-5">
              {/* Selected Poems Queue */}
              <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                      Вірші у збірці ({selectedEntries.length})
                    </h3>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Змінюйте порядок стрілками — саме так вірші йтимуть у змісті
                    </p>
                  </div>
                </div>

                {selectedEntries.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-card)]/60 p-6 text-center text-xs text-[var(--text-secondary)]">
                    Оберіть власні вірші зі списку нижче або напишіть новий вірш, щоб зібрати збірку.
                  </div>
                ) : (
                  <div className="space-y-2 max-h-[250px] overflow-y-auto pr-1">
                    {selectedEntries.map((entry, idx) => (
                      <div
                        key={entry.entryId}
                        className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)] px-3.5 py-2.5"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--tag-bg)] text-xs font-semibold text-[var(--tag-text)] tabular-nums">
                            {idx + 1}
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="text-sm font-semibold text-[var(--text-primary)] truncate">
                                {entry.title}
                              </span>
                              {entry.isDraftSource && (
                                <span className="text-[11px] font-medium text-[var(--text-secondary)] shrink-0">
                                  (з чернетки)
                                </span>
                              )}
                              {entry.isNewInline && (
                                <span className="text-[11px] font-medium text-[var(--tag-text)] shrink-0">
                                  (новий)
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-[var(--text-secondary)] truncate">
                              {entry.content.replace(/\n+/g, ' / ')}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleMoveEntry(idx, -1)}
                            disabled={idx === 0}
                            aria-label="Перемістити вище"
                            className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveEntry(idx, 1)}
                            disabled={idx === selectedEntries.length - 1}
                            aria-label="Перемістити нижче"
                            className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveEntry(entry.entryId)}
                            aria-label={`Прибрати «${entry.title}» зі збірки`}
                            className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-rose-500/10 hover:text-rose-500 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Inline Composer for Writing a New Poem Directly Into Collection */}
              <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Feather className="h-4 w-4 text-[var(--accent)]" />
                    <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                      Мої вірші ({myPoems.length})
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowInlineComposer((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5 text-[var(--accent)]" />
                    <span>
                      {showInlineComposer ? 'Сховати форму' : 'Написати новий вірш'}
                    </span>
                  </button>
                </div>

                {showInlineComposer && (
                  <div className="animate-ui-dropdown rounded-xl border border-[var(--accent)]/40 bg-[var(--bg-card)] p-4 space-y-3">
                    <div className="text-xs font-semibold text-[var(--tag-text)]">
                      Новий вірш (додасться у збірку та в перелік ваших творів)
                    </div>
                    <input
                      type="text"
                      value={newPoemTitle}
                      onChange={(e) => setNewPoemTitle(e.target.value)}
                      placeholder="Назва вірша…"
                      className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-sm font-medium text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent)] focus:outline-none"
                    />
                    <textarea
                      rows={4}
                      value={newPoemBody}
                      onChange={(e) => setNewPoemBody(e.target.value)}
                      placeholder="Напишіть рядки вірша..."
                      className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 font-serif-display text-base leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent)] focus:outline-none resize-y"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowInlineComposer(false)}
                        className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        Скасувати
                      </button>
                      <button
                        type="button"
                        onClick={handleAddInlinePoem}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] whitespace-nowrap cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Додати до збірки</span>
                      </button>
                    </div>
                  </div>
                )}

                {myPoems.length === 0 ? (
                  <p className="text-xs text-[var(--text-secondary)] py-2">
                    У вас поки немає збережених віршів у профілі — скористайтеся кнопкою «Написати новий вірш» вище, щоб додати перший твір до збірки.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[240px] overflow-y-auto pr-1">
                    {myPoems.map((poem) => {
                      const isAdded = selectedPoemIds.has(poem.id);
                      return (
                        <button
                          key={poem.id}
                          type="button"
                          onClick={() => handleToggleExistingPoem(poem)}
                          className={`flex items-start justify-between gap-2.5 rounded-xl border p-3 text-left transition-all cursor-pointer ${
                            isAdded
                              ? 'border-[var(--accent)] bg-[var(--tag-bg)]/55'
                              : 'border-[var(--border-hairline)] bg-[var(--bg-card)] hover:border-[var(--accent)]/60'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="text-sm font-semibold text-[var(--text-primary)] truncate">
                                {poem.title}
                              </span>
                            </div>
                            <p className="mt-0.5 text-xs text-[var(--text-secondary)] line-clamp-2">
                              {poem.excerpt || poem.body}
                            </p>
                            <div className="mt-1.5 flex items-center gap-2 text-[11px] text-[var(--text-secondary)] tabular-nums">
                              <span>{countWords(poem.body)} слів</span>
                              {poem.isDraft && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>Чернетка</span>
                                </>
                              )}
                            </div>
                          </div>

                          <span
                            className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border text-xs transition-colors ${
                              isAdded
                                ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                                : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
                            }`}
                          >
                            {isAdded ? (
                              <Check className="h-3.5 w-3.5" />
                            ) : (
                              <Plus className="h-3.5 w-3.5" />
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)]/75 px-5 sm:px-7 py-3.5">
          <div className="text-xs text-[var(--text-secondary)] tabular-nums">
            Обрано віршів: <strong className="text-[var(--text-primary)]">{selectedEntries.length}</strong>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)] px-4 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap cursor-pointer"
            >
              Скасувати
            </button>

            <button
              type="button"
              onClick={() => handleSubmit(true)}
              className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors whitespace-nowrap cursor-pointer"
            >
              Зберегти чернетку
            </button>

            <button
              type="button"
              onClick={() => handleSubmit(false)}
              disabled={forbiddenFound.length > 0}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-5 py-2 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
              <span>
                {editingCollection && !editingCollection.isDraft
                  ? 'Оновити збірку'
                  : 'Опублікувати збірку'}
              </span>
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
};
