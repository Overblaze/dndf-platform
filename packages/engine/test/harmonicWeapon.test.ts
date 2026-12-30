// A Skald's or Virtuoso's harmonic weapon, chosen once, and the player's own damage modifier on any attack.
import { describe, expect, it } from 'vitest';
import { deriveSheet, HARMONIC_WEAPON, newCharacter, normalizeDoc, weaponFromItem, type AbilityScores, type CharacterDoc, type RulesVersion } from '../src';
import { loadRules } from './load';

const scores: AbilityScores = { str: 10, dex: 14, con: 12, int: 10, wis: 10, cha: 18 };

describe.each([['dndf-10', 'class.virtuoso'], ['dndf-8.8', 'class.skald']] as [RulesVersion, string][])('Harmonic weapon (%s %s)', (version, classId) => {
  const rules = loadRules(version);
  const rapier = { ...weaponFromItem(rules.get('item.rapier')!)!, id: 'rapier' };
  const great = { id: 'great', name: 'Drum-hammer', damage: '2d6', damageType: 'bludgeoning', category: 'martial' as const, twoHanded: true, heavy: true };
  const make = (level: number, chosen?: string, extra: Partial<CharacterDoc> = {}) => {
    const doc = newCharacter({ name: 'Brook', rulesVersion: version, classId, level, scores }, rules);
    return { ...doc, weapons: [rapier, great], choices: { ...doc.choices, ...(chosen ? { [HARMONIC_WEAPON]: [chosen] } : {}) }, ...extra };
  };
  const attacks = (doc: CharacterDoc) => Object.fromEntries(deriveSheet(doc, rules).attacks.map((a) => [a.id, a]));

  it('uses Charisma and proficiency, for that weapon only: prof 2 + Cha 4 → +6, 2d6 + 4', () => {
    const before = attacks(make(1));
    const after = attacks(make(1, 'great'));
    expect(after.great).toMatchObject({ damage: '2d6 + 4', ability: 'cha', harmonic: true });
    expect(after.great!.toHit.value).toBe(6);
    expect(after.great!.notes).not.toContain('Not proficient');
    expect(after.rapier).toEqual(before.rapier);
    expect(after.unarmed).toEqual(before.unarmed);
  });

  it('Empowering Melody is in its numbers and no other attack’s: +1 at 5th, +2 at 8th, +3 at 14th', () => {
    expect([1, 5, 8, 14].map((level) => attacks(make(level, 'rapier')).rapier!.damage)).toEqual(['1d8 + 4', '1d8 + 5', '1d8 + 6', '1d8 + 7']);
    expect(attacks(make(5, 'rapier')).rapier!.toHit.value).toBe(8); // Cha 4 + prof 3 + 1
    expect(attacks(make(14, 'rapier')).unarmed!.damageMod.value).toBe(0);
  });

  it('the old switch goes once a weapon is chosen, and one left on is not counted twice', () => {
    const on = (doc: CharacterDoc) => ({ ...doc, state: { ...doc.state, toggles: { harmonic_weapon: true } } });
    const has = (doc: CharacterDoc) => deriveSheet(doc, rules).toggles.some((t) => t.id === 'harmonic_weapon');
    expect(has(make(5))).toBe(true);
    expect(has(make(5, 'rapier'))).toBe(false);
    expect(attacks(on(make(5, 'rapier'))).rapier!.damage).toBe('1d8 + 5');
    expect(attacks(on(make(5, 'rapier'))).unarmed!.damageMod.value).toBe(0);
  });

  it('keeps the better ability, and an ability the player set themselves', () => {
    expect(attacks(make(1, 'rapier', { scores: { ...scores, dex: 20, cha: 12 } })).rapier!.ability).toBe('dex');
    expect(attacks(make(1, 'rapier', { weapons: [{ ...rapier, ability: 'str' }] })).rapier!.ability).toBe('str');
  });

  it('can be a made item, and a weapon no longer there is no choice at all', () => {
    const item = { id: 'lute', name: 'Lute-blade', qty: 1, equipped: true, custom: { kind: 'weapon' as const, weapon: { damage: '1d10', damageType: 'slashing', category: 'martial' as const, bonus: 1 } } };
    expect(attacks(make(5, 'item:lute', { inventory: [item] }))['item:lute']!.damage).toBe('1d10 + 6'); // Cha 4 + item 1 + melody 1
    const gone = deriveSheet(make(5, 'sold'), rules);
    expect(gone.harmonicWeapon!.id).toBeNull();
    expect(gone.toggles.some((t) => t.id === 'harmonic_weapon')).toBe(true);
  });

  it('survives being saved and read', () => {
    expect(normalizeDoc(JSON.parse(JSON.stringify(make(5, 'rapier'))))!.choices[HARMONIC_WEAPON]).toEqual(['rapier']);
  });
});

describe('The player’s own damage modifier', () => {
  const rules = loadRules('dndf-10');
  const doc = { ...newCharacter({ name: 'T', rulesVersion: 'dndf-10', classId: 'class.warrior', level: 3, scores: { ...scores, str: 16 } }, rules), weapons: [{ id: 'club', name: 'Club', damage: '1d4 + 1', damageType: 'bludgeoning', category: 'simple' as const }] };
  const club = (overrides: Record<string, number>) => deriveSheet({ ...doc, overrides }, rules).attacks[1]!;

  it('stands in for what is added to the dice, with the calculated one kept', () => {
    expect(club({}).damage).toBe('1d4 + 4'); // the weapon's own + 1, Str 3
    expect(club({ 'damage.club': 7 })).toMatchObject({ damage: '1d4 + 8', damageMod: { value: 7, calculated: 3, overridden: true } });
    expect(club({ 'damage.club': 7 }).toHit).toEqual(club({}).toHit);
    expect(club({ 'damage.club': -1 }).damage).toBe('1d4');
  });

  it('a character without Harmonic Weaponry has no harmonic weapon', () => {
    expect(deriveSheet({ ...doc, choices: { [HARMONIC_WEAPON]: ['club'] } }, rules)).toMatchObject({ harmonicWeapon: null });
    expect(deriveSheet({ ...doc, choices: { [HARMONIC_WEAPON]: ['club'] } }, rules).attacks[1]!.harmonic).toBe(false);
  });
});
