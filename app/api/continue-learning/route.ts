import { NextResponse } from 'next/server';
import { initDb, getDb } from '@/lib/db';

export async function GET() {
  try {
    await initDb();
    const db = getDb();

    const result = await db.execute(`
      SELECT
        v.id,
        v.title,
        vs.title as chapter_title,
        c.created_at as last_message_at
      FROM videos v
      JOIN conversations c ON v.id = c.video_id
      LEFT JOIN video_segments vs ON v.id = vs.video_id AND vs.segment_index = 0
      WHERE v.chat_summary IS NULL
        AND v.mode = 'chat'
        AND c.role = 'assistant'
      GROUP BY v.id
      ORDER BY MAX(c.created_at) DESC
      LIMIT 1
    `);

    if (result.rows.length === 0) {
      return NextResponse.json({ video: null });
    }

    const row = result.rows[0] as unknown as {
      id: number;
      title: string;
      chapter_title: string | null;
      last_message_at: string;
    };

    return NextResponse.json({
      video: {
        id: row.id,
        title: row.title,
        chapterTitle: row.chapter_title || '核心内容',
        lastMessageAt: row.last_message_at,
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || '获取继续学习数据失败' },
      { status: 500 }
    );
  }
}
