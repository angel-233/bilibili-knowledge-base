import { getDb } from './db';

export async function initReviewTables() {
  const db = getDb();
  await db.execute(`
    CREATE TABLE IF NOT EXISTS review_cards (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      concept_id INTEGER NOT NULL UNIQUE,
      concept_label TEXT NOT NULL,
      concept_description TEXT,
      ease_factor REAL DEFAULT 2.5,
      interval_days INTEGER DEFAULT 0,
      repetitions INTEGER DEFAULT 0,
      next_review_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
  await db.execute(`
    CREATE INDEX IF NOT EXISTS idx_review_cards_next_review ON review_cards(next_review_at)
  `);
  await db.execute(`
    CREATE TABLE IF NOT EXISTS review_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      card_id INTEGER NOT NULL,
      rating INTEGER NOT NULL CHECK(rating BETWEEN 0 AND 5),
      reviewed_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
}

export async function createReviewCard(conceptId: number, label: string, description: string | null) {
  const db = getDb();
  try {
    await db.execute({
      sql: `INSERT OR IGNORE INTO review_cards (concept_id, concept_label, concept_description, ease_factor, interval_days, repetitions, next_review_at)
            VALUES (?, ?, ?, 2.5, 0, 0, datetime('now'))`,
      args: [conceptId, label, description],
    });
  } catch (err) {
    console.error(err);
  }
}

export async function getTodayReviewCards(options?: {
  newCardLimit?: number;
  reviewLimit?: number;
}): Promise<Array<{
  id: number;
  concept_id: number;
  concept_label: string;
  concept_description: string | null;
  ease_factor: number;
  interval_days: number;
  repetitions: number;
  video_id: number | null;
  video_title: string | null;
}>> {
  const db = getDb();
  const result = await db.execute({
    sql: `SELECT
            rc.id, rc.concept_id, rc.concept_label, rc.concept_description,
            rc.ease_factor, rc.interval_days, rc.repetitions,
            cvl.video_id,
            v.title as video_title
          FROM review_cards rc
          LEFT JOIN concept_video_links cvl ON rc.concept_id = cvl.concept_id
          LEFT JOIN videos v ON cvl.video_id = v.id
          WHERE date(rc.next_review_at) <= date('now')
          GROUP BY rc.id
          ORDER BY rc.repetitions ASC, rc.next_review_at ASC`,
    args: [],
  });

  const rows = result.rows as unknown as Array<{
    id: number;
    concept_id: number;
    concept_label: string;
    concept_description: string | null;
    ease_factor: number;
    interval_days: number;
    repetitions: number;
    video_id: number | null;
    video_title: string | null;
  }>;

  if (!options || (options.newCardLimit == null && options.reviewLimit == null)) {
    return rows;
  }

  const { newCardLimit, reviewLimit } = options;

  const newCards = rows.filter((r) => r.repetitions === 0);
  const reviewCards = rows.filter((r) => r.repetitions > 0);

  const limitedNew = newCardLimit != null ? newCards.slice(0, newCardLimit) : newCards;
  const limitedReview = reviewLimit != null ? reviewCards.slice(0, reviewLimit) : reviewCards;

  let combined = [...limitedReview, ...limitedNew];
  const totalLimit = (reviewLimit ?? Infinity) + (newCardLimit ?? Infinity);
  if (totalLimit !== Infinity) {
    combined = combined.slice(0, totalLimit);
  }

  return combined;
}

export async function getReviewStats(): Promise<{ total: number; dueToday: number; newCards: number }> {
  const db = getDb();
  const [totalRes, dueRes, newRes] = await Promise.all([
    db.execute('SELECT COUNT(*) as c FROM review_cards'),
    db.execute(`SELECT COUNT(*) as c FROM review_cards WHERE date(next_review_at) <= date('now')`),
    db.execute(`SELECT COUNT(*) as c FROM review_cards WHERE repetitions = 0`),
  ]);
  return {
    total: Number((totalRes.rows[0] as any).c),
    dueToday: Number((dueRes.rows[0] as any).c),
    newCards: Number((newRes.rows[0] as any).c),
  };
}

export async function updateReviewCard(
  cardId: number,
  easeFactor: number,
  intervalDays: number,
  repetitions: number,
  nextReviewAt: string
) {
  const db = getDb();
  await db.execute({
    sql: `UPDATE review_cards
          SET ease_factor = ?, interval_days = ?, repetitions = ?, next_review_at = ?
          WHERE id = ?`,
    args: [easeFactor, intervalDays, repetitions, nextReviewAt, cardId],
  });
}

export async function getConceptMastery(): Promise<Array<{
  concept_id: number;
  repetitions: number;
  ease_factor: number;
  interval_days: number;
  next_review_at: string;
}>> {
  const db = getDb();
  const result = await db.execute(
    'SELECT concept_id, repetitions, ease_factor, interval_days, next_review_at FROM review_cards'
  );
  return result.rows as unknown as Array<{
    concept_id: number;
    repetitions: number;
    ease_factor: number;
    interval_days: number;
    next_review_at: string;
  }>;
}

export async function addReviewLog(cardId: number, rating: number) {
  const db = getDb();
  await db.execute({
    sql: 'INSERT INTO review_logs (card_id, rating) VALUES (?, ?)',
    args: [cardId, rating],
  });
}
