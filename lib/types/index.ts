export interface VideoRecord {
  id: number;
  bvid: string;
  title: string;
  subtitle: string;
  duration: number;
  anatomy_json: string | null;
  mode: 'legacy' | 'chat';
  chat_summary: string | null;
  feynman_score: number | null;
  created_at: string;
}

export interface KeyEvidence {
  claim: string;
  strength: 'strong' | 'moderate' | 'weak';
  source: string;
}

export interface ThreeLevels {
  intuition: string;
  principle: string;
  application: string;
}

export interface ConceptMapItem {
  core_concept: string;
  related_concepts: string[];
  analogy: string;
}

export interface LearningPath {
  prerequisites: string[];
  next_steps: string[];
  resources: string[];
}

export interface AnatomyResult {
  // 新增教学维度（均兼容旧数据，为可选）
  one_sentence_hook?: string;
  why_it_matters?: string;
  difficulty_level?: '入门' | '进阶' | '高阶';
  three_levels?: ThreeLevels;
  concept_map?: ConceptMapItem[];
  common_misconceptions?: string[];
  learning_path?: LearningPath;
  action_items?: string[];
  reflection_questions?: string[];

  // 原有字段
  core_thesis: string;
  premises: string[];
  logic_chain: string[];
  key_evidence: KeyEvidence[];
  author_bias: string;
}

export interface ExtractSubtitleResponse {
  bvid: string;
  title: string;
  subtitle: string;
}

export interface AnalyzeResponse {
  anatomy: AnatomyResult;
}

export interface ConversationMessage {
  id?: number;
  video_id: number;
  role: 'user' | 'assistant' | 'system' | 'diagnostic';
  content: string;
  created_at?: string;
}

export interface DiagnosticQuestion {
  id: string;
  text: string;
  options: Array<{ label: string; text: string }>;
}

export interface VideoChapter {
  id: number;
  title: string;
  summary: string;
  start_char: number;
  end_char: number;
}

export interface DiagnosticResponse {
  chapters: VideoChapter[];
  videoTitle: string;
}

export interface ChatRequest {
  videoId: number;
  message: string;
}

export interface ConceptNode {
  id?: number;
  label: string;
  description?: string;
  first_seen_video_id?: number;
}

export interface ConceptRelation {
  id?: number;
  source_concept_id: number;
  target_concept_id: number;
  relation_type: 'related' | 'prerequisite' | 'contradicts' | 'analogy';
  video_id?: number;
}

export interface FeynmanResult {
  score: number;
  breakdown: {
    accuracy: number;
    conciseness: number;
    originality: number;
    teachability: number;
  };
  feedback: string;
  isAccurate: boolean;
}

export type LearningMode = 'beginner' | 'review' | 'advanced';

export interface LearningModeOption {
  id: LearningMode;
  label: string;
  description: string;
  icon: string;
}

export interface Project {
  id: number;
  name: string;
  description: string | null;
  created_at: string;
}

export interface ProjectWithStats extends Project {
  videoCount: number;
  conceptCount: number;
  masteredCount: number;
}

export type { ReviewCard, ReviewLog, TodayReviewItem, ReviewRating } from './srs';
