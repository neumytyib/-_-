import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Bold,
  BookOpen,
  Check,
  Eye,
  Heading2,
  ImagePlus,
  Italic,
  Link2,
  List,
  Minus,
  Pencil,
  Plus,
  Quote,
  Trash2,
  Type,
  Underline,
  X,
} from 'lucide-react';
import { EDITORIAL_COVERS } from '../data/literaryCatalog';
import {
  findForbiddenLetters,
  validateEditorContent,
} from '../utils/textFilter';
import {
  ArticleBlock,
  ArticleBlockType,
  BookChapter,
  BookGenre,
  BookProgressStatus,
  UserProfile,
  VisibilityOption,
  WorkItem,
  WorkKind,
} from '../types';

interface EditorViewProps {
  initialKind: WorkKind;
  editingDraft?: WorkItem | null;
  user: UserProfile;
  onClose: () => void;
  onPublish: (item: WorkItem) => void;
  onSaveDraft: (item: WorkItem) => void;
}

const BOOK_PALETTES = [
  { id: 'pine', label: 'Хвойний', spine: '#375A53', accent: '#D4B483' },
  { id: 'slate', label: 'Сланцевий', spine: '#3B426B', accent: '#D6D9F5' },
  { id: 'burgundy', label: 'Вишневий', spine: '#5B3E3E', accent: '#E8C5A5' },
  { id: 'ochre', label: 'Пісочний', spine: '#7A6855', accent: '#F3E5D0' },
  { id: 'ocean', label: 'Морський', spine: '#3B666B', accent: '#DDE8E8' },
  { id: 'ink', label: 'Графітовий', spine: '#3D3B46', accent: '#C6C9F0' },
];

const BOOK_GENRES: BookGenre[] = ['Романи', 'Фентезі', 'Детективи', 'Поезія', 'Есеї'];

const BOOK_STATUS_OPTIONS: Array<{ id: BookProgressStatus; label: string }> = [
  { id: 'in_progress', label: 'В процесі' },
  { id: 'completed', label: 'Завершено' },
  { id: 'abandoned', label: 'Покинуто' },
];

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

function countBlocksWords(blocks: ArticleBlock[]): number {
  return blocks.reduce((sum, b) => {
    if (b.type === 'paragraph' || b.type === 'heading' || b.type === 'quote') {
      return sum + countWords(b.content);
    }
    return sum;
  }, 0);
}

function blocksToPlainText(blocks: ArticleBlock[]): string {
  return blocks
    .filter((b) => b.type !== 'divider' && b.type !== 'image')
    .map((b) => (b.type === 'quote' ? `«${b.content}»` : b.content))
    .filter(Boolean)
    .join('\n\n');
}

interface RichBlockEditorProps {
  blocks: ArticleBlock[];
  onChangeBlocks: (nextBlocks: ArticleBlock[]) => void;
  previewMode: boolean;
  serifMode: boolean;
  onToggleSerif: () => void;
  onRequestImageUpload: (blockId: string) => void;
  statusRightText?: string;
}

const RichBlockEditor: React.FC<RichBlockEditorProps> = ({
  blocks,
  onChangeBlocks,
  previewMode,
  serifMode,
  onToggleSerif,
  onRequestImageUpload,
  statusRightText,
}) => {
  const [focusedBlockId, setFocusedBlockId] = useState<string>(blocks[0]?.id || '');

  const applySnippet = (snippet: string) => {
    const targetId = focusedBlockId || blocks[0]?.id;
    onChangeBlocks(
      blocks.map((b) => {
        if (b.id !== targetId || b.type === 'image' || b.type === 'divider') {
          return b;
        }
        return { ...b, content: `${b.content}${snippet}` };
      }),
    );
  };

  const addBlock = (type: ArticleBlockType) => {
    const newId = `blk-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const newBlock: ArticleBlock = {
      id: newId,
      type,
      content:
        type === 'image'
          ? EDITORIAL_COVERS[4].src
          : type === 'divider'
            ? '---'
            : '',
      caption: type === 'image' ? '' : undefined,
    };
    onChangeBlocks([...blocks, newBlock]);
    setFocusedBlockId(newId);
  };

  const updateBlock = (id: string, patch: Partial<ArticleBlock>) => {
    onChangeBlocks(blocks.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  };

  const moveBlock = (index: number, dir: -1 | 1) => {
    const nextIndex = index + dir;
    if (nextIndex < 0 || nextIndex >= blocks.length) return;
    const copy = [...blocks];
    const [removed] = copy.splice(index, 1);
    copy.splice(nextIndex, 0, removed);
    onChangeBlocks(copy);
  };

  const deleteBlock = (id: string) => {
    if (blocks.length <= 1) return;
    onChangeBlocks(blocks.filter((b) => b.id !== id));
  };

  return (
    <div className="space-y-4">
      {!previewMode && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/70 px-3 py-2">
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={onToggleSerif}
              title="Перемкнути шрифт основного тексту"
              className={`flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                serifMode
                  ? 'bg-[var(--tag-bg)] text-[var(--tag-text)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Type className="h-3.5 w-3.5" />
              <span>Aa</span>
            </button>
            <div className="h-4 w-px bg-[var(--border-hairline)] mx-1" />
            <button
              type="button"
              onClick={() => applySnippet(' **виділення**')}
              title="Жирний фрагмент"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <Bold className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => applySnippet(' _курсив_')}
              title="Курсив"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <Italic className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => applySnippet(' [текст](посилання)')}
              title="Вставити посилання"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <Link2 className="h-3.5 w-3.5" />
            </button>
            <div className="h-4 w-px bg-[var(--border-hairline)] mx-1" />
            <button
              type="button"
              onClick={() => addBlock('heading')}
              title="Додати підзаголовок"
              className="flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <Heading2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Заголовок</span>
            </button>
            <button
              type="button"
              onClick={() => addBlock('quote')}
              title="Додати блок цитати"
              className="flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <Quote className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Цитата</span>
            </button>
            <button
              type="button"
              onClick={() => applySnippet('\n• ')}
              title="Пункт списку"
              className="flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <List className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Список</span>
            </button>
            <button
              type="button"
              onClick={() => addBlock('image')}
              title="Додати ілюстрацію"
              className="flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <ImagePlus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Фото</span>
            </button>
          </div>

          {statusRightText && (
            <span className="text-xs text-[var(--text-secondary)] tabular-nums">
              {statusRightText}
            </span>
          )}
        </div>
      )}

      {/* Blocks List */}
      <div className="space-y-5">
        {blocks.map((block, index) => (
          <div key={block.id} className="group relative rounded-xl transition-colors">
            {!previewMode && (
              <div className="mb-1.5 flex items-center justify-between opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                  {block.type === 'paragraph'
                    ? 'Абзац'
                    : block.type === 'heading'
                      ? 'Підзаголовок'
                      : block.type === 'quote'
                        ? 'Цитата'
                        : block.type === 'image'
                          ? 'Фото'
                          : 'Розділювач'}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => moveBlock(index, -1)}
                    disabled={index === 0}
                    aria-label="Перемістити блок вгору"
                    className="rounded-md p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveBlock(index, 1)}
                    disabled={index === blocks.length - 1}
                    aria-label="Перемістити блок вниз"
                    className="rounded-md p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteBlock(block.id)}
                    disabled={blocks.length <= 1}
                    aria-label="Видалити блок"
                    className="rounded-md p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] disabled:opacity-30 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}

            {block.type === 'paragraph' &&
              (previewMode ? (
                <p
                  className={`whitespace-pre-line text-base leading-[1.75] text-[var(--text-primary)] ${
                    serifMode ? 'font-serif-display text-lg' : ''
                  }`}
                >
                  {block.content}
                </p>
              ) : (
                <textarea
                  rows={Math.max(2, Math.ceil(block.content.length / 75))}
                  value={block.content}
                  onFocus={() => setFocusedBlockId(block.id)}
                  onChange={(e) => updateBlock(block.id, { content: e.target.value })}
                  placeholder="Напишіть абзац тексту…"
                  className={`w-full resize-y bg-transparent text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none ${
                    serifMode
                      ? 'font-serif-display text-lg leading-relaxed'
                      : 'text-[15px] leading-[1.75]'
                  }`}
                />
              ))}

            {block.type === 'heading' &&
              (previewMode ? (
                <h3 className="font-serif-display text-2xl font-semibold text-[var(--text-primary)] pt-2">
                  {block.content}
                </h3>
              ) : (
                <input
                  type="text"
                  value={block.content}
                  onFocus={() => setFocusedBlockId(block.id)}
                  onChange={(e) => updateBlock(block.id, { content: e.target.value })}
                  placeholder="Підзаголовок розділу…"
                  className="w-full bg-transparent font-serif-display text-2xl font-semibold text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:outline-none"
                />
              ))}

            {block.type === 'quote' && (
              <blockquote className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-5 py-4">
                {previewMode ? (
                  <p className="font-serif-display italic text-lg leading-relaxed text-[var(--text-primary)]">
                    «{block.content}»
                  </p>
                ) : (
                  <textarea
                    rows={2}
                    value={block.content}
                    onFocus={() => setFocusedBlockId(block.id)}
                    onChange={(e) => updateBlock(block.id, { content: e.target.value })}
                    placeholder="Влучна цитата або думка…"
                    className="w-full resize-none bg-transparent font-serif-display italic text-lg leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:outline-none"
                  />
                )}
              </blockquote>
            )}

            {block.type === 'image' && (
              <div className="space-y-2">
                <div className="relative h-52 w-full overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]">
                  {block.content ? (
                    <img
                      src={block.content}
                      alt={block.caption || 'Ілюстрація'}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : null}
                  {!previewMode && (
                    <button
                      type="button"
                      onClick={() => onRequestImageUpload(block.id)}
                      className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-lg bg-[#160F0A]/80 px-3 py-1.5 text-xs font-medium text-[#FFF8EF] hover:bg-[#160F0A] cursor-pointer"
                    >
                      <ImagePlus className="h-3.5 w-3.5" />
                      <span>Замінити фото</span>
                    </button>
                  )}
                </div>
                {previewMode ? (
                  block.caption && (
                    <p className="text-center text-xs text-[var(--text-secondary)]">
                      {block.caption}
                    </p>
                  )
                ) : (
                  <input
                    type="text"
                    value={block.caption || ''}
                    onChange={(e) => updateBlock(block.id, { caption: e.target.value })}
                    placeholder="Підпис до фото (необов’язково)…"
                    className="w-full bg-transparent text-center text-xs text-[var(--text-secondary)] placeholder:text-[var(--text-secondary)]/60 focus:outline-none"
                  />
                )}
              </div>
            )}

            {block.type === 'divider' && (
              <div className="flex items-center justify-center gap-4 py-3">
                <span className="h-px flex-1 bg-[var(--border-hairline)]" />
                <span className="text-xs tracking-[0.4em] text-[var(--text-secondary)]">
                  ···
                </span>
                <span className="h-px flex-1 bg-[var(--border-hairline)]" />
              </div>
            )}
          </div>
        ))}
      </div>

      {!previewMode && (
        <div className="pt-4 border-t border-[var(--border-hairline)] flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] mr-1">
            <Plus className="h-4 w-4 text-[var(--accent)]" />
            <span>Додати блок:</span>
          </span>
          <button
            type="button"
            onClick={() => addBlock('paragraph')}
            className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors whitespace-nowrap cursor-pointer"
          >
            текст
          </button>
          <button
            type="button"
            onClick={() => addBlock('image')}
            className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors whitespace-nowrap cursor-pointer"
          >
            фото
          </button>
          <button
            type="button"
            onClick={() => addBlock('quote')}
            className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors whitespace-nowrap cursor-pointer"
          >
            цитата
          </button>
          <button
            type="button"
            onClick={() => addBlock('divider')}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Minus className="h-3 w-3" />
            <span>розділювач</span>
          </button>
        </div>
      )}
    </div>
  );
};

export const EditorView: React.FC<EditorViewProps> = ({
  initialKind,
  editingDraft,
  user,
  onClose,
  onPublish,
  onSaveDraft,
}) => {
  const [kind, setKind] = useState<WorkKind>(editingDraft?.kind || initialKind);
  const [savedNotice, setSavedNotice] = useState('Чернетку збережено · щойно');
  const [previewMode, setPreviewMode] = useState(false);

  // Common metadata
  const [tags, setTags] = useState<string[]>(
    editingDraft?.tags ||
      (initialKind === 'poem'
        ? ['#весна', '#тиша']
        : initialKind === 'article'
          ? ['#проза', '#стиль']
          : ['#роман', '#дім']),
  );
  const [newTagInput, setNewTagInput] = useState('');
  const [showTagInput, setShowTagInput] = useState(false);
  const [visibility, setVisibility] = useState<VisibilityOption>(
    editingDraft?.visibility || 'Усім читачам',
  );

  // Poem state
  const [poemTitle, setPoemTitle] = useState(
    editingDraft?.kind === 'poem'
      ? editingDraft.title
      : initialKind === 'poem'
        ? 'Лист до весни'
        : '',
  );
  const [poemBody, setPoemBody] = useState(
    editingDraft?.kind === 'poem'
      ? editingDraft.body
      : initialKind === 'poem'
        ? 'Ти не поспішай, я ще не відімкнула\nзимові вікна свого серця.\nХай сніг ще трохи спить на дахах,\nа ти постукай тихо, наче вітер.\n\nЯ вийду до тебе без шарфа,\nбез слів, що вже встигли застаріти,\nі просто скажу'
        : '',
  );
  const [poemCover, setPoemCover] = useState<string | undefined>(
    editingDraft?.kind === 'poem' ? editingDraft.coverImage : EDITORIAL_COVERS[0].src,
  );
  const [poemSerif, setPoemSerif] = useState(true);
  const poemTextareaRef = useRef<HTMLTextAreaElement>(null);

  // Article state
  const [articleTitle, setArticleTitle] = useState(
    editingDraft?.kind === 'article'
      ? editingDraft.title
      : initialKind === 'article'
        ? 'Як знайти свій голос у прозі'
        : '',
  );
  const [articleSubtitle, setArticleSubtitle] = useState(
    editingDraft?.kind === 'article' ? editingDraft.subtitle || '' : '',
  );
  const [articleCover, setArticleCover] = useState<string | undefined>(
    editingDraft?.kind === 'article'
      ? editingDraft.coverImage
      : EDITORIAL_COVERS[3].src,
  );
  const [articleSerif, setArticleSerif] = useState(false);
  const [articleBlocks, setArticleBlocks] = useState<ArticleBlock[]>(
    editingDraft?.kind === 'article' && editingDraft.articleBlocks?.length
      ? editingDraft.articleBlocks
      : [
          {
            id: 'blk-1',
            type: 'paragraph',
            content:
              'Голос у прозі не з’являється одразу. Спершу ви довго наслідуєте тих, кого любите, а потім раптом помічаєте власні слова.',
          },
          {
            id: 'blk-2',
            type: 'quote',
            content: 'Пишіть так, ніби розповідаєте другові о третій ночі.',
          },
        ],
  );

  // Book state with rich chapter blocks
  const [bookTitle, setBookTitle] = useState(
    editingDraft?.kind === 'book'
      ? editingDraft.title
      : initialKind === 'book'
        ? 'Дім із паперу'
        : '',
  );
  const [bookAuthor, setBookAuthor] = useState(editingDraft?.authorName || user.name);
  const [bookGenre, setBookGenre] = useState<BookGenre>(
    editingDraft?.genre || 'Романи',
  );
  const [bookStatus, setBookStatus] = useState<BookProgressStatus>(
    editingDraft?.bookStatus || 'in_progress',
  );
  const [bookSynopsis, setBookSynopsis] = useState(
    editingDraft?.kind === 'book'
      ? editingDraft.excerpt
      : initialKind === 'book'
        ? 'Історія про будинок, збудований із листів, і людей, які так їх і не відправили.'
        : '',
  );
  const [bookPalette, setBookPalette] = useState(
    BOOK_PALETTES.find((p) => p.spine === editingDraft?.bookSpineColor) ||
      BOOK_PALETTES[0],
  );
  const [bookCoverImage, setBookCoverImage] = useState<string | undefined>(
    editingDraft?.kind === 'book' ? editingDraft.coverImage : undefined,
  );
  const [chapters, setChapters] = useState<BookChapter[]>(
    editingDraft?.kind === 'book' && editingDraft.chapters?.length
      ? editingDraft.chapters.map((ch) => ({
          ...ch,
          blocks:
            ch.blocks && ch.blocks.length > 0
              ? ch.blocks
              : [{ id: `ch-blk-${ch.id}`, type: 'paragraph', content: ch.content }],
        }))
      : [
          {
            id: 'ch-1',
            title: 'Розділ 1 · Початок',
            content:
              'Будинок на розі вулиці завжди пахнув сушеною лавандою і старим друкарським клеєм. Коли Софія відчинила горище, перше, що вона побачила, — стос перев’язаних шпагатом зошитів.',
            blocks: [
              {
                id: 'ch1-b1',
                type: 'paragraph',
                content:
                  'Будинок на розі вулиці завжди пахнув сушеною лавандою і старим друкарським клеєм. Коли Софія відчинила горище, перше, що вона побачила, — стос перев’язаних шпагатом зошитів.',
              },
              {
                id: 'ch1-b2',
                type: 'quote',
                content: 'Кожен старий будинок пам’ятає голоси тих, хто лишав у ньому листи.',
              },
            ],
            wordCount: 2340,
            status: 'published',
          },
          {
            id: 'ch-2',
            title: 'Розділ 2 · Поштова скринька',
            content:
              'Листи без марок лежали на дні дерев’яної шухляди. На кожному конверті стояла лише назва пори року замість адреси.',
            blocks: [
              {
                id: 'ch2-b1',
                type: 'paragraph',
                content:
                  'Листи без марок лежали на дні дерев’яної шухляди. На кожному конверті стояла лише назва пори року замість адреси.',
              },
            ],
            wordCount: 1870,
            status: 'draft',
          },
        ],
  );
  const [activeChapterId, setActiveChapterId] = useState<string | null>('ch-1');
  const [chapterSerif, setChapterSerif] = useState(true);
  const [reorderingChapters, setReorderingChapters] = useState(false);

  const coverFileRef = useRef<HTMLInputElement>(null);
  const blockImageFileRef = useRef<HTMLInputElement>(null);
  const [pendingImageTarget, setPendingImageTarget] = useState<{
    scope: 'article' | 'chapter';
    chapterId?: string;
    blockId: string;
  } | null>(null);

  const markSaved = (label = 'Чернетку збережено · щойно') => {
    setSavedNotice(label);
  };

  const articleWordCount = useMemo(
    () => countBlocksWords(articleBlocks),
    [articleBlocks],
  );
  const articleReadMinutes = Math.max(1, Math.round(articleWordCount / 160) || 7);

  const bookTotalWords = useMemo(
    () => chapters.reduce((sum, ch) => sum + ch.wordCount, 0),
    [chapters],
  );
  const bookPublishedCount = useMemo(
    () => chapters.filter((ch) => ch.status === 'published').length,
    [chapters],
  );

  const headingLabel =
    kind === 'poem'
      ? 'Новий вірш'
      : kind === 'article'
        ? 'Нова стаття'
        : 'Нова книга';

  const handleCoverUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    if (kind === 'poem') setPoemCover(url);
    if (kind === 'article') setArticleCover(url);
    if (kind === 'book') setBookCoverImage(url);
    markSaved('Обкладинку оновлено · щойно');
    e.target.value = '';
  };

  const handleBlockImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !pendingImageTarget) return;
    const url = URL.createObjectURL(file);

    if (pendingImageTarget.scope === 'article') {
      setArticleBlocks((prev) =>
        prev.map((b) =>
          b.id === pendingImageTarget.blockId ? { ...b, content: url } : b,
        ),
      );
    } else if (pendingImageTarget.chapterId) {
      setChapters((prev) =>
        prev.map((ch) => {
          if (ch.id !== pendingImageTarget.chapterId) return ch;
          const nextBlocks = (ch.blocks || []).map((b) =>
            b.id === pendingImageTarget.blockId ? { ...b, content: url } : b,
          );
          return { ...ch, blocks: nextBlocks };
        }),
      );
    }

    setPendingImageTarget(null);
    markSaved();
    e.target.value = '';
  };

  const handleAddTag = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newTagInput.trim().replace(/^#*/, '');
    if (!cleaned) {
      setShowTagInput(false);
      return;
    }
    const formatted = `#${cleaned.toLowerCase()}`;
    if (!tags.includes(formatted)) {
      setTags([...tags, formatted]);
    }
    setNewTagInput('');
    setShowTagInput(false);
    markSaved();
  };

  const applyPoemSnippet = (prefix: string, suffix = '') => {
    const el = poemTextareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = poemBody.slice(start, end);
    setPoemBody(
      poemBody.slice(0, start) + prefix + selected + suffix + poemBody.slice(end),
    );
    markSaved();
  };

  const addChapter = () => {
    const nextNum = chapters.length + 1;
    const newCh: BookChapter = {
      id: `ch-${Date.now()}`,
      title: `Розділ ${nextNum} · Новий розділ`,
      content: '',
      blocks: [
        {
          id: `ch-blk-${Date.now()}`,
          type: 'paragraph',
          content: '',
        },
      ],
      wordCount: 0,
      status: 'draft',
    };
    setChapters((prev) => [...prev, newCh]);
    setActiveChapterId(newCh.id);
    markSaved();
  };

  const updateChapter = (id: string, patch: Partial<BookChapter>) => {
    setChapters((prev) =>
      prev.map((ch) => {
        if (ch.id !== id) return ch;
        const updated = { ...ch, ...patch };
        if (patch.blocks) {
          updated.content = blocksToPlainText(patch.blocks);
          updated.wordCount = countBlocksWords(patch.blocks);
        } else if (patch.content !== undefined) {
          updated.wordCount = countWords(patch.content);
        }
        return updated;
      }),
    );
    markSaved();
  };

  const moveChapter = (index: number, dir: -1 | 1) => {
    const nextIndex = index + dir;
    if (nextIndex < 0 || nextIndex >= chapters.length) return;
    const copy = [...chapters];
    const [removed] = copy.splice(index, 1);
    copy.splice(nextIndex, 0, removed);
    setChapters(copy);
    markSaved();
  };

  const deleteChapter = (id: string) => {
    if (chapters.length <= 1) return;
    setChapters((prev) => prev.filter((ch) => ch.id !== id));
    if (activeChapterId === id) setActiveChapterId(null);
    markSaved();
  };

  const buildWorkItem = (asDraft: boolean): WorkItem => {
    if (kind === 'poem') {
      const cleanTitle = poemTitle.trim() || 'Без назви';
      const cleanBody = poemBody.trim() || 'Текст вірша...';
      const firstLine =
        cleanBody
          .split('\n')
          .find((l) => l.trim().length > 0)
          ?.slice(0, 120) || '';
      return {
        id: editingDraft?.id || `poem-${Date.now()}`,
        kind: 'poem',
        title: cleanTitle,
        excerpt: firstLine,
        body: cleanBody,
        authorId: user.id,
        authorName: user.name,
        authorInitial: user.initial,
        coverImage: poemCover,
        tags,
        publishedAt: asDraft ? 'Чернетка' : 'Щойно',
        isDraft: asDraft,
        visibility,
        likes: editingDraft?.likes || 0,
      };
    }

    if (kind === 'article') {
      const cleanTitle = articleTitle.trim() || 'Нова стаття';
      const combinedBody = blocksToPlainText(articleBlocks);
      const excerpt =
        articleSubtitle.trim() ||
        articleBlocks
          .find((b) => b.type === 'paragraph' && b.content.trim())
          ?.content.slice(0, 140) ||
        '';
      return {
        id: editingDraft?.id || `art-${Date.now()}`,
        kind: 'article',
        title: cleanTitle,
        subtitle: articleSubtitle.trim() || undefined,
        excerpt,
        body: combinedBody || excerpt,
        articleBlocks,
        authorId: user.id,
        authorName: user.name,
        authorInitial: user.initial,
        readTime: `${articleReadMinutes} хв`,
        coverImage: articleCover,
        tags,
        publishedAt: asDraft ? 'Чернетка' : 'Щойно',
        isDraft: asDraft,
        visibility,
        likes: editingDraft?.likes || 0,
      };
    }

    const cleanTitle = bookTitle.trim() || 'Нова книга';
    const cleanAuthor = bookAuthor.trim() || user.name;
    return {
      id: editingDraft?.id || `book-${Date.now()}`,
      kind: 'book',
      title: cleanTitle,
      excerpt: bookSynopsis.trim() || 'Опис книги...',
      body: chapters.map((c) => `${c.title}\n\n${c.content}`).join('\n\n---\n\n'),
      chapters,
      genre: bookGenre,
      authorId: user.id,
      authorName: cleanAuthor,
      authorInitial: cleanAuthor.charAt(0).toUpperCase(),
      coverImage: bookCoverImage,
      bookSpineColor: bookPalette.spine,
      bookAccentColor: bookPalette.accent,
      bookStatus,
      ratingAverage: editingDraft?.ratingAverage ?? 0,
      ratingCount: editingDraft?.ratingCount ?? 0,
      tags,
      publishedAt: asDraft ? 'Чернетка' : '2026',
      isDraft: asDraft,
      visibility,
      likes: editingDraft?.likes || 0,
    };
  };

  const activeChapter = chapters.find((ch) => ch.id === activeChapterId) || null;

  const publishValidation = useMemo(() => {
    const title =
      kind === 'poem'
        ? poemTitle
        : kind === 'article'
          ? articleTitle
          : bookTitle;

    return validateEditorContent({
      kind,
      title,
      subtitle: articleSubtitle,
      body: poemBody,
      articleBlocks,
      synopsis: bookSynopsis,
      authorName: bookAuthor,
      chapters,
      tags,
    });
  }, [
    kind,
    poemTitle,
    articleTitle,
    bookTitle,
    articleSubtitle,
    poemBody,
    articleBlocks,
    bookSynopsis,
    bookAuthor,
    chapters,
    tags,
  ]);

  const handleAttemptPublish = () => {
    if (!publishValidation.valid) return;
    onPublish(buildWorkItem(false));
  };

  return (
    <div className="flex-1 min-w-0 flex flex-col min-h-screen bg-[var(--bg-canvas)]">
      <input
        ref={coverFileRef}
        type="file"
        accept="image/*"
        onChange={handleCoverUpload}
        className="hidden"
      />
      <input
        ref={blockImageFileRef}
        type="file"
        accept="image/*"
        onChange={handleBlockImageUpload}
        className="hidden"
      />

      {/* Top Studio Bar */}
      <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-hairline)] bg-[var(--bg-card)] px-5 sm:px-8 py-3.5">
        <div className="flex items-center gap-3.5">
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрити редактор"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>

          <div>
            <h1 className="text-sm font-semibold text-[var(--text-primary)]">
              {headingLabel}
            </h1>
            <p className="text-xs text-[var(--text-secondary)]">{savedNotice}</p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onSaveDraft(buildWorkItem(true))}
            className="hidden sm:inline-flex rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap cursor-pointer"
          >
            Зберегти чернетку
          </button>

          <button
            type="button"
            onClick={() => setPreviewMode((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              previewMode
                ? 'border-[var(--accent)] bg-[var(--tag-bg)] text-[var(--tag-text)]'
                : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:border-[var(--accent)]'
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            <span>Попередній перегляд</span>
          </button>

          <button
            type="button"
            onClick={handleAttemptPublish}
            disabled={!publishValidation.valid}
            title={
              publishValidation.valid
                ? 'Опублікувати твір'
                : 'Видаліть символи ы, э, ъ, ё перед публікацією'
            }
            className="rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap cursor-pointer"
          >
            Опублікувати
          </button>
        </div>
      </header>

      {!publishValidation.valid && (
        <div
          role="alert"
          className="border-b border-amber-500/35 bg-amber-500/10 px-5 sm:px-8 py-3"
        >
          <div className="mx-auto max-w-[1220px] flex items-start gap-3 text-xs">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
            <div className="space-y-1 min-w-0">
              <p className="font-semibold text-[var(--text-primary)]">
                Публікація неможлива: виявлено заборонені символи ({publishValidation.forbiddenLetters.join(', ')})
              </p>
              <p className="text-[var(--text-secondary)]">
                Приберіть літери «ы», «э», «ъ», «ё» у таких місцях:{' '}
                <span className="font-medium text-[var(--text-primary)]">
                  {publishValidation.locations
                    .map((loc) => `${loc.label} (${loc.letters.join(', ')})`)
                    .join('; ')}
                </span>
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Main Editor + Right Inspector */}
      <div className="mx-auto w-full max-w-[1220px] flex-1 px-5 sm:px-8 py-7 pb-24 lg:pb-12 flex flex-col lg:flex-row gap-7 items-start">
        {/* ================= POEM EDITOR ================= */}
        {kind === 'poem' && (
          <div className="flex-1 min-w-0 w-full space-y-5">
            {!previewMode && (
              <div className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/70 p-1.5">
                <button
                  type="button"
                  onClick={() => setPoemSerif((prev) => !prev)}
                  title="Перемкнути шрифт"
                  className={`flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                    poemSerif
                      ? 'bg-[var(--tag-bg)] text-[var(--tag-text)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Type className="h-3.5 w-3.5" />
                  <span>Aa</span>
                </button>
                <div className="h-4 w-px bg-[var(--border-hairline)] mx-1" />
                <button
                  type="button"
                  onClick={() => applyPoemSnippet('**', '**')}
                  aria-label="Жирний"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <Bold className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => applyPoemSnippet('_', '_')}
                  aria-label="Курсив"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <Italic className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => applyPoemSnippet('__', '__')}
                  aria-label="Підкреслений"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <Underline className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => applyPoemSnippet('\n«', '»')}
                  aria-label="Цитата"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <Quote className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <div className="relative overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-card)]">
              {poemCover && (
                <>
                  <img
                    src={poemCover}
                    alt="Ілюстрація до вірша"
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover select-none"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#160F0A]/58 via-[#18110B]/74 to-[#160F0A]/90"
                  />
                </>
              )}

              <div className="relative z-10 p-6 sm:p-8 space-y-6">
                <div
                  className={`border-b pb-5 ${
                    poemCover ? 'border-white/15' : 'border-[var(--border-hairline)]'
                  }`}
                >
                  {previewMode ? (
                    <h2
                      className={`font-serif-display text-3xl font-semibold ${
                        poemCover ? 'text-[#FDFDFF]' : 'text-[var(--text-primary)]'
                      }`}
                    >
                      {poemTitle || 'Без назви'}
                    </h2>
                  ) : (
                    <input
                      type="text"
                      value={poemTitle}
                      onChange={(e) => {
                        setPoemTitle(e.target.value);
                        markSaved();
                      }}
                      placeholder="Назва вірша…"
                      className={`w-full bg-transparent font-serif-display text-2xl sm:text-3xl font-semibold focus:outline-none ${
                        poemCover
                          ? 'text-[#FDFDFF] placeholder:text-white/60'
                          : 'text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]'
                      }`}
                    />
                  )}
                  <p
                    className={`mt-1.5 text-xs ${
                      poemCover ? 'text-[#E8E8F2]/85' : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    {user.name} · вірш
                  </p>
                </div>

                {previewMode ? (
                  <div
                    className={`min-h-[260px] whitespace-pre-line text-base leading-relaxed ${
                      poemCover ? 'text-[#FDFDFF]' : 'text-[var(--text-primary)]'
                    } ${poemSerif ? 'font-serif-display text-lg leading-loose' : ''}`}
                  >
                    {poemBody || 'Текст вірша поки порожній…'}
                  </div>
                ) : (
                  <textarea
                    ref={poemTextareaRef}
                    rows={13}
                    value={poemBody}
                    onChange={(e) => {
                      setPoemBody(e.target.value);
                      markSaved();
                    }}
                    placeholder="Напишіть рядки вірша тут…"
                    className={`w-full resize-y bg-transparent focus:outline-none ${
                      poemCover
                        ? 'text-[#FDFDFF] placeholder:text-white/55'
                        : 'text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]'
                    } ${
                      poemSerif
                        ? 'font-serif-display text-lg leading-loose'
                        : 'text-base leading-relaxed'
                    }`}
                  />
                )}
              </div>
            </div>
          </div>
        )}

        {/* ================= ARTICLE EDITOR ================= */}
        {kind === 'article' && (
          <div className="flex-1 min-w-0 w-full">
            <article className="overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-card)]">
              <div className="relative h-56 sm:h-64 w-full overflow-hidden bg-[var(--bg-subtle)]">
                {articleCover ? (
                  <img
                    src={articleCover}
                    alt="Обкладинка статті"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-sm text-[var(--text-secondary)]">
                    Додайте обкладинку для статті
                  </div>
                )}

                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#160F0A]/45 via-transparent to-transparent"
                />

                {!previewMode && (
                  <button
                    type="button"
                    onClick={() => coverFileRef.current?.click()}
                    className="absolute right-4 bottom-4 inline-flex items-center gap-2 rounded-xl bg-[#160F0A]/80 px-3.5 py-2 text-xs font-medium text-[#FFF8EF] backdrop-blur-xs hover:bg-[#160F0A] transition-colors cursor-pointer"
                  >
                    <ImagePlus className="h-3.5 w-3.5" />
                    <span>Змінити фото</span>
                  </button>
                )}
              </div>

              <div className="p-6 sm:p-10 space-y-6">
                <div className="space-y-2.5">
                  {previewMode ? (
                    <>
                      <h2 className="font-serif-display text-3xl sm:text-4xl font-semibold leading-tight text-[var(--text-primary)]">
                        {articleTitle || 'Нова стаття'}
                      </h2>
                      {articleSubtitle && (
                        <p className="text-base text-[var(--text-secondary)]">
                          {articleSubtitle}
                        </p>
                      )}
                    </>
                  ) : (
                    <>
                      <input
                        type="text"
                        value={articleTitle}
                        onChange={(e) => {
                          setArticleTitle(e.target.value);
                          markSaved();
                        }}
                        placeholder="Заголовок статті…"
                        className="w-full bg-transparent font-serif-display text-3xl sm:text-4xl font-semibold leading-tight text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/55 focus:outline-none"
                      />
                      <input
                        type="text"
                        value={articleSubtitle}
                        onChange={(e) => {
                          setArticleSubtitle(e.target.value);
                          markSaved();
                        }}
                        placeholder="Короткий підзаголовок (необов’язково)"
                        className="w-full bg-transparent text-sm sm:text-base text-[var(--text-secondary)] placeholder:text-[var(--text-secondary)]/70 focus:outline-none"
                      />
                    </>
                  )}

                  <div className="flex items-center gap-2.5 pt-2 text-xs text-[var(--text-secondary)]">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--tag-bg)] text-[11px] font-semibold text-[var(--tag-text)]">
                      {user.initial}
                    </span>
                    <span className="font-medium text-[var(--text-primary)]">
                      {user.name}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">≈ {articleReadMinutes} хв читання</span>
                  </div>
                </div>

                <div className="h-px bg-[var(--border-hairline)]" />

                <RichBlockEditor
                  blocks={articleBlocks}
                  onChangeBlocks={(next) => {
                    setArticleBlocks(next);
                    markSaved();
                  }}
                  previewMode={previewMode}
                  serifMode={articleSerif}
                  onToggleSerif={() => setArticleSerif((prev) => !prev)}
                  onRequestImageUpload={(blockId) => {
                    setPendingImageTarget({ scope: 'article', blockId });
                    blockImageFileRef.current?.click();
                  }}
                  statusRightText={`${articleWordCount} слів · ≈ ${articleReadMinutes} хв`}
                />
              </div>
            </article>
          </div>
        )}

        {/* ================= BOOK EDITOR (PC Book + Rich Chapter Formatter) ================= */}
        {kind === 'book' && (
          <div className="flex-1 min-w-0 w-full space-y-6">
            {/* Book Metadata Card */}
            <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-6 sm:p-7">
              <div className="flex flex-col sm:flex-row gap-6 items-start">
                <div className="shrink-0 flex flex-col items-center sm:items-start gap-2.5">
                  <div
                    className="relative aspect-[3/4.3] w-40 overflow-hidden rounded-xl border border-[var(--border-hairline)] p-4 flex flex-col justify-between"
                    style={{ backgroundColor: bookPalette.spine }}
                  >
                    {bookCoverImage && (
                      <>
                        <img
                          src={bookCoverImage}
                          alt={bookTitle}
                          referrerPolicy="no-referrer"
                          className="absolute inset-0 h-full w-full object-cover"
                        />
                        <div
                          aria-hidden="true"
                          className="absolute inset-0 bg-gradient-to-t from-[#160F0A]/85 via-[#18110B]/30 to-[#160F0A]/20"
                        />
                      </>
                    )}

                    {!bookCoverImage && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -right-5 -top-5 h-24 w-24 rounded-full border opacity-30"
                        style={{ borderColor: bookPalette.accent }}
                      >
                        <div
                          className="m-4 h-12 w-12 rounded-full border"
                          style={{ borderColor: bookPalette.accent }}
                        />
                      </div>
                    )}

                    <div
                      aria-hidden="true"
                      className="absolute inset-y-0 left-2.5 w-px bg-white/15"
                    />

                    <span
                      className="relative z-10 pl-2 text-[10px] font-medium tracking-wide"
                      style={{ color: bookPalette.accent }}
                    >
                      {bookGenre}
                    </span>

                    <div className="relative z-10 pl-2 my-auto">
                      <div className="font-serif-display text-base font-semibold leading-snug text-[#FDFDFF] line-clamp-3">
                        {bookTitle || 'Назва книги'}
                      </div>
                    </div>

                    <div
                      className="relative z-10 pl-2 text-[11px] truncate"
                      style={{ color: bookPalette.accent }}
                    >
                      {bookAuthor || user.name}
                    </div>
                  </div>

                  {!previewMode && (
                    <button
                      type="button"
                      onClick={() => coverFileRef.current?.click()}
                      className="text-xs font-medium text-[var(--accent)] hover:text-[var(--accent-hover)] transition-colors cursor-pointer"
                    >
                      Змінити обкладинку
                    </button>
                  )}
                </div>

                <div className="flex-1 min-w-0 w-full space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                        Назва
                      </label>
                      {previewMode ? (
                        <div className="font-serif-display text-2xl font-semibold text-[var(--text-primary)]">
                          {bookTitle || 'Без назви'}
                        </div>
                      ) : (
                        <input
                          type="text"
                          value={bookTitle}
                          onChange={(e) => {
                            setBookTitle(e.target.value);
                            markSaved();
                          }}
                          placeholder="Назва книги…"
                          className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm font-medium text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                        />
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                        Автор
                      </label>
                      {previewMode ? (
                        <div className="text-sm font-medium text-[var(--text-primary)] pt-1.5">
                          {bookAuthor}
                        </div>
                      ) : (
                        <input
                          type="text"
                          value={bookAuthor}
                          onChange={(e) => {
                            setBookAuthor(e.target.value);
                            markSaved();
                          }}
                          placeholder="Ім’я автора…"
                          className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                        />
                      )}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-medium text-[var(--text-secondary)] mb-2">
                      Жанр
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {BOOK_GENRES.map((g) => {
                        const active = bookGenre === g;
                        return (
                          <button
                            key={g}
                            type="button"
                            disabled={previewMode}
                            onClick={() => {
                              setBookGenre(g);
                              markSaved();
                            }}
                            className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                              active
                                ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                                : 'border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            {g}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-medium text-[var(--text-secondary)] mb-2">
                      Статус книги
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {BOOK_STATUS_OPTIONS.map((opt) => {
                        const active = bookStatus === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            disabled={previewMode}
                            onClick={() => {
                              setBookStatus(opt.id);
                              markSaved();
                            }}
                            className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                              active
                                ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                                : 'border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                      Опис
                    </label>
                    {previewMode ? (
                      <p className="text-sm leading-relaxed text-[var(--text-primary)]">
                        {bookSynopsis}
                      </p>
                    ) : (
                      <textarea
                        rows={3}
                        value={bookSynopsis}
                        onChange={(e) => {
                          setBookSynopsis(e.target.value);
                          markSaved();
                        }}
                        placeholder="Короткий опис сюжету чи ідеї книги…"
                        className="w-full resize-none rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent)] focus:outline-none"
                      />
                    )}
                  </div>
                </div>
              </div>
            </section>

            {/* Chapters List & Rich Block-Formatted Chapter Studio */}
            <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-6 sm:p-7 space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-baseline gap-2.5">
                  <h2 className="font-serif-display text-xl font-semibold text-[var(--text-primary)]">
                    Розділи
                  </h2>
                  <span className="text-xs font-medium tabular-nums text-[var(--text-secondary)]">
                    {chapters.length}
                  </span>
                </div>

                {!previewMode && (
                  <button
                    type="button"
                    onClick={() => setReorderingChapters((prev) => !prev)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                      reorderingChapters
                        ? 'bg-[var(--tag-bg)] text-[var(--tag-text)]'
                        : 'text-[var(--accent)] hover:text-[var(--accent-hover)]'
                    }`}
                  >
                    {reorderingChapters ? 'Готово' : 'Змінити порядок'}
                  </button>
                )}
              </div>

              <div className="space-y-3">
                {chapters.map((chapter, index) => {
                  const isOpen = activeChapterId === chapter.id;
                  const chapterBlocks: ArticleBlock[] =
                    chapter.blocks && chapter.blocks.length > 0
                      ? chapter.blocks
                      : [
                          {
                            id: `ch-blk-${chapter.id}`,
                            type: 'paragraph',
                            content: chapter.content,
                          },
                        ];

                  return (
                    <div
                      key={chapter.id}
                      className={`rounded-xl border transition-colors ${
                        isOpen
                          ? 'border-[var(--accent)] bg-[var(--bg-card)]'
                          : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 hover:border-[var(--accent)]/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3 px-4 py-3">
                        <div className="flex items-center gap-3 min-w-0">
                          {reorderingChapters ? (
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => moveChapter(index, -1)}
                                disabled={index === 0}
                                aria-label="Вгору"
                                className="rounded p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowUp className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => moveChapter(index, 1)}
                                disabled={index === chapters.length - 1}
                                aria-label="Вниз"
                                className="rounded p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowDown className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ) : (
                            <span
                              aria-hidden="true"
                              className="text-sm font-medium text-[var(--text-secondary)] select-none"
                            >
                              =
                            </span>
                          )}

                          <button
                            type="button"
                            onClick={() =>
                              setActiveChapterId(isOpen ? null : chapter.id)
                            }
                            className="min-w-0 text-left cursor-pointer"
                          >
                            <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
                              {chapter.title}
                            </div>
                            <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)] tabular-nums">
                              <span>{chapter.wordCount.toLocaleString('uk-UA')} слів</span>
                              {(() => {
                                const chText =
                                  chapter.blocks && chapter.blocks.length > 0
                                    ? chapter.blocks.map((b) => `${b.content} ${b.caption || ''}`).join(' ')
                                    : chapter.content;
                                const chForbidden = findForbiddenLetters(
                                  `${chapter.title} ${chText}`,
                                );
                                if (chForbidden.length === 0) return null;
                                return (
                                  <span className="inline-flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
                                    <AlertTriangle className="h-3 w-3" />
                                    <span>Заборонені: {chForbidden.join(', ')}</span>
                                  </span>
                                );
                              })()}
                            </div>
                          </button>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={previewMode}
                            onClick={() =>
                              updateChapter(chapter.id, {
                                status:
                                  chapter.status === 'published' ? 'draft' : 'published',
                              })
                            }
                            className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                              chapter.status === 'published'
                                ? 'bg-[var(--tag-bg)] text-[var(--tag-text)]'
                                : 'border border-[var(--border-hairline)] bg-[var(--bg-card)] text-[var(--text-secondary)]'
                            }`}
                          >
                            {chapter.status === 'published' ? 'Опубліковано' : 'Чернетка'}
                          </button>

                          {!previewMode && (
                            <button
                              type="button"
                              onClick={() =>
                                setActiveChapterId(isOpen ? null : chapter.id)
                              }
                              aria-label="Редагувати розділ"
                              className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                            >
                              {isOpen ? (
                                <Check className="h-4 w-4 text-[var(--accent)]" />
                              ) : (
                                <Pencil className="h-3.5 w-3.5" />
                              )}
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Expanded Chapter Rich Block Formatter */}
                      {isOpen && (
                        <div className="border-t border-[var(--border-hairline)] p-5 space-y-4">
                          {!previewMode && (
                            <div className="flex items-center justify-between gap-3">
                              <input
                                type="text"
                                value={chapter.title}
                                onChange={(e) =>
                                  updateChapter(chapter.id, { title: e.target.value })
                                }
                                placeholder="Назва розділу…"
                                className="flex-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm font-semibold text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                              />
                              {chapters.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => deleteChapter(chapter.id)}
                                  className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)] cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  <span>Видалити</span>
                                </button>
                              )}
                            </div>
                          )}

                          <RichBlockEditor
                            blocks={chapterBlocks}
                            onChangeBlocks={(nextBlocks) =>
                              updateChapter(chapter.id, { blocks: nextBlocks })
                            }
                            previewMode={previewMode}
                            serifMode={chapterSerif}
                            onToggleSerif={() => setChapterSerif((prev) => !prev)}
                            onRequestImageUpload={(blockId) => {
                              setPendingImageTarget({
                                scope: 'chapter',
                                chapterId: chapter.id,
                                blockId,
                              });
                              blockImageFileRef.current?.click();
                            }}
                            statusRightText={`${countBlocksWords(chapterBlocks)} слів у розділі`}
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {!previewMode && (
                <button
                  type="button"
                  onClick={addChapter}
                  className="w-full flex items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-canvas)]/50 py-3 text-xs font-semibold text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span>Додати розділ</span>
                </button>
              )}
            </section>

            {activeChapter && previewMode && (
              <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-6 space-y-4">
                <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>Попередній перегляд: {activeChapter.title}</span>
                </div>
                <RichBlockEditor
                  blocks={
                    activeChapter.blocks || [
                      {
                        id: 'preview-p',
                        type: 'paragraph',
                        content: activeChapter.content,
                      },
                    ]
                  }
                  onChangeBlocks={() => {}}
                  previewMode={true}
                  serifMode={chapterSerif}
                  onToggleSerif={() => {}}
                  onRequestImageUpload={() => {}}
                />
              </div>
            )}
          </div>
        )}

        {/* ================= RIGHT INSPECTOR PANEL ================= */}
        <aside className="w-full lg:w-[296px] shrink-0 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-card)] p-5 space-y-6">
          <div>
            <div className="text-xs font-semibold text-[var(--text-primary)] mb-2.5">
              Тип публікації
            </div>
            <div className="grid grid-cols-3 gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/70 p-1">
              {(
                [
                  { id: 'poem', label: 'Вірш' },
                  { id: 'article', label: 'Стаття' },
                  { id: 'book', label: 'Книга' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setKind(item.id);
                    setPreviewMode(false);
                  }}
                  className={`rounded-lg py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    kind === item.id
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {(kind === 'poem' || kind === 'article') && (
            <div>
              <div className="text-xs font-semibold text-[var(--text-primary)] mb-2.5">
                {kind === 'article' ? 'Обкладинка статті' : 'Ілюстрація фон'}
              </div>

              <div className="h-28 w-full overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] mb-2.5">
                {(kind === 'poem' ? poemCover : articleCover) ? (
                  <img
                    src={kind === 'poem' ? poemCover : articleCover}
                    alt="Мініатюра обкладинки"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-xs text-[var(--text-secondary)]">
                    Без ілюстрації
                  </div>
                )}
              </div>

              <div className="grid grid-cols-5 gap-1.5 mb-3">
                {EDITORIAL_COVERS.map((preset) => {
                  const current = kind === 'poem' ? poemCover : articleCover;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        if (kind === 'poem') setPoemCover(preset.src);
                        else setArticleCover(preset.src);
                        markSaved();
                      }}
                      title={preset.label}
                      className={`h-10 overflow-hidden rounded-lg border transition-all cursor-pointer ${
                        current === preset.src
                          ? 'border-[var(--accent)] ring-2 ring-[var(--accent)]/40'
                          : 'border-[var(--border-hairline)] opacity-80 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={preset.src}
                        alt={preset.label}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => coverFileRef.current?.click()}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors cursor-pointer"
                >
                  <ImagePlus className="h-3.5 w-3.5" />
                  <span>Завантажити</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (kind === 'poem') setPoemCover(undefined);
                    else setArticleCover(undefined);
                    markSaved();
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Видалити</span>
                </button>
              </div>
            </div>
          )}

          {kind === 'book' && (
            <>
              <div>
                <div className="text-xs font-semibold text-[var(--text-primary)] mb-2.5">
                  Оформлення обкладинки
                </div>

                <div className="grid grid-cols-6 gap-2 mb-3">
                  {BOOK_PALETTES.map((pal) => {
                    const active = bookPalette.id === pal.id && !bookCoverImage;
                    return (
                      <button
                        key={pal.id}
                        type="button"
                        onClick={() => {
                          setBookPalette(pal);
                          setBookCoverImage(undefined);
                          markSaved();
                        }}
                        title={pal.label}
                        className={`h-8 rounded-lg border transition-transform cursor-pointer ${
                          active
                            ? 'border-[var(--accent)] ring-2 ring-[var(--accent)]/40 scale-105'
                            : 'border-[var(--border-hairline)]'
                        }`}
                        style={{ backgroundColor: pal.spine }}
                      />
                    );
                  })}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => coverFileRef.current?.click()}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors cursor-pointer"
                  >
                    <ImagePlus className="h-3.5 w-3.5" />
                    <span>Фото</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBookCoverImage(undefined);
                      markSaved();
                    }}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Скинути</span>
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 space-y-1.5">
                <div className="text-xs font-semibold text-[var(--text-primary)]">
                  Прогрес книги
                </div>
                <div className="flex justify-between text-xs text-[var(--text-secondary)]">
                  <span>Розділів</span>
                  <span className="tabular-nums font-medium text-[var(--text-primary)]">
                    {chapters.length} ({bookPublishedCount} опубл.)
                  </span>
                </div>
                <div className="flex justify-between text-xs text-[var(--text-secondary)]">
                  <span>Усього слів</span>
                  <span className="tabular-nums font-medium text-[var(--text-primary)]">
                    {bookTotalWords.toLocaleString('uk-UA')}
                  </span>
                </div>
              </div>
            </>
          )}

          <div>
            <div className="text-xs font-semibold text-[var(--text-primary)] mb-2.5">
              Теги
            </div>
            <div className="flex flex-wrap gap-1.5">
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 rounded-lg bg-[var(--tag-bg)] px-2.5 py-1 text-xs font-medium text-[var(--tag-text)]"
                >
                  <span>{tag}</span>
                  <button
                    type="button"
                    onClick={() => setTags(tags.filter((t) => t !== tag))}
                    aria-label={`Видалити тег ${tag}`}
                    className="hover:opacity-70 cursor-pointer"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}

              {showTagInput ? (
                <form onSubmit={handleAddTag} className="inline-flex">
                  <input
                    type="text"
                    autoFocus
                    value={newTagInput}
                    onChange={(e) => setNewTagInput(e.target.value)}
                    onBlur={handleAddTag}
                    placeholder="тег"
                    className="w-24 rounded-lg border border-[var(--accent)] bg-[var(--bg-canvas)] px-2 py-1 text-xs text-[var(--text-primary)] focus:outline-none"
                  />
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowTagInput(true)}
                  className="inline-flex items-center gap-1 rounded-lg border border-dashed border-[var(--border-hairline)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)] cursor-pointer"
                >
                  <Plus className="h-3 w-3" />
                  <span>тег</span>
                </button>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="visibility-select"
              className="block text-xs font-semibold text-[var(--text-primary)] mb-2"
            >
              Видимість
            </label>
            <select
              id="visibility-select"
              value={visibility}
              onChange={(e) => setVisibility(e.target.value as VisibilityOption)}
              className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none cursor-pointer"
            >
              <option value="Усім читачам">Усім читачам</option>
              <option value="Тільки підписникам">Тільки підписникам</option>
              <option value="Приватна чернетка">Приватна чернетка</option>
            </select>
          </div>
        </aside>
      </div>
    </div>
  );
};
