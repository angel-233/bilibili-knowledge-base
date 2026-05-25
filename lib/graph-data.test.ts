import { describe, it, expect } from 'vitest';
import { buildGraphData } from './graph-data';

describe('buildGraphData', () => {
  it('returns empty graph for empty input', () => {
    const result = buildGraphData([]);
    expect(result.nodes).toEqual([]);
    expect(result.links).toEqual([]);
  });

  it('returns empty graph when all videos have null anatomy_json', () => {
    const result = buildGraphData([
      { id: 1, title: 'A', anatomy_json: null },
      { id: 2, title: 'B', anatomy_json: null },
    ]);
    expect(result.nodes).toEqual([]);
    expect(result.links).toEqual([]);
  });

  it('skips malformed JSON silently', () => {
    const result = buildGraphData([
      { id: 1, title: 'Bad', anatomy_json: 'not-json' },
      { id: 2, title: 'Good', anatomy_json: JSON.stringify({ concept_map: [{ core_concept: 'OK', related_concepts: [], analogy: '' }] }) },
    ]);
    expect(result.nodes).toHaveLength(1);
    expect(result.nodes[0].id).toBe('OK');
  });

  it('skips videos without concept_map', () => {
    const result = buildGraphData([
      { id: 1, title: 'Old', anatomy_json: JSON.stringify({ core_thesis: 'no map' }) },
    ]);
    expect(result.nodes).toHaveLength(0);
  });

  it('skips empty concept_map array', () => {
    const result = buildGraphData([
      { id: 1, title: 'Empty', anatomy_json: JSON.stringify({ concept_map: [] }) },
    ]);
    expect(result.nodes).toHaveLength(0);
  });

  it('skips items missing core_concept', () => {
    const result = buildGraphData([
      { id: 1, title: 'Partial', anatomy_json: JSON.stringify({ concept_map: [{ related_concepts: ['a'], analogy: 'x' }] }) },
    ]);
    expect(result.nodes).toHaveLength(0);
  });

  it('merges same concept across videos', () => {
    const result = buildGraphData([
      { id: 1, title: 'A', anatomy_json: JSON.stringify({ concept_map: [{ core_concept: '复利', related_concepts: [], analogy: 'snowball' }] }) },
      { id: 2, title: 'B', anatomy_json: JSON.stringify({ concept_map: [{ core_concept: '复利', related_concepts: [], analogy: '滚雪球' }] }) },
    ]);
    expect(result.nodes).toHaveLength(1);
    expect(result.nodes[0].videoIds).toEqual([1, 2]);
    expect(result.nodes[0].analogies).toHaveLength(2);
  });

  it('creates intra-video links between concepts', () => {
    const result = buildGraphData([
      { id: 1, title: 'A', anatomy_json: JSON.stringify({ concept_map: [
        { core_concept: 'A', related_concepts: [], analogy: '' },
        { core_concept: 'B', related_concepts: [], analogy: '' },
      ] }) },
    ]);
    expect(result.links).toHaveLength(1);
    expect(result.links[0].source).toBe('A');
    expect(result.links[0].target).toBe('B');
  });

  it('limits intra-video edges to first 15 concepts', () => {
    const concepts = Array.from({ length: 20 }, (_, i) => ({ core_concept: `C${i}`, related_concepts: [], analogy: '' }));
    const result = buildGraphData([
      { id: 1, title: 'Many', anatomy_json: JSON.stringify({ concept_map: concepts }) },
    ]);
    // C(15,2) = 105
    expect(result.links.length).toBe(105);
    expect(result.nodes).toHaveLength(20);
  });

  it('skips dangling related_concept edges (orphan nodes)', () => {
    const result = buildGraphData([
      { id: 1, title: 'A', anatomy_json: JSON.stringify({ concept_map: [
        { core_concept: 'A', related_concepts: ['B'], analogy: '' },
      ] }) },
    ]);
    // B is not a core_concept anywhere, so no edge to B should be created
    expect(result.nodes).toHaveLength(1);
    expect(result.links).toHaveLength(0);
  });

  it('creates related_concept edges when target exists', () => {
    const result = buildGraphData([
      { id: 1, title: 'A', anatomy_json: JSON.stringify({ concept_map: [
        { core_concept: 'A', related_concepts: ['B'], analogy: '' },
        { core_concept: 'B', related_concepts: [], analogy: '' },
      ] }) },
    ]);
    expect(result.nodes).toHaveLength(2);
    const relatedLink = result.links.find((l) => l.source === 'A' && l.target === 'B');
    expect(relatedLink).toBeDefined();
  });

  it('assigns radius based on frequency', () => {
    const result = buildGraphData([
      { id: 1, title: 'A', anatomy_json: JSON.stringify({ concept_map: [{ core_concept: 'Rare', related_concepts: [], analogy: '' }] }) },
      { id: 2, title: 'B', anatomy_json: JSON.stringify({ concept_map: [{ core_concept: 'Rare', related_concepts: [], analogy: '' }] }) },
      { id: 3, title: 'C', anatomy_json: JSON.stringify({ concept_map: [{ core_concept: 'Rare', related_concepts: [], analogy: '' }] }) },
      { id: 4, title: 'D', anatomy_json: JSON.stringify({ concept_map: [{ core_concept: 'Rare', related_concepts: [], analogy: '' }] }) },
      { id: 5, title: 'E', anatomy_json: JSON.stringify({ concept_map: [{ core_concept: 'Rare', related_concepts: [], analogy: '' }] }) },
    ]);
    expect(result.nodes[0].radius).toBeGreaterThan(6);
  });

  it('trims whitespace from concept names', () => {
    const result = buildGraphData([
      { id: 1, title: 'A', anatomy_json: JSON.stringify({ concept_map: [{ core_concept: '  Spaces  ', related_concepts: [], analogy: '' }] }) },
    ]);
    expect(result.nodes[0].id).toBe('Spaces');
  });
});
