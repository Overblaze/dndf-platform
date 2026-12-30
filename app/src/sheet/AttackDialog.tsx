import { ABILITIES, ABILITY_NAMES, type Ability, type SheetAttack } from '@dndf/engine';
import { Dialog } from '../components/Dialog';
import { EdgeNote } from '../components/EdgeNote';
import { useRolls } from '../lib/rolls';
import type { LiveCharacter } from '../lib/useCharacter';
import { StatEditor } from './StatDialog';
import { formatStat } from './stats';

/** An attack's two numbers, to hit and damage: how each was worked out, and the player's own in its place. */
export function AttackDialog({ attack, live, onClose }: { attack: SheetAttack; live: LiveCharacter; onClose: () => void }) {
  const rolls = useRolls();
  const { doc } = live;
  // A made item's weapon is changed where the item is; unarmed strikes have nothing to set.
  const saved = doc.weapons.find((w) => w.id === attack.id);
  const setAbility = (ability: Ability | undefined) =>
    live.setDoc({ ...doc, weapons: doc.weapons.map((w) => (w.id === attack.id ? { ...w, ability } : w)) }, `${attack.name} attacks with ${ability ? ABILITY_NAMES[ability] : 'the usual ability'}`);
  return (
    <Dialog title={attack.name} onClose={onClose}>
      {saved && (
        <label className="field">
          <span className="label">Attacks with</span>
          <select value={saved.ability ?? ''} onChange={(e) => setAbility((e.target.value || undefined) as Ability | undefined)}>
            <option value="">{saved.ability ? 'Automatic' : `Automatic (${ABILITY_NAMES[attack.ability]})`}</option>
            {ABILITIES.map((a) => <option key={a} value={a}>{ABILITY_NAMES[a]}</option>)}
          </select>
        </label>
      )}
      <h3>To hit</h3>
      <StatEditor stat={attack.toHit} kind="mod" live={live} />
      {attack.edge && <p className="page-ref"><EdgeNote edge={attack.edge} /> The tray’s Adv and Dis buttons are put together with this: one of each is a straight roll.</p>}
      <h3>Damage</h3>
      <p className="page-ref">{attack.damage} {attack.damageType}. The number below is what is added to {attack.damageDice}.</p>
      <StatEditor stat={attack.damageMod} kind="mod" live={live} />
      {saved && <p className="page-ref">The dice, the damage type and an item bonus are changed in Edit, under Weapons.</p>}
      <button
        className="btn btn-primary wide"
        onClick={() => { rolls.d20(`${attack.name} attack`, attack.toHit.value, { title: `${attack.name} damage`, dice: attack.damage, type: attack.damageType }, attack.edge); onClose(); }}
      >
        Roll to hit {formatStat(attack.toHit.value, 'mod')}
      </button>
    </Dialog>
  );
}
