import { ConceptMapItem } from './types';

export interface GraphNode {
  id: string;
  label: string;
  videoIds: number[];
  analogies: Array<{ videoId: number; text: string }>;
  description?: string;
  radius: number;
  color: string;
  mastery?: 'unknown' | 'learning' | 'mastered';
}

export interface GraphLink {
  source: string;
  target: string;
  videoId: number;
  relationType?: string;
}

export interface GraphData {
  nodes: GraphNode[];
  links: GraphLink[];
}

const NODE_COLORS = [
  '#1E3A5F',
  '#1E40AF',
  '#2563EB',
  '#3B82F6',
  '#60A5FA',
  '#93C5FD',
];

export function getColor(index: number): string {
  return NODE_COLORS[index % NODE_COLORS.length];
}

export function calcRadius(count: number): number {
  const min = 6;
  const max = 20;
  return Math.min(max, Math.max(min, min + count * 2));
}

interface RawVideo {
  id: number;
  title: string;
  anatomy_json: string | null;
}

export function buildGraphData(videos: RawVideo[]): GraphData {
  const nodeMap = new Map<string, GraphNode>();
  const links: GraphLink[] = [];

  for (const video of videos) {
    if (!video.anatomy_json) continue;

    let parsed: { concept_map?: ConceptMapItem[] } | null = null;
    try {
      parsed = JSON.parse(video.anatomy_json);
    } catch {
      continue;
    }

    const conceptMap = parsed?.concept_map;
    if (!Array.isArray(conceptMap) || conceptMap.length === 0) continue;

    const concepts: { id: string; analogy: string }[] = [];

    for (const item of conceptMap) {
      if (!item || typeof item.core_concept !== 'string') continue;
      const conceptId = item.core_concept.trim();
      if (!conceptId) continue;

      concepts.push({ id: conceptId, analogy: item.analogy || '' });

      const existing = nodeMap.get(conceptId);
      if (existing) {
        if (!existing.videoIds.includes(video.id)) {
          existing.videoIds.push(video.id);
        }
        if (item.analogy) {
          existing.analogies.push({ videoId: video.id, text: item.analogy });
        }
      } else {
        nodeMap.set(conceptId, {
          id: conceptId,
          label: conceptId,
          videoIds: [video.id],
          analogies: item.analogy ? [{ videoId: video.id, text: item.analogy }] : [],
          radius: 0,
          color: '',
        });
      }
    }

    // Intra-video edges: fully connect concepts within the same video
    const maxIntraEdges = 15;
    const limitedConcepts = concepts.slice(0, maxIntraEdges);
    for (let i = 0; i < limitedConcepts.length; i++) {
      for (let j = i + 1; j < limitedConcepts.length; j++) {
        links.push({
          source: limitedConcepts[i].id,
          target: limitedConcepts[j].id,
          videoId: video.id,
        });
      }
    }

    // related_concepts edges
    for (const item of conceptMap) {
      if (!item || typeof item.core_concept !== 'string') continue;
      const sourceId = item.core_concept.trim();
      if (!sourceId) continue;

      for (const related of item.related_concepts || []) {
        if (typeof related !== 'string') continue;
        const targetId = related.trim();
        if (!targetId) continue;
        if (targetId === sourceId) continue;
        // Only create edge if target exists as a core_concept somewhere
        if (!nodeMap.has(targetId)) continue;
        links.push({ source: sourceId, target: targetId, videoId: video.id });
      }
    }
  }

  // Assign radius and color after all videos processed
  const nodes = Array.from(nodeMap.values());
  nodes.sort((a, b) => b.videoIds.length - a.videoIds.length);
  nodes.forEach((node, index) => {
    node.radius = calcRadius(node.videoIds.length);
    node.color = getColor(index);
  });

  return { nodes, links };
}
