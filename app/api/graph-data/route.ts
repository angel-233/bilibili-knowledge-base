import { NextResponse } from 'next/server';
import { listVideosForGraph } from '@/lib/db';

export async function GET() {
  try {
    const videos = await listVideosForGraph();
    return NextResponse.json({ videos });
  } catch (err: any) {
    console.error('[graph-data]', err);
    return NextResponse.json({ error: '获取图数据失败' }, { status: 500 });
  }
}
