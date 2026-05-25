import { getDb } from './db';

export async function getAllConceptNodes(): Promise<Array<{ id: number; label: string; description: string | null; first_seen_video_id: number | null }>> {
  const db = getDb();
  const result = await db.execute('SELECT id, label, description, first_seen_video_id FROM concept_nodes ORDER BY created_at ASC');
  return result.rows as unknown as Array<{ id: number; label: string; description: string | null; first_seen_video_id: number | null }>;
}

export async function getConceptVideoLinks(): Promise<Array<{ concept_id: number; video_id: number; extracted_from: string }>> {
  const db = getDb();
  const result = await db.execute('SELECT concept_id, video_id, extracted_from FROM concept_video_links');
  return result.rows as unknown as Array<{ concept_id: number; video_id: number; extracted_from: string }>;
}

export async function getConceptRelations(): Promise<Array<{ id: number; source_concept_id: number; target_concept_id: number; relation_type: string; video_id: number | null }>> {
  const db = getDb();
  const result = await db.execute('SELECT id, source_concept_id, target_concept_id, relation_type, video_id FROM concept_relations');
  return result.rows as unknown as Array<{ id: number; source_concept_id: number; target_concept_id: number; relation_type: string; video_id: number | null }>;
}

export async function getConceptByLabel(label: string): Promise<{ id: number } | null> {
  const db = getDb();
  const result = await db.execute({
    sql: 'SELECT id FROM concept_nodes WHERE label = ?',
    args: [label],
  });
  if (result.rows.length === 0) return null;
  return result.rows[0] as unknown as { id: number };
}

export async function insertConceptNode(label: string, description: string | null, firstSeenVideoId: number | null): Promise<number> {
  const db = getDb();
  const result = await db.execute({
    sql: 'INSERT INTO concept_nodes (label, description, first_seen_video_id) VALUES (?, ?, ?)',
    args: [label, description, firstSeenVideoId],
  });
  return Number(result.lastInsertRowid);
}

export async function updateConceptNode(id: number, label: string, description: string | null) {
  const db = getDb();
  await db.execute({
    sql: 'UPDATE concept_nodes SET label = ?, description = ? WHERE id = ?',
    args: [label, description, id],
  });
}

export async function deleteConceptNode(id: number) {
  const db = getDb();
  await Promise.all([
    db.execute({
      sql: 'DELETE FROM concept_video_links WHERE concept_id = ?',
      args: [id],
    }),
    db.execute({
      sql: 'DELETE FROM concept_relations WHERE source_concept_id = ? OR target_concept_id = ?',
      args: [id, id],
    }),
    db.execute({
      sql: 'DELETE FROM review_cards WHERE concept_id = ?',
      args: [id],
    }),
  ]);
  await db.execute({
    sql: 'DELETE FROM concept_nodes WHERE id = ?',
    args: [id],
  });
}

export async function insertConceptVideoLink(conceptId: number, videoId: number, extractedFrom: string = 'chat_extraction') {
  const db = getDb();
  await db.execute({
    sql: 'INSERT OR IGNORE INTO concept_video_links (concept_id, video_id, extracted_from) VALUES (?, ?, ?)',
    args: [conceptId, videoId, extractedFrom],
  });
}

export async function insertConceptRelation(sourceConceptId: number, targetConceptId: number, relationType: string, videoId: number | null) {
  const db = getDb();
  const existing = await db.execute({
    sql: 'SELECT id FROM concept_relations WHERE source_concept_id = ? AND target_concept_id = ? AND relation_type = ? AND (video_id = ? OR (video_id IS NULL AND ? IS NULL))',
    args: [sourceConceptId, targetConceptId, relationType, videoId, videoId],
  });
  if (existing.rows.length === 0) {
    await db.execute({
      sql: 'INSERT INTO concept_relations (source_concept_id, target_concept_id, relation_type, video_id) VALUES (?, ?, ?, ?)',
      args: [sourceConceptId, targetConceptId, relationType, videoId],
    });
  }
}

export async function getCrossVideoConcepts(videoId: number): Promise<Array<{ label: string; description: string | null; otherVideoId: number; otherVideoTitle: string }>> {
  const db = getDb();
  const result = await db.execute({
    sql: `
      SELECT cn.label, cn.description, cvl2.video_id AS other_video_id, v.title AS other_video_title
      FROM concept_video_links cvl1
      JOIN concept_nodes cn ON cvl1.concept_id = cn.id
      JOIN concept_video_links cvl2 ON cvl2.concept_id = cn.id AND cvl2.video_id != ?
      JOIN videos v ON v.id = cvl2.video_id
      WHERE cvl1.video_id = ?
      ORDER BY cn.label
    `,
    args: [videoId, videoId],
  });
  return result.rows.map((row: any) => ({
    label: row.label as string,
    description: row.description as string | null,
    otherVideoId: row.other_video_id as number,
    otherVideoTitle: row.other_video_title as string,
  }));
}
