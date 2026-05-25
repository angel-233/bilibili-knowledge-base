import { NextResponse } from 'next/server';
import { initDb, getDb } from '@/lib/db';

function getStreakDates(dates: string[]): { current: number; longest: number } {
  if (dates.length === 0) return { current: 0, longest: 0 };

  const uniqueDates = Array.from(new Set(dates)).sort((a, b) => b.localeCompare(a));
  let current = 0;
  let longest = 0;
  let temp = 0;

  const today = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

  // Calculate current streak
  if (uniqueDates[0] === today || uniqueDates[0] === yesterday) {
    current = 1;
    for (let i = 1; i < uniqueDates.length; i++) {
      const prev = new Date(uniqueDates[i - 1]);
      const curr = new Date(uniqueDates[i]);
      const diffDays = (prev.getTime() - curr.getTime()) / (1000 * 60 * 60 * 24);
      if (diffDays === 1) {
        current++;
      } else {
        break;
      }
    }
  }

  // Calculate longest streak
  temp = 1;
  for (let i = 1; i < uniqueDates.length; i++) {
    const prev = new Date(uniqueDates[i - 1]);
    const curr = new Date(uniqueDates[i]);
    const diffDays = (prev.getTime() - curr.getTime()) / (1000 * 60 * 60 * 24);
    if (diffDays === 1) {
      temp++;
    } else {
      longest = Math.max(longest, temp);
      temp = 1;
    }
  }
  longest = Math.max(longest, temp);

  return { current, longest };
}

export async function GET() {
  try {
    await initDb();
    const db = getDb();

    const result = await db.execute(
      "SELECT DISTINCT date(reviewed_at) as d FROM review_logs ORDER BY d DESC"
    );
    const dates = (result.rows as any[]).map((r) => r.d as string);
    const { current, longest } = getStreakDates(dates);

    return NextResponse.json({ currentStreak: current, longestStreak: longest });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || '获取 streak 失败' }, { status: 500 });
  }
}
