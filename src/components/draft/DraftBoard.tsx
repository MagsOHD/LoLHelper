import { useId, type ReactNode } from 'react';
import { useChampionMap } from '../../api/hooks';
import type { Coverage } from '../../api/draft';
import { MAX_BANS } from '../../api/draft';
import type { DraftAllySlot, DraftEnemySlot, Player, Role } from '../../api/types';
import { ROLES } from '../../api/types';
import { ROLE_SHORT } from '../../lib/format';
import { ChampionAvatar } from '../ChampionAvatar';
import { ChampionArt } from '../ChampionArt';
import { ChampionPicker } from '../ChampionPicker';
import { Icon } from '../icons';

export interface SlotHandlers {
  hold(path: string): void;
  release(path: string): void;
}

/** Keeps a path "held" while focus is inside (remote / companion updates do not overwrite it). */
export function Hold({ path, h, children, className }: { path: string; h: SlotHandlers; children: ReactNode; className?: string }) {
  return (
    <div
      className={className}
      onFocusCapture={() => h.hold(path)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) h.release(path);
      }}
    >
      {children}
    </div>
  );
}

function RoleSelect({ id, label, value, onChange, disabled }: {
  id: string;
  label: string;
  value: Role | null | undefined;
  onChange: (r: Role | null) => void;
  disabled?: boolean;
}) {
  return (
    <>
      <label className="sr-only" htmlFor={id}>{label}</label>
      <select
        id={id}
        className="input input--role dslot__role"
        value={value ?? ''}
        disabled={disabled}
        onChange={(e) => onChange((e.target.value || null) as Role | null)}
      >
        <option value="">Rôle ?</option>
        {ROLES.map((r) => <option key={r} value={r}>{ROLE_SHORT[r]}</option>)}
      </select>
    </>
  );
}

function ClientBadge() {
  return <span className="dslot__client" title="Rempli par le programme compagnon">Client</span>;
}

export function AllySlotRow({ index, slot, friends, exclude, covered, current, h, onChange, onPlayer, onFocusPlayer }: {
  index: number;
  slot: DraftAllySlot;
  /** Friends that may be assigned to a slot. */
  friends: Player[];
  exclude: string[];
  covered: boolean;
  /** The advice panel is showing this slot's friend. */
  current: boolean;
  h: SlotHandlers;
  onChange: (slot: DraftAllySlot) => void;
  onPlayer: (playerId: string | null) => void;
  onFocusPlayer: (playerId: string) => void;
}) {
  const id = useId();
  const champs = useChampionMap();
  const friend = friends.find((f) => f.id === slot.player_id);
  const who = friend?.game_name ?? 'Coéquipier';
  const state = !slot.champion_id ? 'empty' : slot.locked ? 'locked' : 'hover';
  const champ = slot.champion_id ? champs.get(slot.champion_id) : undefined;
  const champName = slot.champion_id ? champ?.name ?? slot.champion_id : '';
  return (
    <li
      className={`dslot dslot--ally dslot--${state} ${current ? 'is-current' : ''}`}
      onFocusCapture={() => { if (friend) onFocusPlayer(friend.id); }}
    >
      <label htmlFor={`${id}-champ`} className="dslot__art"><ChampionArt champion={champ} id={slot.champion_id} dimmed={state === 'hover'} /></label>
      <div className="dslot__body">
        <Hold path={`ally.${index}`} h={h} className="dslot__picker">
          <ChampionPicker
            bare
            controlId={`${id}-champ`}
            label={`Champion de ${who}`}
            hideLabel
            value={slot.champion_id ?? null}
            role={slot.role ?? null}
            exclude={exclude}
            onSelect={(cid) => onChange({ ...slot, champion_id: cid })}
            onClear={() => onChange({ ...slot, champion_id: null, locked: false })}
            placeholder="Choisir…"
          />
        </Hold>
        <div className="dslot__meta">
          <label className="sr-only" htmlFor={`${id}-who`}>Joueur de la case {index + 1}</label>
          <select
            id={`${id}-who`}
            className={`dslot__who ${friend ? 'is-friend' : ''}`}
            value={slot.player_id ?? ''}
            onChange={(e) => onPlayer(e.target.value || null)}
          >
            <option value="">Coéquipier</option>
            {friends.map((f) => <option key={f.id} value={f.id}>{f.game_name}</option>)}
          </select>
          <RoleSelect id={`${id}-role`} label={`Rôle de ${who}`} value={slot.role} onChange={(role) => onChange({ ...slot, role })} />
          {covered && <ClientBadge />}
        </div>
      </div>
      {slot.champion_id && (
        <button
          type="button"
          className={`lock-btn ${slot.locked ? 'is-on' : ''}`}
          aria-pressed={slot.locked}
          onClick={() => onChange({ ...slot, locked: !slot.locked })}
          title={slot.locked ? 'Verrouillé. Cliquer pour repasser en survol.' : 'En survol. Cliquer pour verrouiller.'}
          aria-label={slot.locked ? `${champName} verrouillé pour ${who} : repasser en survol` : `Verrouiller ${champName} pour ${who}`}
        >
          <Icon name={slot.locked ? 'lock' : 'unlock'} />
        </button>
      )}
    </li>
  );
}

export function EnemySlotRow({ index, slot, exclude, covered, h, onChange }: {
  index: number;
  slot: DraftEnemySlot;
  exclude: string[];
  covered: boolean;
  h: SlotHandlers;
  onChange: (slot: DraftEnemySlot) => void;
}) {
  const id = useId();
  const champs = useChampionMap();
  return (
    <li className={`dslot dslot--enemy dslot--${slot.champion_id ? 'locked' : 'empty'}`}>
      <label htmlFor={`${id}-champ`} className="dslot__art"><ChampionArt champion={slot.champion_id ? champs.get(slot.champion_id) : undefined} id={slot.champion_id} /></label>
      <div className="dslot__body">
        <Hold path={`enemy.${index}`} h={h} className="dslot__picker">
          <ChampionPicker
            bare
            controlId={`${id}-champ`}
            label={`Champion adverse ${index + 1}`}
            hideLabel
            value={slot.champion_id ?? null}
            role={slot.role ?? null}
            exclude={exclude}
            onSelect={(cid) => onChange({ ...slot, champion_id: cid, locked: true })}
            onClear={() => onChange({ champion_id: null, role: slot.role ?? null, locked: false })}
            placeholder={`Adversaire ${index + 1}…`}
          />
        </Hold>
        <div className="dslot__meta">
          <RoleSelect id={`${id}-role`} label={`Rôle de l’adversaire ${index + 1} (optionnel)`} value={slot.role} onChange={(role) => onChange({ ...slot, role })} />
          {covered && <ClientBadge />}
        </div>
      </div>
    </li>
  );
}

export function BansRow({ side, bans, exclude, covered, h, onChange }: {
  side: 'ally' | 'enemy';
  bans: string[];
  exclude: string[];
  covered: boolean;
  h: SlotHandlers;
  onChange: (bans: string[]) => void;
}) {
  const champs = useChampionMap();
  const label = side === 'ally' ? 'Nos bans' : 'Leurs bans';
  return (
    <div className={`bans bans--${side}`}>
      <div className="bans__head">
        <span className="bans__label">{label}</span>
        <span className="muted small">{bans.length}/{MAX_BANS}</span>
        {covered && <ClientBadge />}
      </div>
      <div className="bans__row">
        <ul className="bans__list" aria-label={label}>
          {bans.map((cid) => {
            const name = champs.get(cid)?.name ?? cid;
            return (
              <li key={cid}>
                <button type="button" className="ban" onClick={() => onChange(bans.filter((b) => b !== cid))} title={`${name} : retirer ce ban`} aria-label={`Retirer le ban ${name}`}>
                  <ChampionAvatar champion={champs.get(cid)} id={cid} size={40} />
                </button>
              </li>
            );
          })}
        </ul>
        {bans.length < MAX_BANS && (
          <Hold path={`${side}_bans`} h={h} className="bans__add">
            <ChampionPicker
              label={side === 'ally' ? 'Ajouter un de nos bans' : 'Ajouter un de leurs bans'}
              hideLabel
              exclude={exclude}
              onSelect={(cid) => onChange([...bans, cid].slice(0, MAX_BANS))}
              placeholder="+ Ban"
            />
          </Hold>
        )}
      </div>
    </div>
  );
}

const without = (exclude: string[], cid: string | null | undefined) => (cid ? exclude.filter((x) => x !== cid) : exclude);

export function AllySide({ slots, bans, friends, exclude, coverage, currentPlayer, h, onSlot, onPlayer, onBans, onFocusPlayer }: {
  slots: DraftAllySlot[];
  bans: string[];
  friends: Player[];
  exclude: string[];
  coverage: Coverage | null;
  currentPlayer: string | null;
  h: SlotHandlers;
  onSlot: (i: number, slot: DraftAllySlot) => void;
  onPlayer: (i: number, playerId: string | null) => void;
  onBans: (bans: string[]) => void;
  onFocusPlayer: (playerId: string) => void;
}) {
  return (
    <section className="draft-side draft-side--ally" aria-labelledby="draft-allies">
      <h2 id="draft-allies" className="draft-side__title">Nous</h2>
      <BansRow side="ally" bans={bans} exclude={exclude} covered={!!coverage?.bans} h={h} onChange={onBans} />
      <ul className="dslots">
        {slots.map((s, i) => (
          <AllySlotRow
            key={i}
            index={i}
            slot={s}
            friends={friends}
            exclude={without(exclude, s.champion_id)}
            covered={!!coverage?.ally[i]}
            current={!!s.player_id && s.player_id === currentPlayer}
            h={h}
            onChange={(slot) => onSlot(i, slot)}
            onPlayer={(pid) => onPlayer(i, pid)}
            onFocusPlayer={onFocusPlayer}
          />
        ))}
      </ul>
    </section>
  );
}

export function EnemySide({ slots, bans, exclude, coverage, h, onSlot, onBans }: {
  slots: DraftEnemySlot[];
  bans: string[];
  exclude: string[];
  coverage: Coverage | null;
  h: SlotHandlers;
  onSlot: (i: number, slot: DraftEnemySlot) => void;
  onBans: (bans: string[]) => void;
}) {
  return (
    <section className="draft-side draft-side--enemy" aria-labelledby="draft-enemies">
      <h2 id="draft-enemies" className="draft-side__title">En face</h2>
      <BansRow side="enemy" bans={bans} exclude={exclude} covered={!!coverage?.bans} h={h} onChange={onBans} />
      <ul className="dslots">
        {slots.map((s, i) => (
          <EnemySlotRow
            key={i}
            index={i}
            slot={s}
            exclude={without(exclude, s.champion_id)}
            covered={!!coverage?.enemy[i]}
            h={h}
            onChange={(slot) => onSlot(i, slot)}
          />
        ))}
      </ul>
      <p className="hint">Un rôle laissé vide est deviné.</p>
    </section>
  );
}
