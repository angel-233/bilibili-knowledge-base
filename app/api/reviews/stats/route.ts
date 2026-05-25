import { NextResponse } from 'next/server';
import { initDb, getReviewStats } from '@/lib/db';

export async function GET() {
  try {
    await initDb();
    const stats = await getReviewStats();
    return NextResponse.json(stats);
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || '获取统计失败' }, { status: 500 });
  }
}
