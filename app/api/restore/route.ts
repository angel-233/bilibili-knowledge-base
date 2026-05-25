import { NextResponse } from 'next/server';
import { initDb, getDb } from '@/lib/db';

interface BackupVideo {
  id?: number;
  bvid: string;
  title: string;
  subtitle: string;
  duration: number;
  anatomy_json: string | null;
  mode?: 'legacy' | 'chat';
  chat_summary?: string | null;
  feynman_score?: number | null;
  created_at: string;
}

interface BackupConversation {
  video_id: number;
  role: string;
  content: string;
  created_at: string;
}

interface BackupConceptNode {
  id?: number;
  label: string;
  description?: string;
  first_seen_video_id?: number;
  created_at: string;
}

interface BackupConceptLink {
  concept_id: number;
  video_id: number;
  extracted_from?: string;
}

interface BackupConceptRelation {
  source_concept_id: number;
  target_concept_id: number;
  relation_type?: string;
  video_id?: number;
  created_at: string;
}

interface BackupReviewCard {
  id?: number;
  concept_id: number;
  concept_label: string;
  concept_description?: string | null;
  ease_factor?: number;
  interval_days?: number;
  repetitions?: number;
  next_review_at?: string;
  created_at?: string;
}

interface BackupReviewLog {
  id?: number;
  card_id: number;
  rating: number;
  reviewed_at?: string;
}

interface BackupVideoSegment {
  id?: number;
  video_id: number;
  segment_index: number;
  title: string;
  summary: string;
  start_char: number;
  end_char: number;
  core_concepts?: string;
  created_at?: string;
}

interface BackupConversationSummary {
  video_id: number;
  summary: string;
  teaching_state?: string;
  updated_at?: string;
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const videos: BackupVideo[] = body.videos || [];

    if (!Array.isArray(videos)) {
      return NextResponse.json({ error: '无效的数据格式' }, { status: 400 });
    }

    await initDb();
    const db = getDb();

    let inserted = 0;
    let updated = 0;
    let skipped = 0;
    const videoIdMap = new Map<number, number>();

    for (const v of videos) {
      if (!v.bvid || !v.title || typeof v.subtitle !== 'string') {
        skipped++;
        continue;
      }

      const existing = await db.execute({
        sql: 'SELECT id FROM videos WHERE bvid = ?',
        args: [v.bvid],
      });

      if (existing.rows.length > 0) {
        const id = Number(existing.rows[0].id);
        await db.execute({
          sql: 'UPDATE videos SET title = ?, subtitle = ?, duration = ?, anatomy_json = ?, mode = ?, chat_summary = ?, feynman_score = ?, created_at = ? WHERE id = ?',
          args: [
            v.title, v.subtitle, v.duration ?? 0, v.anatomy_json ?? null,
            v.mode ?? 'legacy', v.chat_summary ?? null, v.feynman_score ?? null,
            v.created_at ?? new Date().toISOString(), id,
          ],
        });
        videoIdMap.set(v.id ?? id, id);
        updated++;
      } else {
        const result = await db.execute({
          sql: 'INSERT INTO videos (bvid, title, subtitle, duration, anatomy_json, mode, chat_summary, feynman_score, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
          args: [
            v.bvid, v.title, v.subtitle, v.duration ?? 0, v.anatomy_json ?? null,
            v.mode ?? 'legacy', v.chat_summary ?? null, v.feynman_score ?? null,
            v.created_at ?? new Date().toISOString(),
          ],
        });
        const newId = Number(result.lastInsertRowid);
        videoIdMap.set(v.id ?? newId, newId);
        inserted++;
      }
    }

    const conversations: BackupConversation[] = body.conversations || [];
    for (const c of conversations) {
      const newVideoId = videoIdMap.get(c.video_id);
      if (newVideoId) {
        await db.execute({
          sql: 'INSERT INTO conversations (video_id, role, content, created_at) VALUES (?, ?, ?, ?)',
          args: [newVideoId, c.role, c.content, c.created_at ?? new Date().toISOString()],
        });
      }
    }

    const conceptNodes: BackupConceptNode[] = body.concept_nodes || [];
    const conceptIdMap = new Map<number, number>();
    for (const cn of conceptNodes) {
      const existing = await db.execute({
        sql: 'SELECT id FROM concept_nodes WHERE label = ?',
        args: [cn.label],
      });
      if (existing.rows.length > 0) {
        const id = Number(existing.rows[0].id);
        conceptIdMap.set(cn.id ?? id, id);
      } else {
        const result = await db.execute({
          sql: 'INSERT INTO concept_nodes (label, description, first_seen_video_id, created_at) VALUES (?, ?, ?, ?)',
          args: [
            cn.label, cn.description ?? null,
            cn.first_seen_video_id ? videoIdMap.get(cn.first_seen_video_id) ?? null : null,
            cn.created_at ?? new Date().toISOString(),
          ],
        });
        const newId = Number(result.lastInsertRowid);
        conceptIdMap.set(cn.id ?? newId, newId);
      }
    }

    const conceptLinks: BackupConceptLink[] = body.concept_video_links || [];
    for (const cl of conceptLinks) {
      const newConceptId = conceptIdMap.get(cl.concept_id);
      const newVideoId = videoIdMap.get(cl.video_id);
      if (newConceptId && newVideoId) {
        await db.execute({
          sql: 'INSERT OR IGNORE INTO concept_video_links (concept_id, video_id, extracted_from) VALUES (?, ?, ?)',
          args: [newConceptId, newVideoId, cl.extracted_from ?? 'chat_extraction'],
        });
      }
    }

    const conceptRelations: BackupConceptRelation[] = body.concept_relations || [];
    for (const cr of conceptRelations) {
      const newSourceId = conceptIdMap.get(cr.source_concept_id);
      const newTargetId = conceptIdMap.get(cr.target_concept_id);
      const newVideoId = cr.video_id ? videoIdMap.get(cr.video_id) : null;
      if (newSourceId && newTargetId) {
        await db.execute({
          sql: 'INSERT INTO concept_relations (source_concept_id, target_concept_id, relation_type, video_id, created_at) VALUES (?, ?, ?, ?, ?)',
          args: [
            newSourceId, newTargetId, cr.relation_type ?? 'related',
            newVideoId ?? null, cr.created_at ?? new Date().toISOString(),
          ],
        });
      }
    }

    const reviewCards: BackupReviewCard[] = body.review_cards || [];
    const cardIdMap = new Map<number, number>();
    for (const rc of reviewCards) {
      const newConceptId = conceptIdMap.get(rc.concept_id);
      if (!newConceptId) continue;
      const existing = await db.execute({
        sql: 'SELECT id FROM review_cards WHERE concept_id = ?',
        args: [newConceptId],
      });
      if (existing.rows.length > 0) {
        const id = Number(existing.rows[0].id);
        cardIdMap.set(rc.id ?? id, id);
      } else {
        const result = await db.execute({
          sql: 'INSERT INTO review_cards (concept_id, concept_label, concept_description, ease_factor, interval_days, repetitions, next_review_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
          args: [
            newConceptId, rc.concept_label, rc.concept_description ?? null,
            rc.ease_factor ?? 2.5, rc.interval_days ?? 0, rc.repetitions ?? 0,
            rc.next_review_at ?? new Date().toISOString().slice(0, 19).replace('T', ' '),
            rc.created_at ?? new Date().toISOString(),
          ],
        });
        const newId = Number(result.lastInsertRowid);
        cardIdMap.set(rc.id ?? newId, newId);
      }
    }

    const reviewLogs: BackupReviewLog[] = body.review_logs || [];
    for (const rl of reviewLogs) {
      const newCardId = cardIdMap.get(rl.card_id);
      if (newCardId) {
        await db.execute({
          sql: 'INSERT INTO review_logs (card_id, rating, reviewed_at) VALUES (?, ?, ?)',
          args: [newCardId, rl.rating, rl.reviewed_at ?? new Date().toISOString()],
        });
      }
    }

    const videoSegments: BackupVideoSegment[] = body.video_segments || [];
    for (const vs of videoSegments) {
      const newVideoId = videoIdMap.get(vs.video_id);
      if (newVideoId) {
        await db.execute({
          sql: 'INSERT OR IGNORE INTO video_segments (video_id, segment_index, title, summary, start_char, end_char, core_concepts, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
          args: [
            newVideoId, vs.segment_index, vs.title, vs.summary,
            vs.start_char, vs.end_char, vs.core_concepts ?? null,
            vs.created_at ?? new Date().toISOString(),
          ],
        });
      }
    }

    const conversationSummaries: BackupConversationSummary[] = body.conversation_summaries || [];
    for (const cs of conversationSummaries) {
      const newVideoId = videoIdMap.get(cs.video_id);
      if (newVideoId) {
        await db.execute({
          sql: 'INSERT OR REPLACE INTO conversation_summaries (video_id, summary, teaching_state, updated_at) VALUES (?, ?, ?, ?)',
          args: [
            newVideoId, cs.summary, cs.teaching_state ?? 'teaching',
            cs.updated_at ?? new Date().toISOString(),
          ],
        });
      }
    }

    return NextResponse.json({ success: true, inserted, updated, skipped });
  } catch (err: any) {
    const message = err?.message || '导入失败';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
