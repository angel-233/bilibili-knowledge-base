import { NextResponse } from 'next/server';
import { initDb, getTodayReviewCards } from '@/lib/db';

export async function GET(request: Request) {
  try {
    await initDb();
    const { searchParams } = new URL(request.url);
    const newCardLimit = searchParams.has('newCardLimit')
      ? parseInt(searchParams.get('newCardLimit') || '0', 10)
      : undefined;
    const reviewLimit = searchParams.has('reviewLimit')
      ? parseInt(searchParams.get('reviewLimit') || '0', 10)
      : undefined;

    const cards = await getTodayReviewCards({
      newCardLimit,
      reviewLimit,
    });
    return NextResponse.json({ cards });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || '获取复习卡片失败' }, { status: 500 });
  }
}
