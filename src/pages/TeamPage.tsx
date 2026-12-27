import { useEffect, useId, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  useChampionMap, useCreatePlayer, useDeletePlayer, useDeleteTeam, useMeta, usePlayers, useSaveTeam, useSyncPlayer, useTeams,
} from '../api/hooks';
import type { Player, Team } from '../api/types';
import { Avatar, ChampionAvatar } from '../components/ChampionAvatar';
import { useConfirm } from '../components/Confirm';
import { Icon } from '../components/icons';
import { Menu } from '../components/Menu';
import { Modal } from '../components/Modal';
import { EmptyState, ErrorMessage, RoleBadge, SectionTitle, Skeleton, Spinner } from '../components/ui';
import { formatRank, parseRiotId, riotId } from '../lib/format';
import { MOCK_MODE } from '../api/client';
import { useUpcomingClash } from '../api/clashHooks';
import { ClashTournamentsCard } from '../components/clash/ClashCards';

/** Upcoming Clash tournaments of the site's server (only with a Riot key). */
function ClashSection() {
  const meta = useMeta();
  const enabled = MOCK_MODE || Boolean(meta.data?.riot_configured);
  const clash = useUpcomingClash(meta.data?.platform ?? '', enabled);
  if (!enabled) return null;
  return <ClashTournamentsCard list={clash.list} isPending={clash.isPending} error={clash.error} />;
}

function AddFriendForm() {
  const meta = useMeta();
  const create = useCreatePlayer();
  const [value, setValue] = useState('');
  const [platform, setPlatform] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const id = useId();

  useEffect(() => {
    if (meta.data && !platform) setPlatform(meta.data.platform);
  }, [meta.data, platform]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const parsed = parseRiotId(value);
    if (!parsed) {
      setLocalError('Format attendu : Nom#TAG (par exemple Faker#KR1).');
      return;
    }
    setLocalError(null);
    create.mutate(
      { ...parsed, platform: platform || undefined },
      { onSuccess: () => setValue('') },
    );
  };

  const platforms = meta.data?.platforms ?? [];
  return (
    <form className="card add-friend" onSubmit={submit} aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className="card__title">Ajouter un ami</h2>
      <div className="add-friend__row">
        <div className="field field--grow">
          <label htmlFor={`${id}-riot`} className="field__label">Riot ID</label>
          <input
            id={`${id}-riot`}
            className="input"
            placeholder="Nom#TAG"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            autoComplete="off"
            spellCheck={false}
            aria-invalid={!!localError}
            aria-describedby={`${id}-hint`}
          />
        </div>
        <div className="field">
          <label htmlFor={`${id}-platform`} className="field__label">Serveur</label>
          <select id={`${id}-platform`} className="input" value={platform} onChange={(e) => setPlatform(e.target.value)} disabled={!platforms.length}>
            {platforms.map((p) => <option key={p} value={p}>{p.toUpperCase()}</option>)}
          </select>
        </div>
        <button type="submit" className="btn btn--primary add-friend__btn" disabled={create.isPending || !value.trim()}>
          {create.isPending ? <><Spinner label="Ajout en cours" /> Ajout…</> : 'Ajouter'}
        </button>
      </div>
      <p id={`${id}-hint`} className="hint">Il est affiché dans le client, sous son nom.</p>
      {localError && <ErrorMessage error={localError} />}
      {create.isError && <ErrorMessage error={create.error} />}
    </form>
  );
}

function PlayerRow({ player }: { player: Player }) {
  const champs = useChampionMap();
  const navigate = useNavigate();
  const sync = useSyncPlayer();
  const del = useDeletePlayer();
  const meta = useMeta();
  const canSync = Boolean(player.puuid || meta.data?.riot_configured);
  const top = player.pool.slice(0, 3);
  const confirm = useConfirm();
  const onDelete = async () => {
    const ok = await confirm({
      title: `Supprimer ${player.game_name} ?`,
      text: 'Ses préférences et son pool seront perdus, et il ne fera plus partie des équipes.',
      confirmLabel: 'Supprimer',
    });
    if (ok) del.mutate(player.id);
  };
  return (
    <li className="prow">
      <Avatar src={player.profile_icon_url} name={player.game_name} size={48} round />
      <div className="prow__id">
        <Link to={`/players/${player.id}`} className="prow__name">
          {player.game_name}<span className="tag">#{player.tag_line}</span>
        </Link>
        <span className="muted small">{player.puuid ? formatRank(player.rank) : 'Joueur manuel'}</span>
      </div>
      <div className="prow__roles" aria-label="Rôles préférés">
        {player.preferences.roles.length
          ? player.preferences.roles.map((r) => <RoleBadge key={r} role={r} compact />)
          : <Link to={`/players/${player.id}`} className="small">Choisir ses rôles</Link>}
      </div>
      <div className="prow__pool" aria-label="Meilleurs champions">
        {top.length
          ? top.map((e) => <ChampionAvatar key={e.champion_id} champion={champs.get(e.champion_id)} id={e.champion_id} size={40} />)
          : <Link to={`/players/${player.id}`} className="small">Ajouter des champions</Link>}
      </div>
      <div className="prow__actions">
        <Link to={`/draft/player/${player.id}`} className="btn btn--sm" aria-label={`Draft en direct pour ${riotId(player)}`}>Draft</Link>
        <Menu
          label={`Autres actions pour ${riotId(player)}`}
          items={[
            { label: 'Voir le profil', onSelect: () => navigate(`/players/${player.id}`) },
            ...(canSync ? [{ label: sync.isPending ? 'Synchronisation…' : 'Synchroniser avec Riot', disabled: sync.isPending, onSelect: () => sync.mutate(player.id) }] : []),
            { label: 'Supprimer', danger: true, disabled: del.isPending, onSelect: () => void onDelete() },
          ]}
        />
      </div>
      {sync.isPending && <p className="prow__note small muted"><Spinner label="Synchronisation" /> Synchronisation avec Riot…</p>}
      {(sync.isError || del.isError) && <div className="prow__note"><ErrorMessage error={sync.error ?? del.error} /></div>}
    </li>
  );
}

function TeamEditor({ team, players, onClose }: { team: Team | 'new' | null; players: Player[]; onClose: () => void }) {
  const save = useSaveTeam();
  const [name, setName] = useState('');
  const [ids, setIds] = useState<string[]>([]);
  const id = useId();

  useEffect(() => {
    if (team === 'new') {
      setName('');
      setIds(players.slice(0, 5).map((p) => p.id));
    } else if (team) {
      setName(team.name);
      setIds(team.player_ids);
    }
    save.reset();
  }, [team]);

  const toggle = (pid: string) =>
    setIds((cur) => (cur.includes(pid) ? cur.filter((x) => x !== pid) : cur.length >= 5 ? cur : [...cur, pid]));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    save.mutate(
      { id: team && team !== 'new' ? team.id : undefined, body: { name: name.trim(), player_ids: ids } },
      { onSuccess: onClose },
    );
  };

  return (
    <Modal open={!!team} onClose={onClose} title={team === 'new' ? 'Nouvelle équipe' : 'Modifier l’équipe'}>
      <form className="stack" onSubmit={submit}>
        <div className="field">
          <label htmlFor={`${id}-name`} className="field__label">Nom de l’équipe</label>
          <input id={`${id}-name`} className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} autoFocus placeholder="Les potes du jeudi" />
        </div>
        <fieldset className="fieldset">
          <legend className="field__label">Joueurs ({ids.length}/5)</legend>
          {players.length === 0 && <p className="muted">Ajoute d’abord des amis.</p>}
          <ul className="check-list">
            {players.map((p) => {
              const checked = ids.includes(p.id);
              return (
                <li key={p.id}>
                  <label className={`check ${checked ? 'is-on' : ''}`}>
                    <input type="checkbox" checked={checked} onChange={() => toggle(p.id)} disabled={!checked && ids.length >= 5} />
                    <Avatar src={p.profile_icon_url} name={p.game_name} size={26} round />
                    <span>{riotId(p)}</span>
                  </label>
                </li>
              );
            })}
          </ul>
        </fieldset>
        {save.isError && <ErrorMessage error={save.error} />}
        <div className="row row--end">
          <button type="button" className="btn btn--ghost" onClick={onClose}>Annuler</button>
          <button type="submit" className="btn btn--primary" disabled={!name.trim() || save.isPending}>
            {save.isPending ? 'Enregistrement…' : 'Enregistrer'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function TeamsSection({ players }: { players: Player[] }) {
  const teams = useTeams();
  const del = useDeleteTeam();
  const [editing, setEditing] = useState<Team | 'new' | null>(null);
  const byId = new Map(players.map((p) => [p.id, p]));
  const confirm = useConfirm();
  const remove = async (t: Team) => {
    if (await confirm({ title: `Supprimer « ${t.name} » ?`, text: 'Les joueurs restent dans ta liste d’amis.', confirmLabel: 'Supprimer' })) del.mutate(t.id);
  };

  return (
    <section className="section">
      <SectionTitle
        action={<button type="button" className="btn btn--ghost btn--sm" onClick={() => setEditing('new')} disabled={!players.length}><Icon name="plus" size={16} /> Nouvelle équipe</button>}
      >
        Équipes
      </SectionTitle>
      {teams.isPending && <Skeleton height={150} />}
      {teams.isError && <ErrorMessage error={teams.error} onRetry={() => teams.refetch()} />}
      {del.isError && <ErrorMessage error={del.error} />}
      {teams.data && teams.data.length === 0 && (
        <EmptyState
          title="Aucune équipe"
          action={<button type="button" className="btn btn--primary" onClick={() => setEditing('new')} disabled={!players.length}>Créer une équipe</button>}
        >
          Une équipe regroupe les (jusqu’à) 5 amis qui jouent ensemble.
        </EmptyState>
      )}
      {teams.data && teams.data.length > 0 && (
        <ul className="teams">
          {teams.data.map((t) => {
            const members = t.player_ids.map((pid) => byId.get(pid)).filter((p): p is Player => !!p);
            return (
              <li key={t.id} className="team">
                <header className="team__head">
                  <h3 className="team__name">{t.name}</h3>
                  <Menu
                    label={`Autres actions pour ${t.name}`}
                    items={[
                      { label: 'Modifier l’équipe', onSelect: () => setEditing(t) },
                      { label: 'Supprimer', danger: true, onSelect: () => void remove(t) },
                    ]}
                  />
                </header>
                <ul className="seats" aria-label={`${members.length} joueurs sur 5`}>
                  {members.map((p) => (
                    <li key={p.id}>
                      <Link to={`/players/${p.id}`} className="seat" title={riotId(p)}>
                        <Avatar src={p.profile_icon_url} name={p.game_name} size={56} round />
                        <span className="seat__name">{p.game_name}</span>
                        <span className="seat__roles">{p.preferences.roles.slice(0, 2).map((r) => <RoleBadge key={r} role={r} compact />)}</span>
                      </Link>
                    </li>
                  ))}
                  {Array.from({ length: Math.max(0, 5 - members.length) }, (_, i) => (
                    <li key={`free-${i}`}>
                      <button type="button" className="seat seat--free" onClick={() => setEditing(t)} aria-label={`Ajouter un joueur à ${t.name}`}>
                        <span className="seat__plus"><Icon name="plus" /></span>
                        <span className="seat__name">Libre</span>
                      </button>
                    </li>
                  ))}
                </ul>
                <footer className="team__actions">
                  <Link to={`/draft/team/${t.id}`} className="btn btn--primary btn--lg" aria-label={`Lancer la draft de ${t.name}`}>Lancer la draft</Link>
                  <Link to={`/compositions?team=${t.id}`} className="btn btn--ghost btn--lg">Trouver une compo</Link>
                </footer>
              </li>
            );
          })}
        </ul>
      )}
      <TeamEditor team={editing} players={players} onClose={() => setEditing(null)} />
    </section>
  );
}

/** Synced before detailed history existed (no per-champion date): lane duels and games together are missing. */
function hasLegacyHistory(p: Player): boolean {
  const champions = p.recent?.champions ?? [];
  return Boolean(p.puuid) && champions.length > 0 && !champions.some((c) => c.last_played);
}

function ResyncBanner({ players }: { players: Player[] }) {
  const meta = useMeta();
  const sync = useSyncPlayer();
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [error, setError] = useState<unknown>(null);
  const outdated = players.filter(hasLegacyHistory);
  if (!meta.data?.riot_configured || (!outdated.length && !progress)) return null;

  const run = async () => {
    setError(null);
    setProgress({ done: 0, total: outdated.length });
    for (const [i, p] of outdated.entries()) {
      try {
        await sync.mutateAsync(p.id);
      } catch (err) {
        setError(err);
        break;
      }
      setProgress({ done: i + 1, total: outdated.length });
    }
    setProgress(null);
  };

  return (
    <div className="banner banner--action" role="status">
      <span className="banner__text">
        {progress
          ? `Synchronisation ${progress.done + 1} sur ${progress.total}…`
          : outdated.length > 1
            ? `${outdated.length} joueurs ont été synchronisés avant l’historique détaillé : resynchronise-les pour que leurs duels de lane et vos parties ensemble comptent dans les compos.`
            : `${outdated[0].game_name} a été synchronisé avant l’historique détaillé : resynchronise-le pour que ses duels de lane et vos parties ensemble comptent dans les compos.`}
      </span>
      {!progress && (
        <button type="button" className="btn btn--primary btn--sm" onClick={run}>Tout resynchroniser</button>
      )}
      {error !== null && <ErrorMessage error={error} />}
    </div>
  );
}

export function TeamPage() {
  const players = usePlayers();
  const empty = players.data?.length === 0;
  return (
    <div className="page">
      <header className="page__head">
        <h1>{empty ? 'Commence par tes amis' : 'Qui joue ce soir ?'}</h1>
        {empty && <p className="lead">Ajoute chacun avec son Riot ID. On retrouve ses champions, puis on propose des compos et des picks à toute l’équipe.</p>}
      </header>
      {players.data && <ResyncBanner players={players.data} />}
      {!!players.data?.length && <TeamsSection players={players.data} />}
      <div className="home">
        {!empty && (
          <section className="section home__main">
            <SectionTitle>Joueurs</SectionTitle>
            {players.isPending && <div className="stack" aria-busy="true"><Skeleton height={64} /><Skeleton height={64} /><Skeleton height={64} /></div>}
            {players.isError && <ErrorMessage error={players.error} onRetry={() => players.refetch()} />}
            {players.data && (
              <ul className="prows">
                {players.data.map((p) => <PlayerRow key={p.id} player={p} />)}
              </ul>
            )}
          </section>
        )}
        <div className="home__side">
          <AddFriendForm />
          <ClashSection />
        </div>
      </div>
    </div>
  );
}
