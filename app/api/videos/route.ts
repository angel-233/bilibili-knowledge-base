import { NextRequest, NextResponse } from 'next/server';
import { initDb, getDb, updateVideoMode, setVideoProject } from '@/lib/db';

export async function GET() {
  try {
    await initDb();
    const db = getDb();
    const result = await db.execute(`
      SELECT
        v.*,
        p.id as project_id,
        p.name as project_name
      FROM videos v
      LEFT JOIN video_projects vp ON v.id = vp.video_id
      LEFT JOIN projects p ON vp.project_id = p.id
      ORDER BY v.created_at DESC
    `);
    return NextResponse.json({ videos: result.rows });
  } catch (err: any) {
    const message = err?.message || '获取视频列表失败';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const { id, mode, projectId } = await req.json();
    if (!id || typeof id !== 'number') {
      return NextResponse.json({ error: '缺少 id' }, { status: 400 });
    }
    await initDb();

    if (mode && (mode === 'legacy' || mode === 'chat')) {
      await updateVideoMode(id, mode);
    }

    if (projectId !== undefined) {
      await setVideoProject(id, projectId);
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    const message = err?.message || '更新失败';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const idsParam = req.nextUrl.searchParams.get('ids');
    const id = req.nextUrl.searchParams.get('id');
    await initDb();
    const db = getDb();

    if (idsParam) {
      const ids = idsParam.split(',').map((s) => Number(s.trim())).filter((n) => !isNaN(n) && n > 0);
      if (ids.length === 0) {
        return NextResponse.json({ error: '无效的 ids' }, { status: 400 });
      }
      const placeholders = ids.map(() => '?').join(',');
      await db.execute({
        sql: `DELETE FROM video_projects WHERE video_id IN (${placeholders})`,
        args: ids,
      });
      await db.execute({
        sql: `DELETE FROM conversations WHERE video_id IN (${placeholders})`,
        args: ids,
      });
      await db.execute({
        sql: `DELETE FROM concept_video_links WHERE video_id IN (${placeholders})`,
        args: ids,
      });
      await db.execute({
        sql: `DELETE FROM concept_relations WHERE video_id IN (${placeholders})`,
        args: ids,
      });
      await db.execute({
        sql: `DELETE FROM video_segments WHERE video_id IN (${placeholders})`,
        args: ids,
      });
      await db.execute({
        sql: `DELETE FROM conversation_summaries WHERE video_id IN (${placeholders})`,
        args: ids,
      });
      await db.execute({
        sql: `DELETE FROM videos WHERE id IN (${placeholders})`,
        args: ids,
      });
      return NextResponse.json({ success: true, deleted: ids.length });
    }

    if (!id) {
      return NextResponse.json({ error: '缺少 id' }, { status: 400 });
    }
    const videoId = Number(id);
    await db.execute({
      sql: 'DELETE FROM video_projects WHERE video_id = ?',
      args: [videoId],
    });
    await db.execute({
      sql: 'DELETE FROM conversations WHERE video_id = ?',
      args: [videoId],
    });
    await db.execute({
      sql: 'DELETE FROM concept_video_links WHERE video_id = ?',
      args: [videoId],
    });
    await db.execute({
      sql: 'DELETE FROM concept_relations WHERE video_id = ?',
      args: [videoId],
    });
    await db.execute({
      sql: 'DELETE FROM video_segments WHERE video_id = ?',
      args: [videoId],
    });
    await db.execute({
      sql: 'DELETE FROM conversation_summaries WHERE video_id = ?',
      args: [videoId],
    });
    await db.execute({
      sql: 'DELETE FROM videos WHERE id = ?',
      args: [videoId],
    });
    return NextResponse.json({ success: true });
  } catch (err: any) {
    const message = err?.message || '删除失败';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
