import { NextRequest, NextResponse } from 'next/server';
import { getCrossVideoConcepts } from '@/lib/db';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const videoId = parseInt(id, 10);
    if (isNaN(videoId)) {
      return NextResponse.json({ error: '无效的 videoId' }, { status: 400 });
    }

    const concepts = await getCrossVideoConcepts(videoId);
    return NextResponse.json({ concepts });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || '查询失败' },
      { status: 500 }
    );
  }
}
