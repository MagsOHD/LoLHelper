import type { ChampionInfo, Role } from '../api/types';
import { ROLES } from '../api/types';
import { ROLE_LABEL } from '../lib/format';
import { ChampionArt } from './ChampionArt';
import { RoleIcon } from './icons';

export interface LineupPick { role: Role; champion_id: string; player?: string | null }

/** The five champions side by side, top to support, as on a broadcast overlay. */
export function Lineup({ picks, champions, size = 'md' }: {
  picks: LineupPick[];
  champions: Map<string, ChampionInfo>;
  size?: 'md' | 'lg';
}) {
  const sorted = [...picks].sort((a, b) => ROLES.indexOf(a.role) - ROLES.indexOf(b.role));
  return (
    <ul className={`lineup lineup--${size}`}>
      {sorted.map((p) => {
        const c = champions.get(p.champion_id);
        return (
          <li key={`${p.role}-${p.champion_id}`} className="lineup__cell">
            <div className="lineup__inner">
              <ChampionArt champion={c} id={p.champion_id} />
              <span className="lineup__role" title={ROLE_LABEL[p.role]}>
                <RoleIcon role={p.role} size={18} /><span className="sr-only">{ROLE_LABEL[p.role]}</span>
              </span>
              <span className="lineup__text">
                <strong className="lineup__name">{c?.name ?? p.champion_id}</strong>
                {p.player && <span className="lineup__player">{p.player}</span>}
              </span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
