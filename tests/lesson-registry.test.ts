import { describe, expect, it } from 'vite-plus/test';
import { createLessonRegistry, findRegisteredLesson } from '@/lesson-registry';
import { createNetworkingLessonRegistry } from '@/lessons/networking/registry';
import type { Lesson } from '@/types';

function lesson(id: string): Lesson {
  return {
    id,
    title: id,
    subtitle: '',
    sources: ['Course material, p. 1'],
    steps: [{ title: 'Step', description: 'Description' }],
    render() {},
  };
}

describe('lesson registry', () => {
  it('derives track and teaching order from loaded lessons and retains capabilities', () => {
    const first = lesson('first');
    const second = lesson('second');
    const sceneCapability = { marker: 'map' };
    const registry = createLessonRegistry([first, second], 'amt', (item) =>
      item.id === 'first' ? { customCapability: sceneCapability } : {},
    );

    expect(registry.map(({ id, track, order }) => [id, track, order])).toEqual([
      ['first', 'amt', 0],
      ['second', 'amt', 1],
    ]);
    expect(registry[0]?.lesson).toBe(first);
    expect(registry[0]?.capabilities.customCapability).toBe(sceneCapability);
    expect(findRegisteredLesson(registry, 'second')?.lesson).toBe(second);
    expect(findRegisteredLesson(registry, 'missing')).toBeUndefined();
  });

  it('rejects duplicate lesson IDs within a track', () => {
    expect(() => createLessonRegistry([lesson('same'), lesson('same')], 'dn')).toThrow(
      'Cannot register duplicate dn lesson id "same".',
    );
  });

  it('supports a non-network track with no network capabilities', () => {
    const [entry] = createLessonRegistry([lesson('intro')], 'field-notes');
    expect(entry?.track).toBe('field-notes');
    expect(entry?.capabilities).toEqual({});
    // A capability shape with required fields cannot be requested without a resolver.
    // @ts-expect-error resolver is required when capabilities are specified
    createLessonRegistry<'field-notes', { required: true }>([lesson('intro')], 'field-notes');
  });

  it('attaches existing scenes and declared course scenario data by lesson ID', () => {
    const [entry] = createNetworkingLessonRegistry([lesson('vlans')], 'dn');
    expect(entry?.capabilities.map?.scenes.length).toBeGreaterThan(0);
    expect(entry?.capabilities.scenario?.kind).toBe('choice-group');
    expect(entry?.capabilities.guide).toBeUndefined();
  });
});
