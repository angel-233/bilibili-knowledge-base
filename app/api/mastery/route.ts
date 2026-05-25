import { NextResponse } from 'next/server';
import { initDb, getDb } from '@/lib/db';

function calculateMastery(easeFactor: number, repetitions: number): number {
  const easeScore = Math.min(60, Math.max(0, (easeFactor - 1.3) / (3.0 - 1.3) * 60));
  const repScore = Math.min(40, (repetitions / 5) * 40);
  return Math.round(easeScore + repScore);
}

function getLevel(score: number): 'beginner' | 'familiar' | 'proficient' | 'mastered' {
  if (score >= 90) return 'mastered';
  if (score >= 70) return 'proficient';
  if (score >= 40) return 'familiar';
  return 'beginner';
}

export async function GET() {
  try {
    await initDb();
    const db = getDb();

    const result = await db.execute(`
      SELECT
        cn.id as concept_id,
        cn.label,
        COALESCE(rc.ease_factor, 0) as ease_factor,
        COALESCE(rc.repetitions, 0) as repetitions,
        rc.id as has_card
      FROM concept_nodes cn
      LEFT JOIN review_cards rc ON cn.id = rc.concept_id
      ORDER BY cn.created_at DESC
    `);

    type Row = {
      concept_id: number;
      label: string;
      ease_factor: number;
      repetitions: number;
      has_card: number | null;
    };

    const rows = result.rows as unknown as Row[];

    const items = rows.map((r) => {
      const score = r.has_card != null
        ? calculateMastery(Number(r.ease_factor), Number(r.repetitions))
        : 0;
      return {
        conceptId: r.concept_id,
        label: r.label,
        score,
        level: getLevel(score),
        hasCard: r.has_card != null,
      };
    });

    const total = items.length;
    const learned = items.filter((i) => i.hasCard).length;
    const masteredCount = items.filter((i) => i.level === 'mastered').length;
    const averageScore = total > 0
      ? Math.round(items.reduce((s, i) => s + i.score, 0) / total)
      : 0;

    const distribution = {
      beginner: items.filter((i) => i.level === 'beginner').length,
      familiar: items.filter((i) => i.level === 'familiar').length,
      proficient: items.filter((i) => i.level === 'proficient').length,
      mastered: items.filter((i) => i.level === 'mastered').length,
    };

    return NextResponse.json({
      total,
      learned,
      masteredCount,
      averageScore,
      distribution,
      items: items.slice(0, 64),
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || '获取掌握度失败' },
      { status: 500 }
    );
  }
}
