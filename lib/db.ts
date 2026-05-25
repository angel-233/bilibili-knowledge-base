import { createClient, Client } from '@libsql/client';
import { initReviewTables } from './db-srs';

let client: Client | null = null;

export function getDb(): Client {
  if (!client) {
    const url = process.env.DATABASE_URL || 'file:./data.sqlite';
    client = createClient({ url });
  }
  return client;
}

export async function initDb() {
  const db = getDb();
  await db.execute(`
    CREATE TABLE IF NOT EXISTS videos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      bvid TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      subtitle TEXT NOT NULL,
      duration INTEGER DEFAULT 0,
      anatomy_json TEXT,
      mode TEXT DEFAULT 'legacy',
      chat_summary TEXT,
      feynman_score INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Migrate old tables: add columns that were added after initial creation
  try {
    await db.execute(`ALTER TABLE videos ADD COLUMN mode TEXT DEFAULT 'legacy'`);
  } catch {
    // column already exists
  }
  try {
    await db.execute(`ALTER TABLE videos ADD COLUMN chat_summary TEXT`);
  } catch {
    // column already exists
  }
  try {
    await db.execute(`ALTER TABLE videos ADD COLUMN feynman_score INTEGER`);
  } catch {
    // column already exists
  }

  await db.execute(`
    CREATE TABLE IF NOT EXISTS conversations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      video_id INTEGER NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('user', 'assistant', 'system', 'diagnostic')),
      content TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
  await db.execute(`
    CREATE INDEX IF NOT EXISTS idx_conversations_video_id ON conversations(video_id)
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS concept_nodes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      label TEXT NOT NULL UNIQUE,
      description TEXT,
      first_seen_video_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS concept_video_links (
      concept_id INTEGER NOT NULL,
      video_id INTEGER NOT NULL,
      extracted_from TEXT DEFAULT 'chat_extraction',
      PRIMARY KEY (concept_id, video_id)
    )
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS concept_relations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      source_concept_id INTEGER NOT NULL,
      target_concept_id INTEGER NOT NULL,
      relation_type TEXT DEFAULT 'related',
      video_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await initReviewTables();

  // Video segmentation for long videos
  await db.execute(`
    CREATE TABLE IF NOT EXISTS video_segments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      video_id INTEGER NOT NULL,
      segment_index INTEGER NOT NULL,
      title TEXT NOT NULL,
      summary TEXT NOT NULL,
      start_char INTEGER NOT NULL,
      end_char INTEGER NOT NULL,
      core_concepts TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(video_id, segment_index)
    )
  `);
  await db.execute(`
    CREATE INDEX IF NOT EXISTS idx_video_segments_video ON video_segments(video_id)
  `);

  // Conversation incremental summaries for token optimization
  await db.execute(`
    CREATE TABLE IF NOT EXISTS conversation_summaries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      video_id INTEGER NOT NULL UNIQUE,
      summary TEXT NOT NULL,
      teaching_state TEXT DEFAULT 'teaching',
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Projects for organizing videos by topic/theme
  await db.execute(`
    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS video_projects (
      video_id INTEGER NOT NULL,
      project_id INTEGER NOT NULL,
      PRIMARY KEY (video_id, project_id)
    )
  `);
  await db.execute(`
    CREATE INDEX IF NOT EXISTS idx_video_projects_project ON video_projects(project_id)
  `);
}

// Re-exports for backward compatibility
export {
  insertVideo,
  getVideoByBvid,
  listVideos,
  updateAnatomy,
  listVideosForGraph,
  updateVideoMode,
  getVideoById,
  updateChatSummary,
  updateFeynmanScore,
} from './db-video';

export {
  getAllConceptNodes,
  getConceptVideoLinks,
  getConceptRelations,
  getConceptByLabel,
  insertConceptNode,
  updateConceptNode,
  deleteConceptNode,
  insertConceptVideoLink,
  insertConceptRelation,
  getCrossVideoConcepts,
} from './db-concept';

export {
  addConversation,
  getConversationsByVideoId,
  insertVideoSegments,
  getVideoSegments,
  deleteVideoSegments,
  getConversationSummary,
  upsertConversationSummary,
} from './db-chat';

export {
  createReviewCard,
  getTodayReviewCards,
  getReviewStats,
  updateReviewCard,
  getConceptMastery,
  addReviewLog,
} from './db-srs';

export {
  createProject,
  listProjects,
  updateProject,
  deleteProject,
  setVideoProject,
  getVideoProjectId,
  getProjectStats,
} from './db-project';
