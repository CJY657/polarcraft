// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { ObsidianGalaxyEngine } from './mindmapAndGraphViews.js';

const data = { questionCases: [], concepts: [], growthCandidates: [], knowledgeLinks: [] };

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

it('rests after settling and wakes for config, camera, resize and replay until destroyed', () => {
  vi.useFakeTimers();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  const graph = new ObsidianGalaxyEngine(document.createElement('div'), data, {});
  const draw = vi.spyOn(graph, '_draw');
  try {
    vi.advanceTimersByTime(4000);
    expect(draw).toHaveBeenCalled();
    draw.mockClear();
    vi.advanceTimersByTime(2000);
    expect(draw).not.toHaveBeenCalled();

    graph.updateConfig({ searchQuery: '光' });
    graph.updateConfig({ showArrows: true });
    vi.advanceTimersByTime(100);
    expect(draw).toHaveBeenCalledTimes(1);
    graph.zoomBy(1.18);
    vi.advanceTimersByTime(500);
    expect(draw.mock.calls.length).toBeGreaterThan(2);
    draw.mockClear();
    graph._resize();
    vi.advanceTimersByTime(100);
    expect(draw).toHaveBeenCalledTimes(1);
    graph.replayAnimation();
    vi.advanceTimersByTime(100);
    expect(draw.mock.calls.length).toBeGreaterThan(2);
  } finally {
    graph.destroy();
  }
  draw.mockClear();
  graph.fitToScreen();
  vi.advanceTimersByTime(100);
  expect(draw).not.toHaveBeenCalled();
});
