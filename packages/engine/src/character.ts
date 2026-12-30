// The saved character document (the `doc` column of the characters table).
import { cleanBeast } from './beast';
import type { FruitInfusion } from './infusion';
import type { ScoreOrigin } from './abilityScores';
import { cleanBounty, type BountyRecord } from './bounty';
import type { CustomClass } from './customClass';
import { cleanDefenses, type OwnDefenses } from './conditions';
import { cleanCustomItem, type InventoryItem } from './inventory';
import { cleanSpellDetails, type KnownSpell } from './spells';
import type { PuristPick, SurgePick, SurgeRecord } from './surges';
import { ABILITIES, type Ability, type AbilityScores, type RulesVersion } from './types';

export interface WeaponDef {
  id: string;
  name: string;
  /** Damage dice, e.g. "1d6". */
  damage: string;
  damageType: string;
  category: 'simple' | 'martial' | 'improvised';
  ranged?: boolean;
  finesse?: boolean;
  twoHanded?: boolean;
  heavy?: boolean;
  /** Use this ability for attack and damage, whatever the weapon would normally use (Harmonic Weaponry, Hell's Duelist). */
  ability?: Ability;
  /** Item bonus to attack and damage. */
  bonus?: number;
  /** Set to force proficiency on or off; otherwise it comes from the class. */
  proficient?: boolean;
}

export interface ArmorDef {
  name: string;
  /** Armor formula: base + Dex modifier, limited to dexCap when set (0 for heavy armor). */
  base: number;
  dexCap?: number | null;
  /** Set to force proficiency on or off; otherwise it comes from the classes, subclasses and feats. */
  proficient?: boolean;
  /** Whether it gives disadvantage on Stealth checks. Unset: as the armory says for armor of this name. */
  stealthDisadvantage?: boolean;
}

export const CUSTOM_BONUS_TYPES = ['ac', 'speed', 'initiative', 'hp', 'attack', 'damage'] as const;
export type CustomBonusType = (typeof CUSTOM_BONUS_TYPES)[number];

export interface CustomFeature {
  id: string;
  name: string;
  /** The player's own words; shown where book text would be. */
  text: string;
  /** Where it comes from, in the player's words ("DM boon, session 12"). */
  origin?: string;
  action?: 'action' | 'bonus' | 'reaction';
  uses?: { max: number; recharge: 'short' | 'long' };
  rolls?: { label: string; dice: string; kind: 'damage' | 'heal' | 'tempHp' | 'other' }[];
  /** Numbers it adds to the sheet. */
  bonuses?: { type: CustomBonusType; value: number }[];
  /** A standing line for "In effect" (a resistance, an advantage). */
  note?: string;
  /** True when the bonuses and note only count while a switch on the sheet is on. */
  switched?: boolean;
  /** Ability scores it changes: set to a number (if the score is lower), or raised by one. */
  abilities?: { ability: Ability; set?: number; bonus?: number }[];
  /** A bonus to saving throws: to one ability's, or with no ability named, to all of them. */
  saves?: { ability?: Ability; value: number }[];
  /** A bonus to skill checks: to one skill's, or with no skill named, to all of them. */
  skills?: { skill?: string; value: number }[];
  /** Advantage or disadvantage it gives on a kind of d20 roll: one skill or every skill, one ability's saves or checks or all of them, attack rolls, initiative. */
  edges?: RollEdgeDef[];
  /** Proficiencies it grants: a skill (or expertise in it), a saving throw, a kind of armor, a group of weapons, a tool. */
  grants?: ProficiencyGrant[];
  /** Damage it gives resistance, immunity or vulnerability to, and conditions it makes its bearer immune to. */
  defenses?: OwnDefenses;
}

export const EDGE_TARGETS = ['skill', 'save', 'check', 'attack', 'initiative'] as const;
export type EdgeTarget = (typeof EDGE_TARGETS)[number];
export interface RollEdgeDef { mode: 'advantage' | 'disadvantage'; on: EdgeTarget; skill?: string; ability?: Ability }
export const GRANT_KINDS = ['skill', 'expertise', 'save', 'armor', 'weapon', 'tool'] as const;
export type GrantKind = (typeof GRANT_KINDS)[number];
/** `id` is a skill id, an ability, "light" / "medium" / "heavy" / "shields", "simple" / "martial", or a tool's name. */
export interface ProficiencyGrant { kind: GrantKind; id: string }

export interface BorrowedFeature {
  /** The rules entry it comes from (a class, subclass or option list) and the feature's name there. */
  entry: string;
  name: string;
}

export interface CharacterClass {
  id: string;
  level: number;
  subclass?: string;
  /** Hit points rolled at each level after the first; missing levels use the average. */
  hpRolls?: (number | null)[];
}

export interface CharacterState {
  hp: number;
  tempHp: number;
  hitDiceSpent: number;
  /** Uses spent, by resource id. */
  spent: Record<string, number>;
  toggles: Record<string, boolean>;
  trackers: Record<string, number>;
  /** Uses since the last rest, by counter id (Undying Frenzy). */
  counters: Record<string, number>;
  conditions: string[];
  exhaustion: number;
  deathSaves: { successes: number; failures: number };
  dreamPointsSpent: number;
}

/** How the player has dressed up their sheet. Purely cosmetic. */
export interface SheetAppearance {
  /** A built-in background, or `ref` pointing at a picture the player uploaded. */
  background?: { kind: 'preset'; id: string } | { kind: 'image'; ref: string };
  /** How solid the cards are over the background, 50–100 (percent). */
  cardOpacity?: number;
  /** Box color as #rrggbb. Text, borders and tiles are worked out from it. Unset = the theme's parchment. */
  cardColor?: string;
}

/**
 * The key in `CharacterDoc.choices` for a Skald's or Virtuoso's harmonic weapon: one weapon id ("item:<id>" for a made
 * item). Kept there, not in a field of its own, because an older copy of the bot or the site drops fields it doesn't know.
 */
export const HARMONIC_WEAPON = 'harmonicWeapon';

export interface CharacterDoc {
  schema: 1;
  name: string;
  rulesVersion: RulesVersion;
  /** `id` / `subraceId` point at rules entries when the race was picked from the book; name and speed can be typed by hand. */
  race: { id?: string; subraceId?: string; name: string; speed: number; /** Extra "counts as one size larger" steps, for carrying. */ sizeSteps?: number };
  background?: { id: string };
  /** Every crew role the character holds; a character can hold more than one (shipwright and helmsman). */
  crewRoles?: { id: string }[];
  /** How a single crew role was saved before `crewRoles`; still read, never written. */
  crewRole?: { id: string };
  /** Feat entry ids. */
  feats?: string[];
  /** Languages the player has added. The world's one universal language, and any a feat or Haki gives, are on the sheet without it. */
  languages?: string[];
  classes: CharacterClass[];
  scores: AbilityScores;
  /** How the starting scores were set (array, point buy, rolls), so the builder can show it again. `scores` is always what counts. */
  scoreOrigin?: ScoreOrigin;
  skills: string[];
  expertise: string[];
  extraSaves?: Ability[];
  /** Set once the player has seen that the sheet adds racial and feat ability increases itself; before that they were typed in. */
  abilityIncreasesChecked?: boolean;
  /** Picks made from option groups, by choice id (furyFeatures → option ids). `HARMONIC_WEAPON` holds the id of the harmonic weapon. */
  choices: Record<string, string[]>;
  armor: ArmorDef | null;
  shield: boolean;
  weapons: WeaponDef[];
  /** What the character carries or owns, besides the armor worn and weapons above. */
  inventory?: InventoryItem[];
  /** Berries (฿) in hand. */
  money?: number;
  /** The price on the character's head: what it is worked out from, and the poster last issued. */
  bounty?: BountyRecord;
  /** Spells (powers, tactics, creations) the character knows. */
  spells?: KnownSpell[];
  willpower: { strengthenSelf: number; variantAdvancements?: number | null };
  /** Every Haki feature and Standard Advancement unlocked by a Spirit Surge, oldest first. */
  surges?: SurgeRecord[];
  /** Whether the DM (or the d20) says this character can awaken the Color of the Supreme King. */
  qualitiesOfAKing?: boolean;
  /** Devil Fruits the character has infused into a weapon instead of eating (a Devilforged). Each names its grant, never the fruit. */
  infusions?: FruitInfusion[];
  /** Haki Purist improvements, in the order they were taken. */
  hakiPurist?: PuristPick[];
  /** Classes the player wrote for this character. A class in `classes` with id `class.custom.<id>` is one of these. */
  customClasses?: CustomClass[];
  /** Class, subclass and option features taken off this character, by feature key ("class.warrior/second_wind"). */
  removedFeatures?: string[];
  /** Features the player wrote: a boon from the DM, a house rule, something from a book the app does not hold. */
  customFeatures?: CustomFeature[];
  /** Features taken from anywhere in the rules data, outside the character's own classes. They bring their own uses. */
  borrowedFeatures?: BorrowedFeature[];
  /** The player's own numbers, by stat key. The calculated value stays available. */
  overrides: Record<string, number>;
  /** Resistances, immunities and vulnerabilities the player has written down themselves (a boon, a curse, a ruling). */
  defenses?: OwnDefenses;
  state: CharacterState;
  notes: string;
  appearance?: SheetAppearance;
}

/** Table rulings a DM can change per campaign (CLAUDE.md, "Table rulings already decided"). */
export interface CampaignSettings {
  /** Show the Haki attack bonus, 2 + ceil(Willpower / 2). */
  hakiAttackRuling: boolean;
  /** Hit dice returned by a long rest. */
  longRestHitDice: 'all' | 'half';
  /** Optional rules a campaign's DM switches on. A character only has them in a campaign where they are on. */
  specialReactions: boolean;
  hakiPurist: boolean;
  dreamPoints: boolean;
  abandonDreams: boolean;
  healingSurge: boolean;
  /** A ship rule: her crew bonding with her over voyages until she has a soul. */
  shipSoul: boolean;
}

export type OptionalRule = 'specialReactions' | 'hakiPurist' | 'dreamPoints' | 'abandonDreams' | 'healingSurge';

/** The optional rules, with the rules entry (and the part of it) each is printed in. */
export const OPTIONAL_RULES: { id: OptionalRule; name: string; rule: string; section?: string; gives: string }[] = [
  { id: 'specialReactions', name: 'Special Reactions', rule: 'rule.special_reactions', gives: 'Deflect Projectile, Parry Blow and the other reactions every character can use' },
  { id: 'hakiPurist', name: 'Haki Purist', rule: 'rule.haki_purist', gives: 'a Haki improvement at levels 4, 10 and 16 for characters without a Devil Fruit' },
  { id: 'dreamPoints', name: 'Dream Points', rule: 'rule.universal_features', section: 'Dream Points', gives: 'a pool of points that add 1d6 to a roll or turn a failed death save' },
  { id: 'abandonDreams', name: 'I Won’t Abandon My Dreams', rule: 'rule.universal_features', section: 'I Won’t Abandon My Dreams', gives: 'on dying, a d20 roll of 12 or more leaves the character at 1 hit point instead' },
  { id: 'healingSurge', name: 'Healing Surge', rule: 'rule.universal_features', section: 'Healing Surge', gives: 'spending hit dice to heal as an action, once per rest' },
];

export type ShipOptionalRule = 'shipSoul';

/** The optional rules for a campaign's ships, switched like the characters' ones. */
export const SHIP_OPTIONAL_RULES: { id: ShipOptionalRule; name: string; rule: string; section?: string; gives: string }[] = [
  { id: 'shipSoul', name: 'Ship’s Soul', rule: 'rule.ships_ship_stat_blocks', section: 'Sentience', gives: 'a Charisma check by the crew at the end of each voyage; after 3 successes the ship develops a soul and becomes sentient' },
];

/**
 * Every rule on: what the engine works with when it is not told otherwise (its own tests, a summary line).
 * A character on the site or in the bot never gets this by default: see `campaignSettings`.
 */
export const DEFAULT_SETTINGS: CampaignSettings = { hakiAttackRuling: true, longRestHitDice: 'all', specialReactions: true, hakiPurist: true, dreamPoints: true, abandonDreams: true, healingSurge: true, shipSoul: true };

/**
 * A campaign's settings as its DM has left them. The optional rules are off until switched on.
 * With nothing handed in (a character in no campaign) they are all off: there is no DM to have switched them on.
 */
export function campaignSettings(raw?: unknown): CampaignSettings {
  const saved: Record<string, unknown> = raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  return {
    hakiAttackRuling: saved.hakiAttackRuling !== false,
    longRestHitDice: saved.longRestHitDice === 'half' ? 'half' : 'all',
    specialReactions: saved.specialReactions === true,
    hakiPurist: saved.hakiPurist === true,
    dreamPoints: saved.dreamPoints === true,
    abandonDreams: saved.abandonDreams === true,
    healingSurge: saved.healingSurge === true,
    shipSoul: saved.shipSoul === true,
  };
}

/** A character in no campaign. */
export const NO_CAMPAIGN_SETTINGS: CampaignSettings = campaignSettings();

export function freshState(maxHp: number): CharacterState {
  return {
    hp: maxHp,
    tempHp: 0,
    hitDiceSpent: 0,
    spent: {},
    toggles: {},
    trackers: {},
    counters: {},
    conditions: [],
    exhaustion: 0,
    deathSaves: { successes: 0, failures: 0 },
    dreamPointsSpent: 0,
  };
}

export const CONDITIONS = [
  'Blinded', 'Charmed', 'Deafened', 'Frightened', 'Grappled', 'Incapacitated', 'Invisible', 'Paralyzed',
  'Petrified', 'Poisoned', 'Prone', 'Restrained', 'Stunned', 'Unconscious',
] as const;

export const SKILLS: { id: string; name: string; ability: Ability }[] = [
  { id: 'acrobatics', name: 'Acrobatics', ability: 'dex' },
  { id: 'animal_handling', name: 'Animal Handling', ability: 'wis' },
  { id: 'arcana', name: 'Arcana', ability: 'int' },
  { id: 'athletics', name: 'Athletics', ability: 'str' },
  { id: 'deception', name: 'Deception', ability: 'cha' },
  { id: 'history', name: 'History', ability: 'int' },
  { id: 'insight', name: 'Insight', ability: 'wis' },
  { id: 'intimidation', name: 'Intimidation', ability: 'cha' },
  { id: 'investigation', name: 'Investigation', ability: 'int' },
  { id: 'medicine', name: 'Medicine', ability: 'wis' },
  { id: 'nature', name: 'Nature', ability: 'int' },
  { id: 'perception', name: 'Perception', ability: 'wis' },
  { id: 'performance', name: 'Performance', ability: 'cha' },
  { id: 'persuasion', name: 'Persuasion', ability: 'cha' },
  { id: 'religion', name: 'Religion', ability: 'int' },
  { id: 'sleight_of_hand', name: 'Sleight of Hand', ability: 'dex' },
  { id: 'stealth', name: 'Stealth', ability: 'dex' },
  { id: 'survival', name: 'Survival', ability: 'wis' },
];

/** Fills in anything missing from a saved document, so older saves keep opening. Returns null if it isn't one. */
/** A value written out with its fields in a fixed order and nothing undefined, so two copies can be compared. */
function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map((v) => canonical(v === undefined ? null : v)).join(',')}]`;
  if (value && typeof value === 'object') {
    const fields = Object.entries(value as Record<string, unknown>).filter(([, v]) => v !== undefined).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    return `{${fields.map(([k, v]) => `${JSON.stringify(k)}:${canonical(v)}`).join(',')}}`;
  }
  return JSON.stringify(value) ?? 'null';
}

/**
 * Whether two copies of a character hold the same thing. A database returns a document with its
 * fields in its own order, so comparing the text of two copies would call identical ones different.
 */
export function sameDoc(a: unknown, b: unknown): boolean {
  return canonical(a) === canonical(b);
}

/** The character's crew roles, each once, whichever way they were saved. */
export function crewRolesOf(doc: Pick<CharacterDoc, 'crewRoles' | 'crewRole'>): { id: string }[] {
  const ids = [...(doc.crewRoles ?? []), ...(doc.crewRole ? [doc.crewRole] : [])].map((r) => r?.id).filter((id): id is string => typeof id === 'string' && id.length > 0);
  return [...new Set(ids)].map((id) => ({ id }));
}

/** Ability scores as whole numbers. A score that is missing or not a number becomes 10, so it can never turn every total into "not a number". */
function cleanScores(scores: Partial<Record<Ability, unknown>>): Record<Ability, number> {
  const clean = (value: unknown) => (typeof value === 'number' && Number.isFinite(value) ? Math.round(value) : 10);
  return { str: clean(scores.str), dex: clean(scores.dex), con: clean(scores.con), int: clean(scores.int), wis: clean(scores.wis), cha: clean(scores.cha) };
}

/** Each record with an id of its own: a missing one is made up, and a second use of one is renamed. Everything on the sheet is told apart by these. */
function uniqueIds<T extends { id?: unknown }>(list: T[], prefix: string): (T & { id: string })[] {
  const seen = new Set<string>();
  return list.map((item, i) => {
    let id = typeof item.id === 'string' && item.id ? item.id : `${prefix}-${i + 1}`;
    for (let n = 2; seen.has(id); n++) id = `${typeof item.id === 'string' && item.id ? item.id : prefix}-${i + 1}-${n}`;
    seen.add(id);
    return { ...item, id };
  });
}

/** What was chosen for a Spirit Surge advancement, keeping only the parts that are what they should be. */
function cleanPick(raw: unknown): SurgePick | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const p = raw as Record<string, unknown>;
  const pick: SurgePick = {};
  if (typeof p.ability === 'string' && (ABILITIES as readonly string[]).includes(p.ability)) pick.ability = p.ability as Ability;
  if (p.willpower === true) pick.willpower = true;
  if (typeof p.skill === 'string' && p.skill) pick.skill = p.skill;
  const prof = p.proficiency as { kind?: unknown; id?: unknown } | null | undefined;
  if (prof && typeof prof === 'object' && (prof.kind === 'armor' || prof.kind === 'weapon') && typeof prof.id === 'string' && prof.id) pick.proficiency = { kind: prof.kind, id: prof.id };
  if (typeof p.resource === 'string' && p.resource) pick.resource = p.resource;
  if (typeof p.note === 'string' && p.note) pick.note = p.note;
  return Object.keys(pick).length ? pick : undefined;
}

export function normalizeDoc(raw: unknown): CharacterDoc | null {
  if (!raw || typeof raw !== 'object') return null;
  const doc = raw as Partial<CharacterDoc>;
  if (doc.schema !== 1 || !Array.isArray(doc.classes) || !doc.scores || typeof doc.scores !== 'object') return null;
  // A save can be older than the app, edited by hand, or damaged. Everything read from it is checked
  // for its shape here, once, so nothing later has to wonder whether a list is a list.
  const isObject = (value: unknown): value is Record<string, unknown> => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
  const strings = (value: unknown): string[] => (Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : []);
  const objects = <T>(value: unknown): T[] | undefined => (Array.isArray(value) ? (value.filter(isObject) as T[]) : undefined);
  const whole = (value: unknown, fallback: number) => (typeof value === 'number' && Number.isFinite(value) ? Math.round(value) : fallback);
  const race: Record<string, unknown> = isObject(doc.race) ? doc.race : {};
  const state = isObject(doc.state) ? (doc.state as Partial<CharacterState>) : {};
  const fresh = freshState(0);
  return {
    schema: 1,
    name: typeof doc.name === 'string' ? doc.name : 'Unnamed',
    rulesVersion: doc.rulesVersion === 'dndf-8.8' ? 'dndf-8.8' : 'dndf-10',
    race: {
      ...(race as Partial<CharacterDoc['race']>),
      name: typeof race.name === 'string' ? race.name : 'Human (Standard)',
      speed: whole(race.speed, 30),
    },
    background: isObject(doc.background) && typeof doc.background.id === 'string' ? doc.background : undefined,
    crewRoles: crewRolesOf({ crewRoles: objects(doc.crewRoles), crewRole: isObject(doc.crewRole) ? doc.crewRole : undefined }),
    feats: Array.isArray(doc.feats) ? strings(doc.feats) : undefined,
    languages: Array.isArray(doc.languages) ? [...new Set(strings(doc.languages).map((l) => l.trim().slice(0, 60)).filter(Boolean))].slice(0, 40) : undefined,
    classes: (objects<CharacterClass>(doc.classes) ?? []).filter((c) => typeof c.id === 'string').map((c) => ({ ...c, level: Math.max(0, whole(c.level, 1)) })),
    scores: cleanScores(doc.scores),
    scoreOrigin: isObject(doc.scoreOrigin) ? doc.scoreOrigin : undefined,
    customClasses: objects(doc.customClasses),
    removedFeatures: Array.isArray(doc.removedFeatures) ? strings(doc.removedFeatures) : undefined,
    customFeatures: objects(doc.customFeatures),
    borrowedFeatures: objects(doc.borrowedFeatures),
    skills: strings(doc.skills),
    expertise: strings(doc.expertise),
    extraSaves: Array.isArray(doc.extraSaves) ? (strings(doc.extraSaves) as Ability[]) : undefined,
    abilityIncreasesChecked: doc.abilityIncreasesChecked === true ? true : undefined,
    choices: isObject(doc.choices) ? Object.fromEntries(Object.entries(doc.choices).map(([id, picks]) => [id, strings(picks)])) : {},
    armor: isObject(doc.armor) && typeof doc.armor.base === 'number' ? doc.armor : null,
    shield: doc.shield === true,
    weapons: (objects<WeaponDef>(doc.weapons) ?? []).map((w, i) => ({ ...w, id: typeof w.id === 'string' ? w.id : `weapon-${i}`, name: typeof w.name === 'string' ? w.name : 'Weapon', damage: typeof w.damage === 'string' ? w.damage : '', damageType: typeof w.damageType === 'string' ? w.damageType : '' })),
    inventory: !Array.isArray(doc.inventory) ? undefined : uniqueIds(objects<InventoryItem>(doc.inventory) ?? [], 'item').map((item) => ({
      ...item,
      name: typeof item.name === 'string' ? item.name : 'Item',
      qty: Math.max(0, whole(item.qty, 1)),
      weight: typeof item.weight === 'number' && Number.isFinite(item.weight) && item.weight >= 0 ? item.weight : undefined,
      custom: cleanCustomItem(item.custom),
      equipped: item.equipped === true ? true : undefined,
      attuned: item.attuned === true ? true : undefined,
    })),
    spells: !Array.isArray(doc.spells) ? undefined : uniqueIds((objects<KnownSpell>(doc.spells) ?? []).filter((spell) => typeof spell.name === 'string' && spell.name.trim()), 'spell').map((spell) => ({
      ...spell,
      level: Math.min(9, Math.max(0, whole(spell.level, 0))),
      own: spell.own === undefined ? undefined : cleanSpellDetails(spell.own),
      cls: typeof spell.cls === 'string' && spell.cls ? spell.cls : undefined,
    })),
    bounty: cleanBounty(doc.bounty),
    money: typeof doc.money === 'number' && Number.isFinite(doc.money) ? Math.round(doc.money) : undefined,
    willpower: isObject(doc.willpower)
      ? { ...doc.willpower, strengthenSelf: Math.max(0, whole(doc.willpower.strengthenSelf, 0)), variantAdvancements: typeof doc.willpower.variantAdvancements === 'number' && Number.isFinite(doc.willpower.variantAdvancements) ? Math.max(0, Math.round(doc.willpower.variantAdvancements)) : doc.willpower.variantAdvancements === null ? null : undefined }
      : { strengthenSelf: 0 },
    surges: !Array.isArray(doc.surges) ? undefined : uniqueIds((objects<SurgeRecord>(doc.surges) ?? []).filter((r) => typeof r.entry === 'string'), 'surge').map((r) => ({ ...r, pick: cleanPick(r.pick) })),
    qualitiesOfAKing: doc.qualitiesOfAKing === true ? true : undefined,
    infusions: Array.isArray(doc.infusions)
      ? doc.infusions.flatMap((raw: unknown): FruitInfusion[] => {
        const i = raw as Record<string, unknown> | null;
        const word = (value: unknown, max: number) => (typeof value === 'string' && value.trim() ? value.trim().slice(0, max) : undefined);
        return i && typeof i === 'object' && typeof i.grant === 'string' && /^[\w-]{1,64}$/.test(i.grant)
          ? [{ grant: i.grant, ...(word(i.weaponId, 80) ? { weaponId: word(i.weaponId, 80) } : {}), ...(word(i.effect, 120) ? { effect: word(i.effect, 120) } : {}), ...(word(i.as, 60) ? { as: word(i.as, 60) } : {}), ...(word(i.element, 30) ? { element: word(i.element, 30) } : {}), ...(cleanBeast(i.beast) ? { beast: cleanBeast(i.beast)! } : {}) }]
          : [];
      }).filter((i, n, all) => all.findIndex((o) => o.grant === i.grant) === n).slice(0, 20)
      : undefined,
    hakiPurist: Array.isArray(doc.hakiPurist) ? doc.hakiPurist.filter((p): p is PuristPick => p === 'quality' || p === 'quantity' || p === 'stamina') : undefined,
    overrides: isObject(doc.overrides) ? Object.fromEntries(Object.entries(doc.overrides).filter(([, v]) => typeof v === 'number' && Number.isFinite(v))) as Record<string, number> : {},
    defenses: cleanDefenses(doc.defenses),
    state: {
      ...fresh,
      ...state,
      hp: whole(state.hp, 0),
      tempHp: Math.max(0, whole(state.tempHp, 0)),
      hitDiceSpent: Math.max(0, whole(state.hitDiceSpent, 0)),
      exhaustion: Math.min(6, Math.max(0, whole(state.exhaustion, 0))),
      dreamPointsSpent: Math.max(0, whole(state.dreamPointsSpent, 0)),
      spent: isObject(state.spent) ? state.spent : fresh.spent,
      toggles: isObject(state.toggles) ? state.toggles : fresh.toggles,
      trackers: isObject(state.trackers) ? state.trackers : fresh.trackers,
      counters: isObject(state.counters) ? state.counters : fresh.counters,
      conditions: strings(state.conditions),
      deathSaves: isObject(state.deathSaves) ? { successes: whole(state.deathSaves.successes, 0), failures: whole(state.deathSaves.failures, 0) } : fresh.deathSaves,
    },
    notes: typeof doc.notes === 'string' ? doc.notes : '',
    appearance: isObject(doc.appearance) ? doc.appearance : undefined,
  };
}
