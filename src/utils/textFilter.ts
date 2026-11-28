import { ArticleBlock, BookChapter, WorkItem, WorkKind } from '../types';

const FORBIDDEN_CYRILLIC_REGEX = /[ыэъё]/gi;

export interface ForbiddenLocation {
  label: string;
  letters: string[];
}

export interface WorkPublishValidation {
  valid: boolean;
  forbiddenLetters: string[];
  locations: ForbiddenLocation[];
}

export function findForbiddenLetters(text?: string | null): string[] {
  if (!text) return [];
  const matches = text.match(FORBIDDEN_CYRILLIC_REGEX);
  if (!matches) return [];
  const unique = new Set<string>();
  for (const ch of matches) {
    unique.add(ch.toLowerCase());
  }
  return Array.from(unique);
}

export function hasForbiddenLetters(text?: string | null): boolean {
  if (!text) return false;
  return /[ыэъё]/i.test(text);
}

function extractBlocksText(blocks?: ArticleBlock[]): string {
  if (!blocks || blocks.length === 0) return '';
  return blocks
    .map((b) => [b.content, b.caption || ''].filter(Boolean).join(' '))
    .join('\n');
}

export function validateEditorContent(params: {
  kind: WorkKind;
  title: string;
  subtitle?: string;
  body?: string;
  articleBlocks?: ArticleBlock[];
  synopsis?: string;
  authorName?: string;
  chapters?: BookChapter[];
  tags?: string[];
}): WorkPublishValidation {
  const locations: ForbiddenLocation[] = [];
  const allLetters = new Set<string>();

  const checkField = (label: string, text?: string) => {
    const found = findForbiddenLetters(text);
    if (found.length > 0) {
      locations.push({ label, letters: found });
      found.forEach((l) => allLetters.add(l));
    }
  };

  checkField('Назва', params.title);

  if (params.kind === 'poem') {
    checkField('Текст вірша', params.body);
  }

  if (params.kind === 'article') {
    checkField('Підзаголовок', params.subtitle);
    checkField('Текст статті', extractBlocksText(params.articleBlocks));
  }

  if (params.kind === 'book') {
    checkField('Автор', params.authorName);
    checkField('Опис книги', params.synopsis);
    (params.chapters || []).forEach((ch, idx) => {
      const chName = ch.title.trim() || `Розділ ${idx + 1}`;
      checkField(`Назва розділу (${chName})`, ch.title);
      const chapterBody =
        ch.blocks && ch.blocks.length > 0
          ? extractBlocksText(ch.blocks)
          : ch.content;
      checkField(`Текст розділу «${chName}»`, chapterBody);
    });
  }

  if (params.tags && params.tags.length > 0) {
    checkField('Теги', params.tags.join(' '));
  }

  return {
    valid: locations.length === 0,
    forbiddenLetters: Array.from(allLetters),
    locations,
  };
}

export function validateWorkItemForPublish(item: WorkItem): WorkPublishValidation {
  return validateEditorContent({
    kind: item.kind,
    title: item.title,
    subtitle: item.subtitle,
    body: item.body,
    articleBlocks: item.articleBlocks,
    synopsis: item.kind === 'book' ? item.excerpt : undefined,
    authorName: item.authorName,
    chapters: item.chapters,
    tags: item.tags,
  });
}
