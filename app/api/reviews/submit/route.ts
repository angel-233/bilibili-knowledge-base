import { NextRequest, NextResponse } from 'next/server';
import { initDb, getTodayReviewCards, updateReviewCard, addReviewLog } from '@/lib/db';
import { calculateNextReview, getNextReviewDate } from '@/lib/srs/sm2';

export async function POST(req: NextRequest) {
  try {
    const { cardId, rating } = await req.json();
    if (!cardId || typeof cardId !== 'number') {
      return NextResponse.json({ error: '缺少 cardId' }, { status: 400 });
    }
    if (typeof rating !== 'number' || rating < 0 || rating > 5) {
      return NextResponse.json({ error: 'rating 必须是 0-5 的整数' }, { status: 400 });
    }

    await initDb();
    const cards = await getTodayReviewCards();
    const card = cards.find((c) => c.id === cardId);
    if (!card) {
      return NextResponse.json({ error: '卡片不存在或尚未到复习时间' }, { status: 404 });
    }

    const result = calculateNextReview(
      card.repetitions,
      card.ease_factor,
      card.interval_days,
      rating as 0 | 1 | 2 | 3 | 4 | 5
    );

    const nextDate = getNextReviewDate(result.intervalDays);
    const nextReviewAt = nextDate.toISOString().slice(0, 19).replace('T', ' ');

    await updateReviewCard(cardId, result.easeFactor, result.intervalDays, result.repetitions, nextReviewAt);
    await addReviewLog(cardId, rating);

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || '提交复习结果失败' }, { status: 500 });
  }
}
