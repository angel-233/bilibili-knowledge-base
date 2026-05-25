import { createClient } from '@libsql/client';

const db = createClient({ url: process.env.DATABASE_URL || 'file:./data.sqlite' });

interface ConceptMapItem {
  core_concept?: string;
  related_concepts?: string[];
  analogy?: string;
}

async function migrate() {
  console.log('开始迁移旧视频概念数据...');

  const videos = await db.execute('SELECT id, anatomy_json FROM videos WHERE anatomy_json IS NOT NULL');
  let conceptCount = 0;
  let relationCount = 0;
  const conceptIdMap = new Map<string, number>();

  for (const row of videos.rows) {
    const videoId = Number(row.id);
    let parsed: { concept_map?: ConceptMapItem[] } | null = null;
    try {
      parsed = JSON.parse(row.anatomy_json as string);
    } catch {
      continue;
    }

    const conceptMap = parsed?.concept_map;
    if (!Array.isArray(conceptMap) || conceptMap.length === 0) continue;

    const videoConcepts: { label: string; analogy?: string }[] = [];

    for (const item of conceptMap) {
      if (!item || typeof item.core_concept !== 'string') continue;
      const label = item.core_concept.trim();
      if (!label) continue;

      videoConcepts.push({ label, analogy: item.analogy });

      if (!conceptIdMap.has(label)) {
        const existing = await db.execute({
          sql: 'SELECT id FROM concept_nodes WHERE label = ?',
          args: [label],
        });
        if (existing.rows.length > 0) {
          conceptIdMap.set(label, Number(existing.rows[0].id));
        } else {
          const result = await db.execute({
            sql: 'INSERT INTO concept_nodes (label, description, first_seen_video_id) VALUES (?, ?, ?)',
            args: [label, null, videoId],
          });
          conceptIdMap.set(label, Number(result.lastInsertRowid));
          conceptCount++;
        }
      }

      const conceptId = conceptIdMap.get(label)!;
      await db.execute({
        sql: 'INSERT OR IGNORE INTO concept_video_links (concept_id, video_id, extracted_from) VALUES (?, ?, ?)',
        args: [conceptId, videoId, 'legacy_anatomy'],
      });
    }

    // Intra-video relations (fully connect)
    const maxIntra = 15;
    const limited = videoConcepts.slice(0, maxIntra);
    for (let i = 0; i < limited.length; i++) {
      for (let j = i + 1; j < limited.length; j++) {
        const sourceId = conceptIdMap.get(limited[i].label);
        const targetId = conceptIdMap.get(limited[j].label);
        if (!sourceId || !targetId) continue;
        await db.execute({
          sql: 'INSERT INTO concept_relations (source_concept_id, target_concept_id, relation_type, video_id) VALUES (?, ?, ?, ?)',
          args: [sourceId, targetId, 'related', videoId],
        });
        relationCount++;
      }
    }

    // related_concepts relations
    for (const item of conceptMap) {
      if (!item || typeof item.core_concept !== 'string') continue;
      const sourceLabel = item.core_concept.trim();
      if (!sourceLabel) continue;
      const sourceId = conceptIdMap.get(sourceLabel);
      if (!sourceId) continue;

      for (const related of item.related_concepts || []) {
        if (typeof related !== 'string') continue;
        const targetLabel = related.trim();
        if (!targetLabel) continue;
        const targetId = conceptIdMap.get(targetLabel);
        if (!targetId || targetId === sourceId) continue;
        await db.execute({
          sql: 'INSERT INTO concept_relations (source_concept_id, target_concept_id, relation_type, video_id) VALUES (?, ?, ?, ?)',
          args: [sourceId, targetId, 'related', videoId],
        });
        relationCount++;
      }
    }
  }

  console.log(`迁移完成：${conceptCount} 个概念，${relationCount} 条关系`);
  process.exit(0);
}

migrate().catch((err) => {
  console.error('迁移失败:', err);
  process.exit(1);
});
