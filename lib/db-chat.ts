import { getDb } from './db';
import { ConversationMessage } from './types';

export async function addConversation(videoId: number, role: string, content: string) {
  const db = getDb();
  await db.execute({
    sql: 'INSERT INTO conversations (video_id, role, content) VALUES (?, ?, ?)',
    args: [videoId, role, content],
  });
}

export async function getConversationsByVideoId(videoId: number): Promise<ConversationMessage[]> {
  const db = getDb();
  const result = await db.execute({
    sql: 'SELECT * FROM conversations WHERE video_id = ? ORDER BY created_at ASC, id ASC',
    args: [videoId],
  });
  return result.rows as unknown as ConversationMessage[];
}

export interface VideoSegment {
  id: number;
  video_id: number;
  segment_index: number;
  title: string;
  summary: string;
  start_char: number;
  end_char: number;
  core_concepts: string | null;
}

export async function insertVideoSegments(videoId: number, segments: Array<{ title: string; summary: string; start_char: number; end_char: number; core_concepts?: string | null }>) {
  const db = getDb();
  for (let i = 0; i < segments.length; i++) {
    const s = segments[i];
    await db.execute({
      sql: `INSERT INTO video_segments (video_id, segment_index, title, summary, start_char, end_char, core_concepts)
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
      args: [videoId, i, s.title, s.summary, s.start_char, s.end_char, s.core_concepts ?? null],
    });
  }
}

export async function getVideoSegments(videoId: number): Promise<VideoSegment[]> {
  const db = getDb();
  const result = await db.execute({
    sql: 'SELECT * FROM video_segments WHERE video_id = ? ORDER BY segment_index ASC',
    args: [videoId],
  });
  return result.rows as unknown as VideoSegment[];
}

export async function deleteVideoSegments(videoId: number) {
  const db = getDb();
  await db.execute({
    sql: 'DELETE FROM video_segments WHERE video_id = ?',
    args: [videoId],
  });
}

export async function getConversationSummary(videoId: number): Promise<{ summary: string; teaching_state: string } | null> {
  const db = getDb();
  const result = await db.execute({
    sql: 'SELECT summary, teaching_state FROM conversation_summaries WHERE video_id = ?',
    args: [videoId],
  });
  if (result.rows.length === 0) return null;
  return result.rows[0] as unknown as { summary: string; teaching_state: string };
}

export async function upsertConversationSummary(videoId: number, summary: string, teachingState: string = 'teaching') {
  const db = getDb();
  await db.execute({
    sql: `INSERT INTO conversation_summaries (video_id, summary, teaching_state, updated_at)
          VALUES (?, ?, ?, datetime('now'))
          ON CONFLICT(video_id) DO UPDATE SET
            summary = excluded.summary,
            teaching_state = excluded.teaching_state,
            updated_at = datetime('now')`,
    args: [videoId, summary, teachingState],
  });
}
