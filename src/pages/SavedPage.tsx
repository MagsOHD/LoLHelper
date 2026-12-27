import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useChampionMap, useDeleteSaved, usePlayers, useSaved, useTeams, useThemeLabels } from '../api/hooks';
import type { SavedComposition } from '../api/types';
import { CompositionTabs } from '../components/CompositionTabs';
import { useConfirm } from '../components/Confirm';
import { GamePlanDrawer } from '../components/GamePlanView';
import { Lineup } from '../components/Lineup';
import { Menu } from '../components/Menu';
import { Chip, EmptyState, ErrorMessage, SkeletonCards } from '../components/ui';
import { formatDate } from '../lib/format';

export function SavedPage() {
  const saved = useSaved();
  const players = usePlayers();
  const teams = useTeams();
  const champs = useChampionMap();
  const themeLabel = useThemeLabels();
  const del = useDeleteSaved();
  const navigate = useNavigate();
  const confirm = useConfirm();
  const remove = async (s: SavedComposition) => {
    if (await confirm({ title: `Supprimer « ${s.name} » ?`, text: 'Elle disparaîtra pour toute l’équipe.', confirmLabel: 'Supprimer' })) del.mutate(s.id);
  };
  const [plan, setPlan] = useState<SavedComposition | null>(null);

  const playerName = useMemo(() => new Map((players.data ?? []).map((p) => [p.id, p.game_name])), [players.data]);
  const teamName = useMemo(() => new Map((teams.data ?? []).map((t) => [t.id, t.name])), [teams.data]);

  return (
    <div className="page">
      <header className="page__head">
        <h1>Compositions</h1>
        <CompositionTabs />
      </header>
      {saved.isPending && <SkeletonCards count={2} height={180} />}
      {saved.isError && <ErrorMessage error={saved.error} onRetry={() => saved.refetch()} />}
      {del.isError && <ErrorMessage error={del.error} />}
      {saved.data && saved.data.length === 0 && (
        <EmptyState title="Aucune composition sauvegardée" action={<Link to="/compositions" className="btn btn--primary">Générer des compositions</Link>}>
          Sauvegarde une compo depuis la page Compositions pour la retrouver ici.
        </EmptyState>
      )}
      {saved.data && saved.data.length > 0 && (
        <ul className="comp-grid">
          {saved.data.map((s) => (
            <li key={s.id} className="comp">
              <header className="comp__head">
                <h2 className="comp__title">{s.name}</h2>
                <Menu label={`Autres actions pour ${s.name}`} items={[{ label: 'Supprimer', danger: true, disabled: del.isPending && del.variables === s.id, onSelect: () => void remove(s) }]} />
              </header>
              <Lineup
                champions={champs}
                picks={s.picks.map((p) => ({ role: p.role, champion_id: p.champion_id, player: p.player_id ? playerName.get(p.player_id) : null }))}
              />
              <div className="comp__body">
                <div className="chips">
                  {s.theme && <Chip>{themeLabel(s.theme)}</Chip>}
                  {s.team_id && teamName.get(s.team_id) && <Chip>{teamName.get(s.team_id)}</Chip>}
                  <span className="muted small">{formatDate(s.created_at)}</span>
                </div>
                {s.notes && <p className="notes">{s.notes}</p>}
                <footer className="comp__actions">
                  <button type="button" className="btn" onClick={() => setPlan(s)}>Plan de jeu</button>
                  <button type="button" className="btn btn--ghost" onClick={() => navigate(`/matchup?saved=${encodeURIComponent(s.id)}`, { state: { ally: s.picks, label: s.name } })}>
                    Contre une équipe
                  </button>
                </footer>
              </div>
            </li>
          ))}
        </ul>
      )}
      <GamePlanDrawer picks={plan ? plan.picks : null} title={plan ? `Plan de jeu : ${plan.name}` : undefined} onClose={() => setPlan(null)} />
    </div>
  );
}
