import type { EquippedWeapon } from '../../engine/index.ts';
import { cardLabel } from '../cardText.ts';
import { CardFace } from './CardFace.tsx';

interface Props {
  weapon: EquippedWeapon | null;
  /** True when the weapon can be used on at least one monster in the room. */
  active: boolean;
}

export function WeaponPanel({ weapon, active }: Props) {
  if (!weapon) {
    return (
      <section className="weapon">
        <h2>Weapon</h2>
        <p className="muted">Barehanded</p>
      </section>
    );
  }

  const lastSlain = weapon.slain.at(-1);
  return (
    <section className="weapon">
      <h2>Weapon</h2>
      <div className="weapon__stack">
        <CardFace card={weapon.card} highlight={active} />
        {weapon.slain.map((monster, i) => (
          <div key={cardLabel(monster)} className="weapon__slain" style={{ left: `${48 + i * 22}px`, top: `${24 + i * 6}px` }}>
            <CardFace card={monster} small />
          </div>
        ))}
      </div>
      <p className="muted">
        {lastSlain ? `Only monsters below ${cardLabel(lastSlain)} (last kill)` : 'Fresh: can fight any monster'}
      </p>
    </section>
  );
}
