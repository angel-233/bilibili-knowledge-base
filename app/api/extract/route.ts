import { NextRequest, NextResponse } from 'next/server';
import { extractSubtitle, parseBvid } from '@/lib/bilibili';
import { initDb, insertVideo, getVideoByBvid } from '@/lib/db';

export async function POST(req: NextRequest) {
  try {
    const { url, sessdata } = await req.json();
    if (!url || typeof url !== 'string') {
      return NextResponse.json({ error: '缺少视频链接' }, { status: 400 });
    }

    const bvid = parseBvid(url);
    if (!bvid) {
      return NextResponse.json({ error: '无法解析BV号，请检查链接格式' }, { status: 400 });
    }

    await initDb();

    const existing = await getVideoByBvid(bvid);
    if (existing) {
      return NextResponse.json({
        bvid: existing.bvid,
        title: existing.title,
        subtitle: existing.subtitle,
        id: existing.id,
        anatomy_json: existing.anatomy_json,
        mode: existing.mode,
        existing: true,
      });
    }

    const result = await extractSubtitle(url, typeof sessdata === 'string' ? sessdata : undefined);
    const id = await insertVideo(result.bvid, result.title, result.subtitle, result.duration);

    return NextResponse.json({ ...result, id, existing: false });
  } catch (err: any) {
    const message = err?.message || '提取字幕失败';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
