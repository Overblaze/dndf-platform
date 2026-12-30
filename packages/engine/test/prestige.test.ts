import { describe, expect, it } from 'vitest';
import { deriveSheet, longRest, newCharacter, normalizeDoc, prestigeHeld } from '../src';
import { loadRules } from './load';

describe('Pirate Prestige points', () => {
  const rules = loadRules('dndf-10');
  const base = newCharacter({ name: 'T', rulesVersion: 'dndf-10', classId: 'class.warrior', level: 7, scores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 } }, rules);
  const doc = { ...base, state: { ...base.state, trackers: { prestige: 3 } } };

  it('starts at none, holds what was given, and the maximum is half the level rounded up', () => {
    expect(deriveSheet(base, rules)).toMatchObject({ prestige: 0, prestigeMax: 4 });
    expect(deriveSheet(doc, rules).prestige).toBe(3);
  });

  it('is kept through a long rest and a save', () => {
    expect(longRest(doc, deriveSheet(doc, rules)).state.trackers.prestige).toBe(3);
    expect(normalizeDoc(JSON.parse(JSON.stringify(doc)))!.state.trackers.prestige).toBe(3);
  });

  it('reads a damaged count as none', () => {
    expect([undefined, 'x', NaN, -2].map((prestige) => prestigeHeld({ prestige }))).toEqual([0, 0, 0, 0]);
  });
});
