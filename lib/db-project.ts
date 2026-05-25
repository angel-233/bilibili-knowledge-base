import { getDb } from './db';

export async function createProject(name: string, description?: string) {
  const db = getDb();
  const result = await db.execute({
    sql: 'INSERT INTO projects (name, description) VALUES (?, ?) RETURNING id',
    args: [name.trim(), description?.trim() || null],
  });
  return Number((result.rows[0] as any).id);
}

export async function listProjects(): Promise<Array<{ id: number; name: string; description: string | null; created_at: string }>> {
  const db = getDb();
  const result = await db.execute('SELECT * FROM projects ORDER BY created_at DESC');
  return result.rows as unknown as Array<{ id: number; name: string; description: string | null; created_at: string }>;
}

export async function updateProject(id: number, name: string, description?: string) {
  const db = getDb();
  await db.execute({
    sql: 'UPDATE projects SET name = ?, description = ? WHERE id = ?',
    args: [name.trim(), description?.trim() || null, id],
  });
}

export async function deleteProject(id: number) {
  const db = getDb();
  await db.execute({
    sql: 'DELETE FROM video_projects WHERE project_id = ?',
    args: [id],
  });
  await db.execute({
    sql: 'DELETE FROM projects WHERE id = ?',
    args: [id],
  });
}

export async function setVideoProject(videoId: number, projectId: number | null) {
  const db = getDb();
  await db.execute({
    sql: 'DELETE FROM video_projects WHERE video_id = ?',
    args: [videoId],
  });
  if (projectId != null) {
    await db.execute({
      sql: 'INSERT INTO video_projects (video_id, project_id) VALUES (?, ?)',
      args: [videoId, projectId],
    });
  }
}

export async function getVideoProjectId(videoId: number): Promise<number | null> {
  const db = getDb();
  const result = await db.execute({
    sql: 'SELECT project_id FROM video_projects WHERE video_id = ?',
    args: [videoId],
  });
  if (result.rows.length === 0) return null;
  return Number((result.rows[0] as any).project_id);
}

export async function getProjectStats(projectId: number): Promise<{ videoCount: number; conceptCount: number; masteredCount: number }> {
  const db = getDb();
  const videoRes = await db.execute({
    sql: 'SELECT COUNT(*) as c FROM video_projects WHERE project_id = ?',
    args: [projectId],
  });
  const conceptRes = await db.execute({
    sql: `SELECT COUNT(DISTINCT cvl.concept_id) as c
          FROM video_projects vp
          JOIN concept_video_links cvl ON vp.video_id = cvl.video_id
          WHERE vp.project_id = ?`,
    args: [projectId],
  });
  const masteredRes = await db.execute({
    sql: `SELECT COUNT(DISTINCT rc.concept_id) as c
          FROM video_projects vp
          JOIN concept_video_links cvl ON vp.video_id = cvl.video_id
          JOIN review_cards rc ON cvl.concept_id = rc.concept_id
          WHERE vp.project_id = ? AND rc.repetitions > 0 AND rc.ease_factor >= 2.5`,
    args: [projectId],
  });
  return {
    videoCount: Number((videoRes.rows[0] as any).c),
    conceptCount: Number((conceptRes.rows[0] as any).c),
    masteredCount: Number((masteredRes.rows[0] as any).c),
  };
}
