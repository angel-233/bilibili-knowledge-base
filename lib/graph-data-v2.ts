import { GraphNode, GraphLink, GraphData, getColor, calcRadius } from './graph-data';

interface ConceptNode {
  id: number;
  label: string;
  description: string | null;
}

interface ConceptLink {
  concept_id: number;
  video_id: number;
}

interface ConceptRelation {
  source_concept_id: number;
  target_concept_id: number;
  relation_type: string;
  video_id: number | null;
}

interface VideoMeta {
  id: number;
  title: string;
}

const MASTERY_COLORS = {
  unknown: '#9CA3AF',
  learning: '#F59E0B',
  mastered: '#22C55E',
};

export function buildGraphDataV2(
  concepts: ConceptNode[],
  links: ConceptLink[],
  relations: ConceptRelation[],
  videos: VideoMeta[],
  masteryData?: Array<{ concept_id: number; repetitions: number; ease_factor: number; interval_days: number; next_review_at: string }>
): GraphData {
  const nodeMap = new Map<string, GraphNode>();
  const conceptIdToLabel = new Map<number, string>();
  const edgeSet = new Set<string>();

  const masteryMap = new Map<number, 'unknown' | 'learning' | 'mastered'>();
  if (masteryData) {
    for (const m of masteryData) {
      if (m.repetitions === 0) {
        masteryMap.set(m.concept_id, 'unknown');
      } else if (m.ease_factor >= 2.5 && m.interval_days >= 7) {
        masteryMap.set(m.concept_id, 'mastered');
      } else {
        masteryMap.set(m.concept_id, 'learning');
      }
    }
  }

  function addEdge(source: string, target: string, videoId: number, relationType?: string) {
    const key = [source, target].sort().join('->');
    if (edgeSet.has(key)) return;
    edgeSet.add(key);
    graphLinks.push({ source, target, videoId, relationType });
  }

  for (const c of concepts) {
    conceptIdToLabel.set(c.id, c.label);
    nodeMap.set(c.label, {
      id: c.label,
      label: c.label,
      videoIds: [],
      analogies: [],
      description: c.description || undefined,
      radius: 0,
      color: '',
      mastery: masteryMap.get(c.id),
    });
  }

  // Aggregate video links by concept label
  const labelVideoMap = new Map<string, Set<number>>();
  for (const l of links) {
    const label = conceptIdToLabel.get(l.concept_id);
    if (!label) continue;
    if (!labelVideoMap.has(label)) {
      labelVideoMap.set(label, new Set());
    }
    labelVideoMap.get(label)!.add(l.video_id);
  }

  for (const [label, videoIds] of labelVideoMap) {
    const node = nodeMap.get(label);
    if (node) {
      node.videoIds = Array.from(videoIds);
    }
  }

  // Build graph links from relations (only if both nodes exist)
  const graphLinks: GraphLink[] = [];
  for (const r of relations) {
    const sourceLabel = conceptIdToLabel.get(r.source_concept_id);
    const targetLabel = conceptIdToLabel.get(r.target_concept_id);
    if (!sourceLabel || !targetLabel) continue;
    if (!nodeMap.has(sourceLabel) || !nodeMap.has(targetLabel)) continue;

    addEdge(sourceLabel, targetLabel, r.video_id ?? 0, r.relation_type);
  }

  // Also add intra-video links: fully connect concepts within the same video
  const videoConceptMap = new Map<number, string[]>();
  for (const l of links) {
    const label = conceptIdToLabel.get(l.concept_id);
    if (!label) continue;
    if (!videoConceptMap.has(l.video_id)) {
      videoConceptMap.set(l.video_id, []);
    }
    videoConceptMap.get(l.video_id)!.push(label);
  }

  const maxIntraEdges = 15;
  for (const [vid, conceptLabels] of videoConceptMap) {
    const limited = conceptLabels.slice(0, maxIntraEdges);
    for (let i = 0; i < limited.length; i++) {
      for (let j = i + 1; j < limited.length; j++) {
        addEdge(limited[i], limited[j], vid);
      }
    }
  }

  // Assign radius and color
  const nodes = Array.from(nodeMap.values()).filter((n) => n.videoIds.length > 0);
  nodes.sort((a, b) => b.videoIds.length - a.videoIds.length);
  nodes.forEach((node, index) => {
    node.radius = calcRadius(node.videoIds.length);
    if (node.mastery && masteryData && masteryData.length > 0) {
      node.color = MASTERY_COLORS[node.mastery] || getColor(index);
    } else {
      node.color = getColor(index);
    }
  });

  return { nodes, links: graphLinks };
}
