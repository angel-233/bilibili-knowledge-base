import { NextResponse } from 'next/server';
import { initDb, getAllConceptNodes, getConceptVideoLinks, getConceptRelations, listVideos, getConceptMastery } from '@/lib/db';
import { buildGraphDataV2 } from '@/lib/graph-data-v2';

export async function GET() {
  try {
    await initDb();
    const [concepts, links, relations, videos, mastery] = await Promise.all([
      getAllConceptNodes(),
      getConceptVideoLinks(),
      getConceptRelations(),
      listVideos(),
      getConceptMastery(),
    ]);

    const graph = buildGraphDataV2(
      concepts,
      links,
      relations,
      videos.map((v) => ({ id: v.id, title: v.title })),
      mastery
    );

    const videoIdsWithConcepts = new Set(links.map((l) => l.video_id));

    return NextResponse.json({
      nodes: graph.nodes,
      links: graph.links,
      videos: videos.map((v) => ({
        id: v.id,
        title: v.title,
        hasConcepts: videoIdsWithConcepts.has(v.id),
      })),
    });
  } catch (err: any) {
    console.error('[graph-data-v2]', err);
    return NextResponse.json({ error: '获取图数据失败' }, { status: 500 });
  }
}
