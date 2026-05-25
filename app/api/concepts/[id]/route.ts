import { NextRequest, NextResponse } from 'next/server';
import { initDb, getDb, updateConceptNode, deleteConceptNode } from '@/lib/db';

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const conceptId = Number(id);
    if (!conceptId) {
      return NextResponse.json({ error: '无效的概念 ID' }, { status: 400 });
    }

    const { label, description } = await req.json();
    if (!label || typeof label !== 'string') {
      return NextResponse.json({ error: '缺少 label' }, { status: 400 });
    }

    await initDb();
    await updateConceptNode(conceptId, label.trim(), description?.trim() || null);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || '更新失败' }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const conceptId = Number(id);
    if (!conceptId) {
      return NextResponse.json({ error: '无效的概念 ID' }, { status: 400 });
    }

    await initDb();
    await deleteConceptNode(conceptId);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || '删除失败' }, { status: 500 });
  }
}
