import { NextRequest, NextResponse } from 'next/server';
import { initDb, getConversationsByVideoId, addConversation } from '@/lib/db';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const videoId = searchParams.get('videoId');
    if (!videoId) {
      return NextResponse.json({ error: '缺少 videoId' }, { status: 400 });
    }

    await initDb();
    const conversations = await getConversationsByVideoId(Number(videoId));
    return NextResponse.json({ conversations });
  } catch (err: any) {
    const message = err?.message || '获取对话历史失败';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { videoId, role, content } = await req.json();
    if (!videoId || typeof videoId !== 'number') {
      return NextResponse.json({ error: '缺少 videoId' }, { status: 400 });
    }
    if (!role || typeof role !== 'string') {
      return NextResponse.json({ error: '缺少 role' }, { status: 400 });
    }
    const validRoles = ['user', 'assistant', 'system', 'diagnostic'];
    if (!validRoles.includes(role)) {
      return NextResponse.json({ error: '无效的 role' }, { status: 400 });
    }
    if (!content || typeof content !== 'string') {
      return NextResponse.json({ error: '缺少 content' }, { status: 400 });
    }

    await initDb();
    await addConversation(videoId, role, content);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    const message = err?.message || '保存对话失败';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
