export interface ReviewCard {
  id: number;
  concept_id: number;
  concept_label: string;
  concept_description: string | null;
  ease_factor: number;
  interval_days: number;
  repetitions: number;
  next_review_at: string;
  created_at: string;
}

export interface ReviewLog {
  id: number;
  card_id: number;
  rating: 0 | 1 | 2 | 3 | 4 | 5;
  reviewed_at: string;
}

export interface TodayReviewItem {
  cardId: number;
  conceptId: number;
  conceptLabel: string;
  conceptDescription: string | null;
}

export type ReviewRating = 0 | 1 | 2 | 3 | 4 | 5;

export function calculateNextReview(
  repetitions: number,
  easeFactor: number,
  intervalDays: number,
  rating: ReviewRating
): { repetitions: number; easeFactor: number; intervalDays: number } {
  let newRepetitions = repetitions;
  let newEaseFactor = easeFactor;
  let newInterval = intervalDays;

  if (rating < 3) {
    newRepetitions = 0;
    newInterval = 0;
  } else {
    newRepetitions = repetitions + 1;
    if (newRepetitions === 1) {
      newInterval = 1;
    } else if (newRepetitions === 2) {
      newInterval = 6;
    } else {
      newInterval = Math.round(intervalDays * easeFactor);
    }
  }

  newEaseFactor = easeFactor + (0.1 - (5 - rating) * (0.08 + (5 - rating) * 0.02));
  if (newEaseFactor < 1.3) newEaseFactor = 1.3;

  return {
    repetitions: newRepetitions,
    easeFactor: Math.round(newEaseFactor * 100) / 100,
    intervalDays: newInterval,
  };
}

export function getNextReviewDate(intervalDays: number): Date {
  const now = new Date();
  now.setDate(now.getDate() + intervalDays);
  return now;
}

export function formatDueDate(dateStr: string): string {
  const due = new Date(dateStr);
  const now = new Date();
  const diffMs = due.getTime() - now.getTime();
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays <= 0) return '今天';
  if (diffDays === 1) return '明天';
  if (diffDays <= 7) return `${diffDays}天后`;
  if (diffDays <= 30) return `${Math.ceil(diffDays / 7)}周后`;
  return `${Math.ceil(diffDays / 30)}月后`;
}
