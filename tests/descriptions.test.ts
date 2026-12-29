import { describe, expect, it } from 'vite-plus/test';
import { describeSignal, describeStation } from '../src/maps/descriptions';
import { maps } from '../src/maps/registry';
import type { Scene, Station } from '../src/maps/scene';

const MAX_LENGTH = 120;

function stationKey(station: Station) {
  return [station.id, station.kind, station.name, station.note].join('|');
}

function stationsIn(scene: Scene) {
  return [...scene.nodes, ...(scene.portrait ?? [])];
}

function allStations() {
  const stations = new Map<string, Station>();
  for (const scenes of Object.values(maps)) {
    for (const scene of scenes) {
      for (const station of stationsIn(scene)) stations.set(stationKey(station), station);
    }
  }
  return [...stations.values()];
}

function allSignals() {
  const labels = new Set<string>();
  for (const scenes of Object.values(maps)) {
    for (const scene of scenes) {
      for (const hop of scene.beats.flat()) labels.add(hop.label);
    }
  }
  return [...labels];
}

function expectDescription(text: string, subject: string) {
  expect(typeof text, subject).toBe('string');
  const trimmed = text.trim();
  expect(trimmed.length, subject).toBeGreaterThan(0);
  expect(trimmed.length, subject).toBeLessThanOrEqual(MAX_LENGTH);
  expect(trimmed, subject).not.toContain('\n');
  expect(trimmed.endsWith('.'), subject).toBe(true);
}

describe('Map hover descriptions', () => {
  for (const [mapId, scenes] of Object.entries(maps)) {
    it(`covers every station and signal in ${mapId}`, () => {
      const stations = new Map<string, Station>();
      const signals = new Set<string>();
      for (const scene of scenes) {
        for (const station of stationsIn(scene)) stations.set(stationKey(station), station);
        for (const hop of scene.beats.flat()) signals.add(hop.label);
      }
      expect(stations.size, `${mapId} stations`).toBeGreaterThan(0);
      expect(signals.size, `${mapId} signals`).toBeGreaterThan(0);

      for (const station of stations.values()) {
        const text = describeStation(station).trim();
        const subject = `${mapId} station ${station.name}${station.note ? ` (${station.note})` : ''}`;
        expectDescription(text, subject);
        expect(text, subject).not.toBe(station.name);
        expect(text, subject).not.toBe(`${station.name}.`);
        if (station.note) {
          expect(text, subject).not.toBe(station.note);
          expect(text, subject).not.toBe(`${station.note}.`);
        }
      }

      for (const label of signals) {
        const text = describeSignal(label).trim();
        const subject = `${mapId} signal ${JSON.stringify(label)}`;
        expectDescription(text, subject);
        expect(text, subject).not.toBe(label);
        expect(text, subject).not.toBe(`${label}.`);
      }
    });
  }

  it('explains every distinct station across all map layouts and signals', () => {
    const stations = allStations();
    const signals = allSignals();
    expect(stations.length).toBeGreaterThan(0);
    expect(signals.length).toBeGreaterThan(0);
    for (const station of stations) {
      expectDescription(
        describeStation(station),
        `station ${station.name}${station.note ? ` (${station.note})` : ''}`,
      );
    }
    for (const label of signals) {
      expectDescription(describeSignal(label), `signal ${JSON.stringify(label)}`);
    }
  });

  it('describes a station by its role in context, not just its name', () => {
    const stations = allStations();
    const root = stations.find((station) => station.name === 'S1' && station.note === 'Root');
    const server = stations.find((station) => station.name === 'S1' && station.note === 'Server');
    expect(root, 'S1 root station').toBeDefined();
    expect(server, 'S1 server station').toBeDefined();
    const rootText = describeStation(root!);
    const serverText = describeStation(server!);
    expect(rootText).not.toBe(serverText);
    expect(describeStation({ ...root!, x: 999, y: 999 })).toBe(rootText);
  });

  it('gives distinct explanations to different protocol signals', () => {
    const labels = [
      'Um',
      'Abis',
      'BPDU',
      'Frame',
      'RAND',
      'SRES',
      'OFDMA',
      'SC-FDMA',
      'X2',
      'DLCI',
      'Tunnel',
    ];
    const texts = labels.map((label) => describeSignal(label));
    texts.forEach((text, i) => expectDescription(text, `signal ${labels[i]}`));
    expect(new Set(texts).size).toBe(labels.length);
  });

  it('keeps descriptions short and mostly under 90 characters', () => {
    const descriptions = [
      ...allStations().map((station) => describeStation(station).trim()),
      ...allSignals().map((label) => describeSignal(label).trim()),
    ];
    for (const text of descriptions) expect(text.length).toBeLessThanOrEqual(MAX_LENGTH);
    const concise = descriptions.filter((text) => text.length <= 90).length;
    expect(concise / descriptions.length).toBeGreaterThanOrEqual(0.8);
  });
});
