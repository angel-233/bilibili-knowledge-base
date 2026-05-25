import { NextRequest, NextResponse } from 'next/server';
import { initDb, insertVideo } from '@/lib/db';

export async function POST(req: NextRequest) {
  try {
    const { title, subtitle } = await req.json();
    if (!title || !subtitle) {
      return NextResponse.json({ error: '缺少标题或字幕内容' }, { status: 400 });
    }

    await initDb();
    const bvid = `manual-${Date.now()}`;
    const id = await insertVideo(bvid, title, subtitle);

    return NextResponse.json({ id, bvid, title, subtitle });
  } catch (err: any) {
    const message = err?.message || '保存失败';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
