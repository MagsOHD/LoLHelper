import { useChampionMap, useThemeLabels } from '../../api/hooks';
import type { BanAdvice, DraftAllySlot, EnemyDraftAnalysis, Player, PlayerPickAdvice } from '../../api/types';
import { Avatar, ChampionAvatar } from '../ChampionAvatar';
import { ChampionArt } from '../ChampionArt';
import { DamageProfile } from '../GamePlanView';
import { RoleIcon } from '../icons';
import { BulletList, Chip, Pips } from '../ui';

function Score({ score }: { score: number }) {
  const v = Math.round(Math.max(0, Math.min(100, score)));
  const tone = v >= 75 ? 'high' : v >= 55 ? 'mid' : 'low';
  return <span className={`rec__score rec__score--${tone}`} role="img" aria-label={`Score ${v} sur 100`}>{v}</span>;
}

/** Champion locked for this friend, if any. */
export function lockedChampion(advice: PlayerPickAdvice, slot: DraftAllySlot | undefined): string | null {
  return advice.locked_champion_id ?? (slot?.locked ? slot.champion_id ?? null : null);
}

/** One friend per tab: their name, role, and either the locked champion or the best suggestion. */
export function FriendTabs({ advice, players, slots, current, onSelect }: {
  advice: PlayerPickAdvice[];
  players: Map<string, Player>;
  slots: DraftAllySlot[];
  current: string | null;
  onSelect: (playerId: string) => void;
}) {
  const champs = useChampionMap();
  return (
    <div className="ftabs" role="group" aria-label="Ami à conseiller">
      {advice.map((a) => {
        const p = players.get(a.player_id);
        const locked = lockedChampion(a, slots.find((s) => s.player_id === a.player_id));
        const best = a.picks[0]?.champion_id ?? null;
        const cid = locked ?? best;
        const on = current === a.player_id;
        return (
          <button key={a.player_id} type="button" className={`ftab ${on ? 'is-active' : ''} ${locked ? 'is-done' : ''}`} aria-pressed={on} onClick={() => onSelect(a.player_id)}>
            {cid ? <ChampionAvatar champion={champs.get(cid)} id={cid} size={36} /> : <Avatar src={p?.profile_icon_url} name={p?.game_name ?? 'Joueur'} size={36} />}
            <span className="ftab__main">
              <span className="ftab__name">{p?.game_name ?? 'Joueur'}</span>
              <span className="ftab__state">
                {a.role && <RoleIcon role={a.role} size={14} />}
                {locked ? 'Verrouillé' : best ? 'À choisir' : 'Sans conseil'}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function PickAdvicePanel({ advice, player, slot, onChoose }: {
  advice: PlayerPickAdvice;
  player: Player | undefined;
  slot: DraftAllySlot | undefined;
  onChoose: (championId: string) => void;
}) {
  const champs = useChampionMap();
  const name = player?.game_name ?? 'Joueur';
  const locked = lockedChampion(advice, slot);
  const hovered = !slot?.locked ? slot?.champion_id ?? null : null;
  if (locked) {
    return (
      <p className="notice">
        {name} a verrouillé <strong>{champs.get(locked)?.name ?? locked}</strong>. Déverrouille sa case pour revoir les propositions.
      </p>
    );
  }
  if (!advice.picks.length) return <p className="muted">Pas de recommandation pour {name} pour l’instant.</p>;
  return (
    <ol className="recs" aria-label={`Champions conseillés pour ${name}`}>
      {advice.picks.map((p, i) => {
        const c = champs.get(p.champion_id);
        const cname = c?.name ?? p.champion_id;
        const isHover = hovered === p.champion_id;
        return (
          <li key={p.champion_id} className={`rec ${i === 0 ? 'rec--best' : ''} ${isHover ? 'rec--hover' : ''}`}>
            <ChampionArt champion={c} id={p.champion_id} className="rec__art" />
            <div className="rec__main">
              <strong className="rec__name">{cname}</strong>
              {p.reasons.length > 0 && (
                <ul className="rec__reasons">
                  {p.reasons.slice(0, 3).map((r, j) => <li key={j}>{r}</li>)}
                </ul>
              )}
            </div>
            <Score score={p.score} />
            <button
              type="button"
              className={`btn ${!isHover && i === 0 ? 'btn--primary' : 'btn--ghost'} rec__btn`}
              onClick={() => onChoose(p.champion_id)}
              aria-pressed={isHover}
              aria-label={isHover ? `${cname} déjà en survol pour ${name}` : `Choisir ${cname} pour ${name}`}
            >
              {isHover ? 'En survol' : 'Choisir'}
            </button>
          </li>
        );
      })}
    </ol>
  );
}

export function BanAdviceCard({ bans, canBan, onBan }: { bans: BanAdvice[]; canBan: boolean; onBan: (championId: string) => void }) {
  const champs = useChampionMap();
  return (
    <section className="card" aria-labelledby="ban-advice">
      <h3 id="ban-advice" className="card__title">Bans conseillés</h3>
      {bans.length === 0 ? <p className="muted small">Aucun ban particulier à conseiller.</p> : (
        <ul className="ban-advice">
          {bans.map((b) => {
            const name = champs.get(b.champion_id)?.name ?? b.champion_id;
            return (
              <li key={b.champion_id} className="ban-advice__item">
                <ChampionAvatar champion={champs.get(b.champion_id)} id={b.champion_id} size={36} />
                <div className="ban-advice__main">
                  <strong>{name}</strong>
                  <p className="small muted">{b.why}</p>
                </div>
                {canBan && (
                  <button type="button" className="btn btn--danger btn--sm" onClick={() => onBan(b.champion_id)} aria-label={`Bannir ${name}`}>
                    Bannir
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export function EnemyAnalysisCard({ analysis }: { analysis: EnemyDraftAnalysis | null }) {
  const champs = useChampionMap();
  const themeLabel = useThemeLabels();
  return (
    <section className="card card--enemy" aria-labelledby="enemy-analysis">
      <h3 id="enemy-analysis" className="card__title">Lecture de l’équipe adverse</h3>
      {!analysis ? (
        <p className="muted small">Ajoute un champion adverse pour voir leurs forces, faiblesses et menaces.</p>
      ) : (
        <div className="stack">
          <p className="plan__identity">{analysis.identity}</p>
          {analysis.themes.length > 0 && (
            <div className="chips" aria-label="Thèmes adverses">{analysis.themes.map((t) => <Chip key={t} tone="red">{themeLabel(t)}</Chip>)}</div>
          )}
          <div className="enemy-sw">
            <div>
              <h4 className="sub">Forces</h4>
              <BulletList items={analysis.strengths} tone="green" />
            </div>
            <div>
              <h4 className="sub">Faiblesses</h4>
              <BulletList items={analysis.weaknesses} tone="amber" />
            </div>
          </div>
          {analysis.win_conditions.length > 0 && (
            <div>
              <h4 className="sub">Leurs conditions de victoire</h4>
              <BulletList items={analysis.win_conditions} />
            </div>
          )}
          {analysis.threats.length > 0 && (
            <div>
              <h4 className="sub">Menaces</h4>
              <ul className="threats">
                {[...analysis.threats].sort((a, b) => b.danger - a.danger).map((t) => (
                  <li key={t.champion_id} className="threat">
                    <div className="threat__head">
                      <ChampionAvatar champion={champs.get(t.champion_id)} id={t.champion_id} size={32} showName />
                      <Pips value={t.danger} label="Danger" />
                    </div>
                    <p><strong>Pourquoi :</strong> {t.why}</p>
                    <p><strong>Comment gérer :</strong> {t.how_to_handle}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {Object.values(analysis.damage_profile).some((v) => (v ?? 0) > 0) && (
            <div>
              <h4 className="sub">Profil de dégâts</h4>
              <DamageProfile profile={analysis.damage_profile as Record<string, number>} />
            </div>
          )}
        </div>
      )}
    </section>
  );
}
