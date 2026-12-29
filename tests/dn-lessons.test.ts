import { describe, expect, it } from 'vite-plus/test';
import { lessons as raw } from '@/lessons/networking/dn/index.js';
import { inspectDiagram } from '../src/maps/components/diagram';
import { describeSignal, describeStation } from '../src/maps/descriptions';
import { maps } from '../src/maps/registry';
import { normalizeLessons } from '../src/util';

const NEW_LESSONS = [
  ['vlans', 'IIN3502_02_Scaling_VLANs.pdf'],
  ['etherchannel', 'IIN3502_04_Link_Aggregation_FHRP.pdf'],
  ['hsrp', 'IIN3502_04_Link_Aggregation_FHRP.pdf'],
  ['routing', 'IIN3502_05_Dynamic_Routing.pdf'],
  ['acl', 'IIN3502_09_ACL.pdf'],
  ['qos', 'IIN3502_11_QoS.pdf'],
  ['lan', 'IIN3502_01_LAN_Design.pdf'],
  ['evolution', 'IIN3502_12_Network_Evolution.pdf'],
] as const;

const OLD_IDS = ['dn-stp', 'stp-variants', 'vtp', 'vtp-variants', 'wan'];
const STATIC = { playing: false, speed: 1, reducedMotion: true, duration: 8000 };
const { lessons, skipped } = normalizeLessons(raw, 'dn');
const byId = new Map(lessons.map((lesson) => [lesson.id, lesson]));

describe('DN lessons integration', () => {
  it('keeps the burst identical while changing the service order', () => {
    const labels = (i: number) => maps.qos![i]!.beats.flat().map((hop) => hop.label);
    const burst = ['Data 1', 'Data 2', 'Voice packet'];
    expect(labels(0)).toEqual(burst);
    expect(labels(2)).toEqual(burst);
    expect(labels(1)).toEqual([...burst, ...burst]);
    expect(labels(3)).toEqual([...burst, 'Voice packet', 'Data 1', 'Data 2']);
  });

  it('stops at the first matching ACL rule, with no route lookup after a deny', () => {
    const path = (i: number) => maps.acl![i]!.beats.flat().map((hop) => hop.to);
    expect(path(1).slice(-2)).toEqual(['r80', 'route']);
    expect(path(2).slice(-3)).toEqual(['r80', 'r443', 'route']);
    expect(path(3).slice(-3)).toEqual(['r80', 'r443', 'deny']);
    expect(path(3)).not.toContain('route');
  });

  it('shows the DTP result and only uses the router for the inter-VLAN path', () => {
    const steps = maps.vlans!;
    expect(steps.slice(1, 5).map((scene) => scene.readout)).toEqual([
      'DTP · Access',
      'DTP · Trunk',
      'DTP · Trunk',
      'DTP · Trunk',
    ]);
    expect(steps[5]!.beats.flat().map((hop) => hop.to)).toEqual(['swA', 'swB', 'pcB']);
    expect(steps[6]!.beats.flat().map((hop) => hop.to)).toEqual(['swA', 'router', 'swA', 'pcC']);
  });

  it('normalizes 13 unique lessons including the existing five', () => {
    expect(skipped).toBe(0);
    expect(lessons).toHaveLength(13);
    expect(new Set(lessons.map((lesson) => lesson.id)).size).toBe(13);
    for (const id of OLD_IDS) expect(byId.has(id), id).toBe(true);
  });

  for (const [id, pdf] of NEW_LESSONS) {
    it(`${id}: sources, actions, refs, beats and static DIAGRAM`, () => {
      const lesson = byId.get(id)!;
      expect(lesson, id).toBeDefined();
      expect(
        lesson.sources.some((source) => source.toLowerCase().includes(pdf.toLowerCase())),
        `${id} sources ${pdf}`,
      ).toBe(true);
      expect(lesson.steps.length, `${id} steps`).toBeGreaterThan(0);
      for (const [index, step] of lesson.steps.entries()) {
        expect(step.action?.trim(), `${id}/${index} action`).toBeTruthy();
        expect(step.ref, `${id}/${index} ref`).toMatch(/\b(?:p{1,2}\.|pages?)\s*\d/i);
      }
      const scenes = maps[id]!;
      expect(scenes, `${id} maps`).toHaveLength(lesson.steps.length);
      for (const [index, scene] of scenes.entries()) {
        const where = `${id}/${index}`;
        expect(scene.beats.length, `${where} beats`).toBeGreaterThan(0);
        expect(
          scene.beats.every((beat) => beat.length > 0),
          `${where} empty beat`,
        ).toBe(true);
        const host = document.createElement('div');
        document.body.append(host);
        let cleanup: (() => void) | undefined;
        let dispose: (() => void) | undefined;
        try {
          const rendered = lesson.render(host, index, STATIC);
          expect(typeof rendered, `${where} cleanup`).toBe('function');
          if (typeof rendered === 'function') cleanup = rendered;
          expect(
            host.querySelectorAll('[data-traveller]').length,
            `${where} traveller`,
          ).toBeGreaterThan(0);
          const groups = Array.from(
            host.querySelectorAll<SVGGElement>('g[data-station], g[data-signal]'),
          );
          expect(groups.length, `${where} annotated groups`).toBeGreaterThan(0);
          dispose = inspectDiagram(host, scene);
          for (const group of groups) {
            expect(group.getAttribute('data-inspect'), `${where} inspect`).toBe('network-diagram');
            const stationId = group.dataset.station;
            if (stationId) {
              const station = scene.nodes.find((node) => node.id === stationId);
              expect(station, `${where} station ${stationId}`).toBeDefined();
              if (!station) continue;
              expect(group.getAttribute('data-title')).toBe(
                station.note ? `${station.name}: ${station.note}` : station.name,
              );
              expect(group.getAttribute('data-description')).toBe(describeStation(station));
            } else {
              const signal = group.dataset.signal ?? '';
              expect(group.getAttribute('data-title')).toBe(signal);
              expect(group.getAttribute('data-description')).toBe(describeSignal(signal));
            }
            expect(group.getAttribute('data-description')?.trim()).toBeTruthy();
          }
          dispose();
          expect(host.querySelectorAll('[data-inspect]'), `${where} cleanup`).toHaveLength(0);
          expect(document.querySelectorAll('.network-tip')).toHaveLength(0);
        } finally {
          dispose?.();
          cleanup?.();
          host.remove();
        }
      }
    });
  }
});
