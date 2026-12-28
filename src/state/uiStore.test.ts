import { beforeEach, describe, expect, it } from 'vitest';
import { useUiStore } from './uiStore';

const initial = useUiStore.getState();
const ui = () => useUiStore.getState();

describe('uiStore', () => {
  beforeEach(() => useUiStore.setState(initial, true));

  it('toggles one panel without touching the others', () => {
    ui().toggle('filters');
    expect(ui().open).toEqual({ filters: false, insights: true, timeline: true });
  });

  it('closes idempotently', () => {
    ui().close('insights');
    ui().close('insights');
    expect(ui().open.insights).toBe(false);
  });

  it('clears overlays when the screen narrows and restores them when it widens', () => {
    ui().setNarrow(true);
    expect(ui().open).toEqual({ filters: false, insights: false, timeline: true });
    ui().setNarrow(false);
    expect(ui().open).toEqual({ filters: true, insights: true, timeline: true });
  });

  it('never stacks two overlays on a narrow screen', () => {
    ui().setNarrow(true);
    ui().toggle('filters');
    ui().toggle('insights');
    expect(ui().open).toMatchObject({ filters: false, insights: true });
  });

  it('shows the whole map and resets the layout', () => {
    ui().toggle('timeline');
    ui().showMap();
    expect(ui().open).toEqual({ filters: false, insights: false, timeline: false });
    ui().reset();
    expect(ui().open).toEqual({ filters: true, insights: true, timeline: true });
  });

  it('highlights one processor at a time, and a second choice clears it', () => {
    ui().toggleIso(1);
    ui().toggleIso(2);
    expect(ui().iso).toBe(2);
    ui().toggleIso(2);
    expect(ui().iso).toBeNull();
  });
});
