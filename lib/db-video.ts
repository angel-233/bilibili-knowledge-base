import { getDb } from './db';
import { VideoRecord } from './types';

export async function insertVideo(
  bvid: string,
  title: string,
  subtitle: string,
  duration?: number,
  anatomyJson?: string
): Promise<number> {
  const db = getDb();
  const result = await db.execute({
    sql: 'INSERT INTO videos (bvid, title, subtitle, duration, anatomy_json) VALUES (?, ?, ?, ?, ?)',
    args: [bvid, title, subtitle, duration ?? 0, anatomyJson ?? null],
  });
  return Number(result.lastInsertRowid);
}

export async function getVideoByBvid(bvid: string): Promise<VideoRecord | null> {
  const db = getDb();
  const result = await db.execute({
    sql: 'SELECT * FROM videos WHERE bvid = ?',
    args: [bvid],
  });
  if (result.rows.length === 0) return null;
  return result.rows[0] as unknown as VideoRecord;
}

export async function listVideos(): Promise<VideoRecord[]> {
  const db = getDb();
  const result = await db.execute('SELECT id, bvid, title, subtitle, duration, anatomy_json, mode, chat_summary, feynman_score, created_at FROM videos ORDER BY created_at DESC');
  return result.rows as unknown as VideoRecord[];
}

export async function updateAnatomy(id: number, anatomyJson: string) {
  const db = getDb();
  await db.execute({
    sql: 'UPDATE videos SET anatomy_json = ? WHERE id = ?',
    args: [anatomyJson, id],
  });
}

export interface VideoGraphRecord {
  id: number;
  title: string;
  anatomy_json: string | null;
}

export async function listVideosForGraph(): Promise<VideoGraphRecord[]> {
  const db = getDb();
  const result = await db.execute('SELECT id, title, anatomy_json FROM videos ORDER BY created_at ASC');
  return result.rows as unknown as VideoGraphRecord[];
}

export async function updateVideoMode(id: number, mode: 'legacy' | 'chat') {
  const db = getDb();
  await db.execute({
    sql: 'UPDATE videos SET mode = ? WHERE id = ?',
    args: [mode, id],
  });
}

export async function getVideoById(id: number): Promise<VideoRecord | null> {
  const db = getDb();
  const result = await db.execute({
    sql: 'SELECT * FROM videos WHERE id = ?',
    args: [id],
  });
  if (result.rows.length === 0) return null;
  return result.rows[0] as unknown as VideoRecord;
}

export async function updateChatSummary(id: number, summary: string) {
  const db = getDb();
  await db.execute({
    sql: 'UPDATE videos SET chat_summary = ? WHERE id = ?',
    args: [summary, id],
  });
}

export async function updateFeynmanScore(id: number, score: number) {
  const db = getDb();
  await db.execute({
    sql: 'UPDATE videos SET feynman_score = ? WHERE id = ?',
    args: [score, id],
  });
}
