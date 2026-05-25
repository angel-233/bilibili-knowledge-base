import { NextRequest, NextResponse } from 'next/server';
import { initDb, createProject, listProjects, updateProject, deleteProject, getProjectStats } from '@/lib/db';

export async function GET() {
  try {
    await initDb();
    const projects = await listProjects();
    const withStats = await Promise.all(
      projects.map(async (p) => {
        const stats = await getProjectStats(p.id);
        return { ...p, ...stats };
      })
    );
    return NextResponse.json({ projects: withStats });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || '获取项目失败' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { name, description } = await req.json();
    if (!name || typeof name !== 'string' || !name.trim()) {
      return NextResponse.json({ error: '项目名称不能为空' }, { status: 400 });
    }
    await initDb();
    const id = await createProject(name, description);
    return NextResponse.json({ id, name, description });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || '创建项目失败' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const { id, name, description } = await req.json();
    if (!id || typeof id !== 'number') {
      return NextResponse.json({ error: '缺少 id' }, { status: 400 });
    }
    if (!name || typeof name !== 'string' || !name.trim()) {
      return NextResponse.json({ error: '项目名称不能为空' }, { status: 400 });
    }
    await initDb();
    await updateProject(id, name, description);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || '更新失败' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const id = req.nextUrl.searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: '缺少 id' }, { status: 400 });
    }
    await initDb();
    await deleteProject(Number(id));
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || '删除失败' }, { status: 500 });
  }
}
