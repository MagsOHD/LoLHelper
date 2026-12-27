import { Link } from 'react-router-dom';
import { usePlayers, useTeams } from '../api/hooks';
import { Avatar } from '../components/ChampionAvatar';
import { EmptyState, ErrorMessage, Skeleton } from '../components/ui';
import { formatRank } from '../lib/format';

/** Entry point of the live draft: pick the team (or the single friend) that is about to play. */
export function DraftHomePage() {
  const players = usePlayers();
  const teams = useTeams();
  const byId = new Map((players.data ?? []).map((p) => [p.id, p]));
  const pending = players.isPending || teams.isPending;
  return (
    <div className="page">
      <header className="page__head">
        <h1>Qui est en draft ?</h1>
        <p className="lead">Tout le monde voit la même draft : picks, bans et conseils se mettent à jour chez chacun.</p>
      </header>
      {(players.isError || teams.isError) && (
        <ErrorMessage error={players.error ?? teams.error} onRetry={() => { void players.refetch(); void teams.refetch(); }} />
      )}
      {pending && <div className="stack" aria-busy="true"><Skeleton height={76} /><Skeleton height={76} /></div>}
      {players.data?.length === 0 && (
        <EmptyState title="Ajoute d’abord tes amis" action={<Link to="/" className="btn btn--primary">Aller à l’équipe</Link>}>
          La draft conseille chaque ami selon les champions qu’il joue.
        </EmptyState>
      )}
      {!!teams.data?.length && (
        <section className="section">
          <h2>En équipe</h2>
          <ul className="choices">
            {teams.data.map((t) => {
              const members = t.player_ids.map((id) => byId.get(id)).filter((p) => !!p);
              return (
                <li key={t.id}>
                  <Link to={`/draft/team/${t.id}`} className="choice">
                    <span className="avatars">{members.map((p) => <Avatar key={p.id} src={p.profile_icon_url} name={p.game_name} size={40} round />)}</span>
                    <span className="choice__main">
                      <strong className="choice__name">{t.name}</strong>
                      <span className="muted">{members.map((p) => p.game_name).join(', ') || 'Aucun joueur'}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      {!!players.data?.length && (
        <section className="section">
          <h2>Un seul ami, avec quatre inconnus</h2>
          <ul className="choices">
            {players.data.map((p) => (
              <li key={p.id}>
                <Link to={`/draft/player/${p.id}`} className="choice">
                  <Avatar src={p.profile_icon_url} name={p.game_name} size={40} round />
                  <span className="choice__main">
                    <strong className="choice__name">{p.game_name}</strong>
                    <span className="muted">{formatRank(p.rank)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
