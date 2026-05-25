import { describe, it, expect } from 'vitest';
import { buildGraphDataV2 } from './graph-data-v2';

describe('buildGraphDataV2', () => {
  it('returns empty graph for empty input', () => {
    const result = buildGraphDataV2([], [], [], []);
    expect(result.nodes).toEqual([]);
    expect(result.links).toEqual([]);
  });

  it('builds nodes from concepts and links', () => {
    const result = buildGraphDataV2(
      [{ id: 1, label: '复利', description: '利滚利' }],
      [{ concept_id: 1, video_id: 10 }],
      [],
      [{ id: 10, title: '投资课' }]
    );
    expect(result.nodes).toHaveLength(1);
    expect(result.nodes[0].id).toBe('复利');
    expect(result.nodes[0].videoIds).toEqual([10]);
  });

  it('merges same concept across videos', () => {
    const result = buildGraphDataV2(
      [{ id: 1, label: '复利', description: null }],
      [
        { concept_id: 1, video_id: 10 },
        { concept_id: 1, video_id: 20 },
      ],
      [],
      [
        { id: 10, title: 'A' },
        { id: 20, title: 'B' },
      ]
    );
    expect(result.nodes).toHaveLength(1);
    expect(result.nodes[0].videoIds).toEqual([10, 20]);
  });

  it('creates relation links', () => {
    const result = buildGraphDataV2(
      [
        { id: 1, label: 'A', description: null },
        { id: 2, label: 'B', description: null },
      ],
      [
        { concept_id: 1, video_id: 10 },
        { concept_id: 2, video_id: 10 },
      ],
      [{ source_concept_id: 1, target_concept_id: 2, relation_type: 'prerequisite', video_id: 10 }],
      [{ id: 10, title: 'A' }]
    );
    const relationLink = result.links.find((l) => l.source === 'A' && l.target === 'B');
    expect(relationLink).toBeDefined();
  });

  it('creates intra-video links between concepts', () => {
    const result = buildGraphDataV2(
      [
        { id: 1, label: 'A', description: null },
        { id: 2, label: 'B', description: null },
      ],
      [
        { concept_id: 1, video_id: 10 },
        { concept_id: 2, video_id: 10 },
      ],
      [],
      [{ id: 10, title: 'A' }]
    );
    expect(result.links.length).toBeGreaterThanOrEqual(1);
  });

  it('assigns radius based on frequency', () => {
    const result = buildGraphDataV2(
      [{ id: 1, label: '常见', description: null }],
      [
        { concept_id: 1, video_id: 1 },
        { concept_id: 1, video_id: 2 },
        { concept_id: 1, video_id: 3 },
        { concept_id: 1, video_id: 4 },
        { concept_id: 1, video_id: 5 },
      ],
      [],
      [
        { id: 1, title: 'A' },
        { id: 2, title: 'B' },
        { id: 3, title: 'C' },
        { id: 4, title: 'D' },
        { id: 5, title: 'E' },
      ]
    );
    expect(result.nodes[0].radius).toBeGreaterThan(6);
  });

  it('skips concepts with no video links', () => {
    const result = buildGraphDataV2(
      [{ id: 1, label: '孤儿', description: null }],
      [],
      [],
      []
    );
    expect(result.nodes).toHaveLength(0);
  });

  it('limits intra-video edges to first 15 concepts', () => {
    const concepts = Array.from({ length: 20 }, (_, i) => ({ id: i + 1, label: `C${i}`, description: null }));
    const links = concepts.map((c) => ({ concept_id: c.id, video_id: 1 }));
    const result = buildGraphDataV2(concepts, links, [], [{ id: 1, title: 'Many' }]);
    // C(15,2) = 105 intra-video edges
    expect(result.links.length).toBe(105);
    expect(result.nodes).toHaveLength(20);
  });

  it('preserves description on nodes', () => {
    const result = buildGraphDataV2(
      [{ id: 1, label: '复利', description: '利滚利的效应' }],
      [{ concept_id: 1, video_id: 10 }],
      [],
      [{ id: 10, title: '投资课' }]
    );
    expect(result.nodes[0].description).toBe('利滚利的效应');
  });

  it('deduplicates edges from relations and intra-video links', () => {
    const result = buildGraphDataV2(
      [
        { id: 1, label: 'A', description: null },
        { id: 2, label: 'B', description: null },
      ],
      [
        { concept_id: 1, video_id: 10 },
        { concept_id: 2, video_id: 10 },
      ],
      [{ source_concept_id: 1, target_concept_id: 2, relation_type: 'prerequisite', video_id: 10 }],
      [{ id: 10, title: 'A' }]
    );
    // intra-video creates A-B, relation also creates A-B, should be deduplicated to 1
    expect(result.links.length).toBe(1);
  });
});
