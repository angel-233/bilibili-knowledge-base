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
