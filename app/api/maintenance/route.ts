import { NextRequest, NextResponse } from 'next/server';
import { initDb, getDb } from '@/lib/db';
import * as fs from 'fs';
import * as path from 'path';

function getDbPath(): string {
  const url = process.env.DATABASE_URL || 'file:./data-v2.sqlite';
  return url.replace(/^file:\.\//, './');
}

export async function GET() {
  try {
    await initDb();
    const db = getDb();

    const dbPath = getDbPath();
    let dbSize = 0;
    try {
      const stats = fs.statSync(path.resolve(process.cwd(), dbPath));
      dbSize = stats.size;
    } catch (err) {
    console.error(err);
  }

    const orphanRes = await db.execute(`
      SELECT COUNT(*) as c FROM concept_nodes cn
      WHERE NOT EXISTS (
        SELECT 1 FROM concept_video_links cvl WHERE cvl.concept_id = cn.id
      )
    `);
    const orphanConcepts = Number((orphanRes.rows[0] as any).c);

    const totalVideosRes = await db.execute('SELECT COUNT(*) as c FROM videos');
    const totalConceptsRes = await db.execute('SELECT COUNT(*) as c FROM concept_nodes');

    return NextResponse.json({
      dbSize,
      orphanConcepts,
      totalVideos: Number((totalVideosRes.rows[0] as any).c),
      totalConcepts: Number((totalConceptsRes.rows[0] as any).c),
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || '获取维护信息失败' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { action } = await req.json();
    await initDb();
    const db = getDb();

    if (action === 'vacuum') {
      await db.execute('VACUUM');
      return NextResponse.json({ success: true, message: '数据库已压缩' });
    }

    if (action === 'orphan-concepts') {
      const result = await db.execute(`
        DELETE FROM concept_nodes
        WHERE id IN (
          SELECT cn.id FROM concept_nodes cn
          LEFT JOIN concept_video_links cvl ON cn.id = cvl.concept_id
          WHERE cvl.concept_id IS NULL
        )
      `);
      const deleted = (result as any).rowsAffected || 0;
      return NextResponse.json({ success: true, deleted, message: `已清理 ${deleted} 个孤立概念` });
    }

    return NextResponse.json({ error: '未知操作' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || '维护操作失败' }, { status: 500 });
  }
}
