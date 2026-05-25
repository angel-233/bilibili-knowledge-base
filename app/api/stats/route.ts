import { NextResponse } from 'next/server';
import { initDb, getDb, getReviewStats } from '@/lib/db';

export async function GET() {
  try {
    await initDb();
    const db = getDb();

    const totalVideosRes = await db.execute('SELECT COUNT(*) as c FROM videos');
    const totalVideos = Number((totalVideosRes.rows[0] as any).c);

    const totalConceptsRes = await db.execute('SELECT COUNT(*) as c FROM concept_nodes');
    const totalConcepts = Number((totalConceptsRes.rows[0] as any).c);

    const chatVideosRes = await db.execute("SELECT COUNT(*) as c FROM videos WHERE mode = 'chat'");
    const chatVideos = Number((chatVideosRes.rows[0] as any).c);

    const feynmanAvgRes = await db.execute('SELECT AVG(feynman_score) as avg FROM videos WHERE feynman_score IS NOT NULL');
    const feynmanAvg = (feynmanAvgRes.rows[0] as any).avg;

    const weekVideosRes = await db.execute("SELECT COUNT(*) as c FROM videos WHERE created_at >= datetime('now', '-7 days')");
    const weekVideos = Number((weekVideosRes.rows[0] as any).c);

    const reviewStats = await getReviewStats();

    return NextResponse.json({
      totalVideos,
      totalConcepts,
      chatVideos,
      feynmanAvg: feynmanAvg ? Math.round(Number(feynmanAvg)) : null,
      weekVideos,
      dueToday: reviewStats.dueToday,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || '获取统计失败' }, { status: 500 });
  }
}
