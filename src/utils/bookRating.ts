import { BookProgressStatus, WorkItem } from '../types';

export interface BookRatingSummary {
  average: number;
  count: number;
  userRating: number;
}

export function getBookRatingSummary(
  work: WorkItem,
  userRating?: number,
): BookRatingSummary {
  const baseAvg = work.ratingAverage ?? 0;
  const baseCount = work.ratingCount ?? 0;
  const cleanUser =
    userRating && userRating >= 1 && userRating <= 5 ? userRating : 0;
  const totalSum = baseAvg * baseCount + cleanUser;
  const totalCount = baseCount + (cleanUser > 0 ? 1 : 0);
  const average =
    totalCount > 0 ? Number((totalSum / totalCount).toFixed(1)) : 0;

  return {
    average,
    count: totalCount,
    userRating: cleanUser,
  };
}

export function getBookStatusLabel(status?: BookProgressStatus): string {
  if (status === 'completed') return 'Завершено';
  if (status === 'abandoned') return 'Покинуто';
  return 'В процесі';
}
