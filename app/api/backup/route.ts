import { NextResponse } from 'next/server';
import { initDb, listVideos, getDb } from '@/lib/db';

export async function GET() {
  try {
    await initDb();
    const videos = await listVideos();
    const db = getDb();

    const conversations = await db.execute('SELECT * FROM conversations ORDER BY created_at ASC');
    const conceptNodes = await db.execute('SELECT * FROM concept_nodes ORDER BY created_at ASC');
    const conceptLinks = await db.execute('SELECT * FROM concept_video_links');
    const conceptRelations = await db.execute('SELECT * FROM concept_relations ORDER BY created_at ASC');
    const reviewCards = await db.execute('SELECT * FROM review_cards ORDER BY created_at ASC');
    const reviewLogs = await db.execute('SELECT * FROM review_logs ORDER BY reviewed_at ASC');
    const videoSegments = await db.execute('SELECT * FROM video_segments ORDER BY created_at ASC');
    const conversationSummaries = await db.execute('SELECT * FROM conversation_summaries');

    return NextResponse.json({
      videos,
      conversations: conversations.rows,
      video_segments: videoSegments.rows,
      conversation_summaries: conversationSummaries.rows,
      concept_nodes: conceptNodes.rows,
      concept_video_links: conceptLinks.rows,
      concept_relations: conceptRelations.rows,
      review_cards: reviewCards.rows,
      review_logs: reviewLogs.rows,
    });
  } catch (err: any) {
    const message = err?.message || '导出备份失败';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
